import type { Frame, Heap, Step, Val } from './types'

/** Asked while the visualizer stands on one step. `options[answer]` is what the next step shows. */
export type Question = { kind: 'value' | 'line' | 'return'; name: string; line: number; ask: string; options: string[]; answer: number; told: string }
type Source = { n: number; indent: number; text: string; bare: string }

// The harness shows at most 24 calls, so from there on the top frame may silently be a different call.
const FULL_STACK = 24
const UNGUESSABLE = /\b(input|stdin|random|randint|randrange|uniform|choice|choices|sample|shuffle|time|perf_counter|monotonic|now|today|id|hash)\b/
const HEADER = /^(if|elif|while|for)\b.*:$/

/** The lines where a statement starts. `text` has no comment, and `bare` has its strings emptied too. */
function statements(code: string): Source[] {
  const found: Source[] = []
  let quote = '', depth = 0, joined = false
  code.split('\n').forEach((raw, i) => {
    const starts = !quote && !depth && !joined
    let text = '', bare = ''
    for (let j = 0; j < raw.length; j++) {
      const c = raw[j]
      if (quote) {
        if (c === '\\') { text += c + (raw[++j] ?? ''); continue }
        if (raw.startsWith(quote, j)) { text += quote; bare += quote; j += quote.length - 1; quote = '' } else text += c
        continue
      }
      if (c === '#') break
      if (c === '"' || c === "'") {
        quote = raw.startsWith(c.repeat(3), j) ? c.repeat(3) : c
        text += quote; bare += quote; j += quote.length - 1
        continue
      }
      if ('([{'.includes(c)) depth++
      if (')]}'.includes(c)) depth--
      text += c; bare += c
    }
    if (quote.length === 1) quote = ''
    joined = bare.endsWith('\\')
    if (starts && bare.trim()) found.push({ n: i + 1, indent: raw.length - raw.trimStart().length, text: text.trim(), bare: bare.trim() })
  })
  return found
}

type Kind = 'number' | 'bool' | 'text'
function kindOf(t: string): Kind | undefined {
  if (t.length > 40 || t.includes('`')) return
  if (/^-?\d+(\.\d{1,6})?$/.test(t)) return 'number'
  if (/^(True|False)$/.test(t)) return 'bool'
  if (/^(['"]).*\1$/.test(t)) return 'text'
}
/** Equal for two choices a learner could read as the same thing, such as 5 and 5.0, or True and 1. */
export function meaning(t: string): string {
  const kind = kindOf(t)
  if (kind === 'text') return `text ${t.slice(1, -1).replace(/\s+/g, ' ').trim()}`
  return kind === 'bool' ? String(Number(t === 'True')) : kind === 'number' ? String(Number(t)) : t
}

function add(t: string, by: number): string {
  const places = t.split('.')[1]?.length
  return places ? (Number(t) + by).toFixed(places).replace(/^-(?=0\.0+$)/, '') : String(BigInt(t) + BigInt(by))
}
function textSlips(t: string): string[] {
  const q = t[0], s = t.slice(1, -1)
  if (s.includes('\\') || !s) return []
  const slips = /^(0|[1-9]\d*)$/.test(s) ? [s] : []
  const code = s.charCodeAt(0)
  if (/^[a-z]$/i.test(s)) slips.push(...[code + 1, code - 1].map((c) => String.fromCharCode(c)).filter((c) => /[a-z]/i.test(c)).map((c) => q + c + q))
  else slips.push(q + s.slice(0, -1) + q, q + [...s].reverse().join('') + q)
  return [...slips, q + s + s + q]
}
function wrongValues(right: string, name: string, frame: Frame, heap: Heap, seed: number): string[] {
  const kind = kindOf(right)
  const plain = (v?: Val) => (v?.[0] === 'p' && (kindOf(v[1]) || v[1] === 'None') ? [v[1]] : [])
  const old = plain(frame.vars.find(([k]) => k === name)?.[1])
  if (kind === 'bool') return [right === 'True' ? 'False' : 'True', ...old, 'None']
  const near = frame.vars.flatMap(([k, v]) => {
    const e = v[0] === 'r' ? heap[v[1]] : undefined
    return k === name ? [] : e && 'items' in e ? e.items.flatMap(plain) : plain(v)
  }).filter((t) => kindOf(t) === kind)
  if (kind === 'text') return [...old, ...near.slice(0, 1), ...textSlips(right), ...near.slice(1)]
  const by = seed % 2 ? 1 : -1
  return [...old, add(right, by), ...near.slice(0, 1), add(right, -by), add(right, 2 * by)]
}

/** The same choices always come out in the same order, so a question does not reshuffle when it is drawn again. */
function choices(right: string, wrong: string[], seed: number, same = meaning): Pick<Question, 'options' | 'answer'> | undefined {
  const seen = new Set([same(right)])
  const options = [right]
  for (const w of wrong)
    if (options.length < 4 && !seen.has(same(w))) { seen.add(same(w)); options.push(w) }
  if (options.length < 3) return
  let r = seed
  for (let i = options.length - 1; i > 0; i--) {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0
    const j = (r >>> 16) % (i + 1);
    [options[i], options[j]] = [options[j], options[i]]
  }
  return { options, answer: options.indexOf(right) }
}

/** Questions by step index: the one at `i` is asked on step `i` and answered by step `i + 1`. */
export function buildQuestions(steps: Step[], code: string): Map<number, Question> {
  const source = statements(code)
  const byLine = new Map(source.map((s) => [s.n, s]))
  // These never run as a step of their own, so offering one would be arguable.
  const offered = source.filter((s) => !/^(else\b|finally\b|global\b|nonlocal\b|@|["'])/.test(s.bare))
  const lineText = (s: Source) => `Line ${s.n}: ${s.text}`
  const questions = new Map<number, Question>()
  const visits = new Map<string, number>(), outcomes = new Set<string>()
  let asked = -9
  const put = (i: number, q: Question) => { asked = i; questions.set(i, q) }
  // Asks on visits 1, 2, 4, 8 and so on, and gives a repeat some room, so a long loop does not tire anyone.
  const due = (key: string, i: number) => {
    const n = (visits.get(key) ?? 0) + 1
    visits.set(key, n)
    return n === 1 || ((n & (n - 1)) === 0 && i - asked > 3)
  }

  steps.slice(0, -1).forEach((step, i) => {
    const next = steps[i + 1], depth = step.frames.length
    if (next.event === 'error' || depth >= FULL_STACK || next.frames.length >= FULL_STACK) return
    // After a call hands back its value, the line that is still waiting in the caller finishes.
    const back = step.event === 'return'
    if (next.frames.length !== (back ? depth - 1 : depth)) return
    const frame = step.frames[next.frames.length - 1], after = next.frames[next.frames.length - 1]
    const src = byLine.get((back ? frame.line : step.line) ?? 0)
    if (!src || UNGUESSABLE.test(src.bare) || /^(genexpr|lambda)$/.test(frame.name)) return
    const line = src.n, seed = i * 31 + line
    const finishes = back ? `Now line ${line} can finish. ` : ''
    const known = back && step.ret?.[0] === 'p' ? step.ret[1] : undefined
    const obvious = (right: string, written?: string) => right === known || (written !== undefined && meaning(written) === meaning(right))

    if (next.event === 'return') {
      const right = next.ret?.[0] === 'p' ? next.ret[1] : ''
      // A crash also ends a call, with None, and kindOf turns None away.
      if (!/^return\b/.test(src.bare) || !kindOf(right) || obvious(right, src.text.slice(6).trim()) || !due(`return ${line}`, i)) return
      const picked = choices(right, wrongValues(right, '', frame, step.heap, seed), seed)
      if (picked) put(i, { kind: 'return', name: frame.name, line, ask: `${finishes}What will \`${frame.name}\` return?`, ...picked, told: `\`${frame.name}\` returns \`${right}\`.` })
      return
    }

    const askValue = () => {
      const old = new Map(frame.vars.map(([k, v]) => [k, v[1]]))
      const changed = after.vars.filter(([k, v]) => !k.startsWith('_') && v[0] === 'p' && kindOf(v[1]) && old.get(k) !== v[1]).pop()
      if (!changed) return
      const [name, [, value]] = changed, right = String(value)
      if (obvious(right, /^\w+\s*=\s*([^=].*)$/.exec(src.text)?.[1]) || !due(`value ${line}`, i)) return
      const picked = choices(right, wrongValues(right, name, frame, step.heap, seed), seed)
      if (picked) put(i, { kind: 'value', name, line, ask: `${finishes}What will \`${name}\` be after line ${line} runs?`, ...picked, told: `\`${name}\` is now \`${right}\`.` })
    }

    if (!HEADER.test(src.bare)) return askValue()
    const target = byLine.get(next.line ?? 0)
    if (next.event !== 'line' || !target || target === src || /^(except|finally)\b/.test(target.bare) || /^while\s+(True|1)\s*:/.test(src.bare)) return
    const outcome = `${line} ${target.n}`, fresh = !outcomes.has(outcome)
    const first = !visits.has(`next ${line}`)
    outcomes.add(outcome)
    if (!due(`next ${line}`, i) && !fresh) return
    if (first && src.bare.startsWith('for')) {
      askValue()
      if (questions.has(i)) return
    }
    const others = offered.filter((s) => s !== src)
    const wrong = [others.find((s) => s.n > line), others.find((s) => s.n > line && s.indent <= src.indent), ...others.toSorted((a, b) => Math.abs(a.n - line) - Math.abs(b.n - line))]
    const picked = choices(lineText(target), wrong.flatMap((s) => (s ? [lineText(s)] : [])), seed, (t) => t)
    if (picked) put(i, { kind: 'line', name: '', line, ask: `${finishes}Which line runs right after line ${line}?`, ...picked, told: `Line ${target.n} runs next.` })
  })
  return questions
}

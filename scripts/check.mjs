// Checks lessons in the same Python learners use. Usage: npm run check -- [stage or stage/lesson] [--show]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { exists, paths, read } from './content.mjs'

const VIEWS = ['bars', 'array', 'graph', 'heap', 'grid']

function checkLesson(h, path, show) {
  const bad = []
  const need = (ok, msg) => { if (!ok) bad.push(msg); return ok }
  const text = (o, keys, where) => keys.forEach((k) => need(typeof o?.[k] === 'string' && o[k].trim(), `${where}: "${k}" must be text`))
  const list = (v, min, max, name) => need(Array.isArray(v) && v.length >= min && v.length <= max, `${name}: need ${min}-${max}`) ? v : []

  const L = read(`${path}.yaml`)
  text(L, ['title', 'summary', 'en', 'hi'], 'lesson')
  need(Number.isInteger(L.minutes), 'minutes must be a whole number')
  const words = (s) => String(s ?? '').split(/\s+/).length
  need(words(L.en) >= 180, `en is only ${words(L.en)} words`)
  need(words(L.hi) >= words(L.en) * 0.7, 'hi is much shorter than en')
  need(!/[\u0900-\u097F]/.test(JSON.stringify(L)), 'Devanagari found, use Roman letters')
  for (const lang of ['en', 'hi'])
    for (const [, code] of String(L[lang]).matchAll(/```python(?: part)?\n([\s\S]*?)```/g)) {
      const e = h.run(`import ast\nast.parse(${JSON.stringify(code)})`).error
      need(!e, `${lang}: python block does not parse: ${e?.message}`)
    }
  if (Number(path.slice(0, 2)) > 3)
    list(L.complexity, 1, 8, 'complexity').forEach((c, i) => text(c, ['what', 'time', 'space'], `complexity ${i}`))
  list(L.mistakes, 2, 4, 'mistakes').forEach((m, i) => need(typeof m === 'string', `mistake ${i} must be text (quote it)`))

  list(L.examples, 2, 3, 'examples').forEach((ex, i) => {
    const at = `example ${i} (${ex.title})`
    text(ex, ['title', 'note', 'code'], at)
    const t = h.trace(String(ex.code), ex.stdin ?? '')
    need(!t.error, `${at}: ${t.error?.trace}`)
    need(t.output.trim(), `${at}: prints nothing`)
    if (show) console.log(`\n--- ${path} ${at}: ${t.steps.length} steps\n${t.output}`)
    for (const [name, hint] of Object.entries(ex.viz ?? {})) {
      need(!hint.as || VIEWS.includes(hint.as), `${at}: unknown view ${hint.as}`)
      const seen = new Set(t.steps.flatMap((s) => s.frames.flatMap((f) => f.vars.map((v) => v[0]))))
      const names = [name, ...(hint.pointers ?? []), hint.current, hint.visited, hint.row, hint.col].filter(Boolean)
      for (const n of names) need(seen.has(n), `${at}: viz names "${n}" but no such variable appears`)
    }
  })

  const quiz = list(L.quiz, 3, 5, 'quiz')
  quiz.forEach((q, i) => {
    text(q, ['q', 'why'], `quiz ${i}`)
    const o = list(q.options, 3, 4, `quiz ${i} options`)
    need(o.every((x) => ['string', 'number', 'boolean'].includes(typeof x)), `quiz ${i}: quote the options`)
    need(new Set(o.map(String)).size === o.length, `quiz ${i}: repeated option`)
    need(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < o.length, `quiz ${i}: bad answer index`)
  })
  need(new Set(quiz.map((q) => q.answer)).size > 1, 'quiz: every answer is in the same position')

  const exercises = list(L.exercises, 2, 4, 'exercises')
  need(new Set(exercises.map((e) => e.id)).size === exercises.length, 'exercise ids repeat')
  exercises.forEach((e) => {
    const at = `exercise ${e.id}`
    text(e, ['id', 'title', 'prompt', 'starter', 'solution', 'explanation'], at)
    need(['easy', 'medium', 'hard'].includes(e.level), `${at}: bad level`)
    list(e.hints, 2, 3, `${at} hints`).forEach((x) => need(typeof x === 'string', `${at}: quote the hints`))
    // A program with no input and no function gives the same output every time, so one test is enough.
    const fixed = e.tests?.length === 1 && !e.tests[0].call && !e.tests[0].stdin
    const tests = list(e.tests, fixed ? 1 : 4, 12, `${at} tests`)
    if (!tests.every((t) => typeof (t.call ? t.expect : t.stdout) === 'string')) return bad.push(`${at}: test values must be quoted strings`)
    h.check(e.solution, e.support, tests).forEach((r, i) =>
      need(r.ok, `${at}: solution fails ${JSON.stringify(tests[i])}: got ${r.error?.trace ?? r.got}, want ${r.want}`))
    const starter = h.check(e.starter, e.support, tests)
    need(starter.some((r) => !r.ok), `${at}: starter already passes`)
    need(!starter.some((r) => r.error?.type.match(/Syntax|Indentation/)), `${at}: starter has a syntax error`)
  })
  return bad
}

if (isMainThread) {
  const args = process.argv.slice(2)
  const show = args.includes('--show')
  const only = args.filter((a) => !a.startsWith('--'))
  const wanted = paths.filter((p) => !only.length || only.some((o) => p === o || p.startsWith(o + '/')))
  const missing = wanted.filter((p) => !exists(p))
  const queue = wanted.filter(exists)
  const total = queue.length
  let failed = 0
  // At most 3 Pyodide workers, because several agents may be checking at once.
  await Promise.all(Array.from({ length: Math.min(3, availableParallelism(), total) }, () => new Promise((done) => {
    let worker, timer, path
    const report = (bad) => {
      clearTimeout(timer)
      if (bad.length) { failed++; console.log(`FAIL ${path}\n  - ${bad.join('\n  - ')}`) } else if (total <= 15) console.log(`ok   ${path}`)
      next()
    }
    const start = () => {
      worker = new Worker(new URL(import.meta.url), { workerData: { show } })
      worker.on('message', report)
      worker.on('error', (e) => { start(); report([`checker crashed: ${e.message}`]) })
    }
    const next = () => {
      path = queue.shift()
      if (!path) { worker.terminate(); return done() }
      timer = setTimeout(() => { worker.terminate(); start(); report(['took over 30 seconds: endless loop?']) }, 30_000)
      worker.postMessage(path)
    }
    start()
    next()
  })))
  if (missing.length) console.log(`MISSING ${missing.join(', ')}`)
  console.log(`${total - failed}/${wanted.length} lessons pass`)
  process.exitCode = failed || missing.length ? 1 : 0
} else {
  const { loadHarness } = await import('./harness.mjs')
  const h = await loadHarness()
  parentPort.on('message', (path) => {
    let bad
    try { bad = checkLesson(h, path, workerData.show) } catch (e) { bad = [e.message] }
    parentPort.postMessage(bad)
  })
}

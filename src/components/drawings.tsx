import { useLayoutEffect, useRef } from 'react'
import type { Entry, Heap, Step, Val, Viz, VizHint } from '../types'

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true }
type Seq = Extract<Entry, { items: Val[] }>
const isSeq = (e?: Entry): e is Seq => !!e && 'items' in e
const at = (heap: Heap, v?: Val) => (v?.[0] === 'r' ? heap[v[1]] : undefined)
const attr = (e: Entry | undefined, name: string) => (e?.t === 'obj' ? e.attrs.find(([k]) => k === name)?.[1] : undefined)
const has = (e: Entry, name: string) => attr(e, name) !== undefined

export function show(v: Val | undefined, heap: Heap, depth = 0): string {
  if (!v) return ''
  if (v[0] === 'p') return v[1]
  const e = heap[v[1]]
  if (!e) return '…'
  if (e.t === 'obj') {
    const label = nodeLabel(e, heap)
    return label === null ? e.cls : `${e.cls}(${label})`
  }
  if (depth > 2) return '…'
  const inner = e.t === 'dict'
    ? e.pairs.map(([k, x]) => `${show(k, heap, depth + 1)}: ${show(x, heap, depth + 1)}`)
    : e.items.map((x) => show(x, heap, depth + 1))
  const text = inner.join(', ') + (e.n > inner.length ? ', …' : '')
  if (e.t === 'dict') return `{${text}}`
  if (e.t === 'set') return e.n ? `{${text}}` : 'set()'
  if (e.t === 'tuple') return e.n === 1 ? `(${text},)` : `(${text})`
  return e.t === 'deque' ? `deque([${text}])` : `[${text}]`
}

function nodeLabel(e: Entry, heap: Heap): string | null {
  for (const name of ['val', 'value', 'key', 'data', 'name', 'char']) {
    const v = attr(e, name)
    if (v) return show(v, heap, 2)
  }
  return null
}

/** Says what changed in one variable, pointing at the single cell when a long list was edited in place. */
export function describeChange(name: string, before: Val, oldHeap: Heap, after: Val, heap: Heap): string {
  const a = at(oldHeap, before), b = at(heap, after)
  if (isSeq(a) && isSeq(b) && a.t === 'list' && b.t === 'list' && a.n === b.n) {
    const spots = b.items.flatMap((v, i) => (show(a.items[i], oldHeap) !== show(v, heap) ? [i] : []))
    if (spots.length === 1) return describeChange(`${name}[${spots[0]}]`, a.items[spots[0]], oldHeap, b.items[spots[0]], heap)
  }
  const text = `${name} changed from ${show(before, oldHeap)} to ${show(after, heap)}`
  return text.length > 110 ? `${name} changed` : text
}

/** Variables visible now: the running function first, then its callers. */
const lookup = (step: Step, name: string): Val | undefined => {
  for (let i = step.frames.length - 1; i >= 0; i--) {
    const v = step.frames[i].vars.find(([k]) => k === name)
    if (v) return v[1]
  }
}
const lookupInt = (step: Step, name?: string) => {
  const v = name ? lookup(step, name) : undefined
  return v?.[0] === 'p' && /^-?\d+$/.test(v[1]) ? Number(v[1]) : undefined
}

/** Without a hint, a variable points into a list only if the code really uses it that way, as in nums[i]. */
const indexVars = (code: string, lists: string[]) =>
  [...new Set([...code.matchAll(/(\w+)\[(\w+)\]/g)].filter(([, list]) => lists.includes(list)).map(([, , i]) => i))]

function pointersFor(step: Step, names: string[], n: number) {
  const byIndex: Record<number, string[]> = {}
  for (const name of names) {
    const i = lookupInt(step, name)
    if (i !== undefined && i >= -1 && i <= n) (byIndex[i] ??= []).push(name)
  }
  return byIndex
}

/** Slides each pointer from the place it had before, so the eye can follow it from cell to cell. */
function useSlide() {
  const box = useRef<HTMLDivElement>(null), were = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const now = new Map<string, number>()
    for (const el of box.current?.querySelectorAll<HTMLElement>('[data-slide]') ?? []) {
      const name = el.dataset.slide!, x = el.offsetLeft, from = were.current.get(name)
      now.set(name, x)
      if (from !== undefined && from !== x && !calm.matches) el.animate([{ transform: `translateX(${from - x}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' })
    }
    were.current = now
  })
  return box
}

function Cells({ e, prev, step, hint, auto }: { e: Seq; prev?: Entry; step: Step; hint?: VizHint; auto: string[] }) {
  const before = isSeq(prev) ? prev : undefined
  const box = useSlide()
  const indexed = e.t !== 'set'
  const pointers = indexed ? pointersFor(step, hint?.pointers ?? auto, e.n) : {}
  const nums = e.items.map((v) => (v[0] === 'p' ? Number(v[1]) : NaN))
  const bars = hint?.as === 'bars' && nums.every(Number.isFinite)
  const low = Math.min(0, ...nums), span = Math.max(1, Math.max(0, ...nums) - low)
  const slot = (i: number, body: React.ReactNode) => (
    <div className="slot" key={i}>
      {body}
      {indexed && <span className="index">{i >= 0 && i < e.n ? i : ''}</span>}
      {pointers[i] && <span className="pointer">{pointers[i].map((p) => <b key={p} data-slide={p}>{p}</b>)}</span>}
    </div>
  )
  if (!e.n && !Object.keys(pointers).length) return <p className="quiet">empty</p>
  return (
    <div className={bars ? 'cells bars' : 'cells'} ref={box}>
      {pointers[-1] && slot(-1, <span className="cell ghost" />)}
      {e.items.map((v, i) => {
        const text = show(v, step.heap, 1)
        const changed = before && text !== show(before.items[i], step.heap, 1)
        return slot(i, (
          <span className={changed ? 'cell changed' : 'cell'} style={bars ? { height: `${1.8 + ((nums[i] - low) / span) * 6}rem` } : undefined}>{text}</span>
        ))
      })}
      {e.n > e.items.length && <span className="quiet">and {e.n - e.items.length} more</span>}
      {pointers[e.n] && slot(e.n, <span className="cell ghost" />)}
    </div>
  )
}

function Grid({ e, prev, prevHeap, step, hint }: { e: Seq; prev?: Entry; prevHeap?: Heap; step: Step; hint?: VizHint }) {
  const row = lookupInt(step, hint?.row), col = lookupInt(step, hint?.col)
  const rows = e.items.map((v) => at(step.heap, v) as Seq)
  const width = Math.max(...rows.map((r) => r.items.length))
  return (
    <table className="grid">
      <thead><tr><td />{Array.from({ length: width }, (_, c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, y) => {
          const old = isSeq(prev) && prevHeap ? at(prevHeap, prev.items[y]) : undefined
          return (
            <tr key={y}>
              <th scope="row">{y}</th>
              {r.items.map((v, x) => {
                const text = show(v, step.heap, 1)
                const changed = isSeq(old) && show(old.items[x], prevHeap!, 1) !== text
                return <td key={x} className={`${changed ? 'changed ' : ''}${y === row && x === col ? 'here' : ''}`}>{text}</td>
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Pairs({ e, prev, prevHeap, heap }: { e: Extract<Entry, { t: 'dict' }>; prev?: Entry; prevHeap?: Heap; heap: Heap }) {
  if (!e.pairs.length) return <p className="quiet">empty</p>
  const old = prev?.t === 'dict' && prevHeap ? new Map(prev.pairs.map(([k, v]) => [show(k, prevHeap), show(v, prevHeap)])) : undefined
  return (
    <table className="pairs"><tbody>
      {e.pairs.map(([k, v]) => {
        const key = show(k, heap), text = show(v, heap)
        return <tr key={key}><th scope="row">{key}</th><td className={old && old.get(key) !== text ? 'changed' : ''}>{text}</td></tr>
      })}
    </tbody></table>
  )
}

/* ---------- trees: binary trees, tries, and lists drawn as heaps ---------- */

const clip = (s: string) => (s.length > 5 ? s.slice(0, 4) + '…' : s)

type TNode = { id: string; label: string; edge?: string; mark?: boolean; tags: string[]; kids: (TNode | null)[] }

function Tree({ roots }: { roots: TNode[] }) {
  const GAP = 50, ROW = 64, nodes: (TNode & { x: number; y: number })[] = [], edges: { x1: number; y1: number; x2: number; y2: number; label?: string }[] = []
  let leaf = 0
  const place = (n: TNode, depth: number): number => {
    const kids = n.kids.some(Boolean) ? n.kids : []
    const xs = kids.map((k) => (k ? place(k, depth + 1) : leaf++ * GAP))
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : leaf++ * GAP
    const y = depth * ROW
    kids.forEach((k, i) => k && edges.push({ x1: x, y1: y, x2: xs[i], y2: y + ROW, label: k.edge }))
    nodes.push({ ...n, x, y })
    return x
  }
  roots.forEach((r) => place(r, 0))
  const w = Math.max(...nodes.map((n) => n.x)) + 70, h = Math.max(...nodes.map((n) => n.y)) + 76
  return (
    <svg className="tree" width={w} height={h} viewBox={`-35 -26 ${w} ${h}`} role="img" aria-label={`Tree with nodes ${nodes.map((n) => n.label).join(', ')}`}>
      {edges.map((e, i) => (
        <g key={i}>
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} />
          {e.label && <text className="edge" x={(e.x1 + e.x2) / 2 + 7} y={(e.y1 + e.y2) / 2}>{e.label}</text>}
        </g>
      ))}
      {nodes.map((n) => (
        <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
          <circle r="18" className={n.mark ? 'mark' : ''} />
          <text dy="5">{clip(n.label)}</text>
          {n.tags.length > 0 && <text className="tag" x="17" y="-15">{n.tags.join(', ')}</text>}
        </g>
      ))}
    </svg>
  )
}

type Tags = Map<number, string[]>

function objectTree(id: number, heap: Heap, tags: Tags, seen: Set<number>, edge?: string): TNode | null {
  const e = heap[id]
  if (!e || seen.has(id)) return null
  seen.add(id)
  const child = (v?: Val, label?: string) => (v?.[0] === 'r' ? objectTree(v[1], heap, tags, seen, label) : null)
  const children = at(heap, attr(e, 'children'))
  const kids = children?.t === 'dict' ? children.pairs.map(([k, v]) => child(v, show(k, heap).replace(/^'|'$/g, '')))
    : isSeq(children) ? children.items.map((v) => child(v))
    : [child(attr(e, 'left')), child(attr(e, 'right'))]
  const end = e.t === 'obj' && e.attrs.some(([k, v]) => /^(is_word|is_end|end|is_end_of_word)$/.test(k) && v[1] === 'True')
  return { id: String(id), label: nodeLabel(e, heap) ?? '', edge, mark: end, tags: tags.get(id) ?? [], kids }
}

function HeapTree({ e, step, hint }: { e: Seq; step: Step; hint?: VizHint }) {
  if (!e.items.length) return <p className="quiet">empty</p>
  const from = hint?.base ?? 0
  if (e.items.length <= from) return <p className="quiet">empty</p>
  const pointers = pointersFor(step, hint?.pointers ?? [], e.n)
  const kid = (i: number) => (from ? [2 * i, 2 * i + 1] : [2 * i + 1, 2 * i + 2])
  const make = (i: number): TNode | null => i >= e.items.length ? null : {
    id: String(i), label: show(e.items[i], step.heap, 1), mark: !!pointers[i], tags: pointers[i] ?? [], kids: kid(i).map(make),
  }
  return <Tree roots={[make(from)!]} />
}

/* ---------- graphs ---------- */

type Edge = { a: string; b: string; w?: string }
function readGraph(e: Entry, heap: Heap): { nodes: string[]; edges: Edge[] } | null {
  const rows: [string, Val][] = e.t === 'dict' ? e.pairs.map(([k, v]) => [show(k, heap), v]) : isSeq(e) ? e.items.map((v, i) => [String(i), v]) : []
  const nodes = rows.map(([k]) => k), edges: Edge[] = []
  for (const [a, v] of rows) {
    const list = at(heap, v)
    if (list?.t === 'dict') list.pairs.forEach(([k, w]) => edges.push({ a, b: show(k, heap), w: show(w, heap) }))
    else if (isSeq(list)) for (const x of list.items) {
      const pair = at(heap, x)
      if (isSeq(pair) && pair.items.length >= 2) {
        const [p, q] = pair.items.map((y) => show(y, heap))
        edges.push(nodes.includes(p) || !nodes.includes(q) ? { a, b: p, w: q } : { a, b: q, w: p })
      } else edges.push({ a, b: show(x, heap) })
    } else return null
  }
  for (const { b } of edges) if (!nodes.includes(b)) nodes.push(b)
  return nodes.length ? { nodes, edges } : null
}

function visitedNodes(step: Step, name?: string): Set<string> {
  const e = at(step.heap, name ? lookup(step, name) : undefined)
  if (e?.t === 'dict') return new Set(e.pairs.filter(([, v]) => v[0] === 'r' || !/^(False|inf)$/.test(v[1])).map(([k]) => show(k, step.heap)))
  if (!isSeq(e)) return new Set()
  // A list holding True, False, inf or None is indexed by node, as in seen[node] or dist[node].
  const flags = e.t === 'list' && e.items.some((v) => /^(True|False|inf|None)$/.test(show(v, step.heap)))
  return new Set(flags ? e.items.flatMap((v, i) => (/^(False|None|inf)$/.test(show(v, step.heap)) ? [] : [String(i)])) : e.items.map((v) => show(v, step.heap)))
}

function Graph({ e, step, hint }: { e: Entry; step: Step; hint: VizHint }) {
  const g = readGraph(e, step.heap)
  if (!g) return <p className="quiet">empty</p>
  const size = Math.max(230, g.nodes.length * 42), mid = size / 2, ring = mid - 34
  const pos = new Map(g.nodes.map((n, i) => {
    const a = (i / g.nodes.length) * 2 * Math.PI - Math.PI / 2
    return [n, g.nodes.length === 1 ? [mid, mid] : [mid + ring * Math.cos(a), mid + ring * Math.sin(a)]] as const
  }))
  const has = new Set(g.edges.map((x) => `${x.a}|${x.b}`))
  const current = hint.current ? show(lookup(step, hint.current), step.heap) : ''
  const visited = visitedNodes(step, hint.visited)
  return (
    <svg className="graph" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Graph. Current node ${current || 'none'}. Visited ${[...visited].join(', ') || 'none'}.`}>
      <defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" /></marker></defs>
      {g.edges.map(({ a, b, w }, i) => {
        const both = has.has(`${b}|${a}`)
        if (a === b) {
          const [x, y] = pos.get(a)!
          return <path key={i} className="loop" d={`M${x - 9} ${y - 15}c-12 -24 30 -24 18 0`} />
        }
        if (both && g.nodes.indexOf(a) > g.nodes.indexOf(b)) return null
        const [x1, y1] = pos.get(a)!, [x2, y2] = pos.get(b)!, d = Math.hypot(x2 - x1, y2 - y1)
        const back = g.edges.find((x) => x.a === b && x.b === a)
        const label = w !== undefined && both && back?.w !== w ? `${w} / ${back?.w}` : w
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2 - ((x2 - x1) / d) * 19} y2={y2 - ((y2 - y1) / d) * 19} markerEnd={both ? undefined : 'url(#tip)'} />
            {label !== undefined && <text className="edge" x={x1 + (x2 - x1) * 0.42} y={y1 + (y2 - y1) * 0.42 - 4}>{label}</text>}
          </g>
        )
      })}
      {g.nodes.map((n) => {
        const [x, y] = pos.get(n)!
        return (
          <g key={n} transform={`translate(${x} ${y})`}>
            <circle r="18" className={n === current ? 'mark' : visited.has(n) ? 'seen' : ''} />
            <text dy="5">{clip(n.replace(/^'|'$/g, ''))}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- linked lists ---------- */

function Chains({ ids, heap, tags }: { ids: number[]; heap: Heap; tags: Tags }) {
  const next = (id: number) => { const v = attr(heap[id], 'next'); return v?.[0] === 'r' ? v[1] : undefined }
  const targets = new Set(ids.map(next))
  const seen = new Set<number>()
  const chains = [...ids.filter((id) => !targets.has(id)), ...ids].flatMap((start) => {
    if (seen.has(start)) return []
    const nodes: number[] = []
    let id: number | undefined = start
    while (id !== undefined && heap[id] && !seen.has(id)) { seen.add(id); nodes.push(id); id = next(id) }
    return [{ nodes, end: id }]
  })
  return (
    <>
      {chains.map(({ nodes, end }) => (
        <div className="chain" key={nodes[0]}>
          {nodes.map((id, i) => {
            const prev = attr(heap[id], 'prev')
            const linkedBack = i > 0 && prev?.[0] === 'r' && prev[1] === nodes[i - 1]
            return (
              <div className="link" key={id}>
                {i > 0 && <span className="arrow" aria-hidden>{linkedBack ? '⇄' : '→'}</span>}
                <div className="slot"><span className="cell">{nodeLabel(heap[id], heap) ?? '•'}</span>
                  <span className="pointer">{tags.get(id)?.map((t) => <b key={t}>{t}</b>)}</span></div>
              </div>
            )
          })}
          <div className="link"><span className="arrow" aria-hidden>→</span>
            <div className="slot"><span className="quiet">{end === undefined ? 'None' : heap[end] ? `${nodes.includes(end) ? 'back' : 'on'} to ${nodeLabel(heap[end], heap) ?? 'a node'}` : '…'}</span></div></div>
        </div>
      ))}
    </>
  )
}

/* ---------- everything the current step can see ---------- */

export function Picture({ step, prev, code, viz = {} }: { step: Step; prev?: Step; code: string; viz?: Viz }) {
  const { heap } = step
  const names: Tags = new Map()
  const add = (v: Val, label: string) => {
    if (v[0] !== 'r') return
    const list = names.get(v[1]) ?? []
    if (!list.includes(label)) names.set(v[1], [...list, label])
  }
  ;[...step.frames].reverse().forEach((f) => f.vars.forEach(([k, v]) => k !== 'self' && add(v, k)))
  if (step.ret) add(step.ret, 'returned')

  const kind = (e: Entry) => (has(e, 'left') && has(e, 'right')) || has(e, 'children') ? 'tree' : has(e, 'next') ? 'chain' : ''
  const ids = Object.keys(heap).map(Number)
  const treeIds = ids.filter((id) => kind(heap[id]) === 'tree'), chainIds = ids.filter((id) => kind(heap[id]) === 'chain')
  // Label nodes that are held by another object, such as the head of a list class.
  for (const id of ids) {
    const e = heap[id]
    if (e.t === 'obj' && !kind(e)) e.attrs.forEach(([k, v]) => { if (v[0] === 'r' && heap[v[1]] && kind(heap[v[1]])) add(v, k) })
  }

  const kidsOf = (id: number) => {
    const e = heap[id], c = at(heap, attr(e, 'children'))
    return (c?.t === 'dict' ? c.pairs.map((p) => p[1]) : isSeq(c) ? c.items : [attr(e, 'left'), attr(e, 'right')]).flatMap((v) => (v?.[0] === 'r' ? [v[1]] : []))
  }
  const childIds = new Set(treeIds.flatMap(kidsOf)), seen = new Set<number>()
  const roots = [...treeIds.filter((id) => !childIds.has(id)), ...treeIds].map((id) => objectTree(id, heap, names, seen)).filter((n) => n !== null)

  const cards = [...names].filter(([id]) => heap[id] && !kind(heap[id])).map(([id, labels]) => {
    const e = heap[id], before = prev?.heap[id], name = labels.find((l) => viz[l]), hint = name ? viz[name] : undefined
    const auto = indexVars(code, labels)
    const nested = isSeq(e) && e.t !== 'set' && e.items.length > 0 && e.items.every((v) => { const x = at(heap, v); return isSeq(x) && x.t === 'list' })
    let body: React.ReactNode
    if (hint?.as === 'graph') body = <Graph e={e} step={step} hint={hint} />
    else if (isSeq(e) && hint?.as === 'heap') body = <><HeapTree e={e} step={step} hint={hint} /><Cells e={e} prev={before} step={step} hint={hint} auto={auto} /></>
    else if (isSeq(e) && nested) body = <Grid e={e} prev={before} prevHeap={prev?.heap} step={step} hint={hint} />
    else if (isSeq(e)) body = <Cells e={e} prev={before} step={step} hint={hint} auto={auto} />
    else if (e.t === 'dict') body = <Pairs e={e} prev={before} prevHeap={prev?.heap} heap={heap} />
    else body = <dl className="object">{e.attrs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{show(v, heap)}</dd></div>)}</dl>
    return (
      <figure key={id} className={hint ? 'main-figure' : ''}>
        <figcaption><b>{labels.join(' and ')}</b> {e.t === 'obj' ? e.cls : e.t}{labels.length > 1 && ', one object with several names'}</figcaption>
        <div className="scroll">{body}</div>
      </figure>
    )
  })
  if (!cards.length && !roots.length && !chainIds.length) return null
  return (
    <div className="picture">
      {roots.length > 0 && <figure><figcaption>Tree</figcaption><div className="scroll"><Tree roots={roots} /></div></figure>}
      {chainIds.length > 0 && <figure><figcaption>Linked nodes</figcaption><div className="scroll"><Chains ids={chainIds} heap={heap} tags={names} /></div></figure>}
      {cards}
    </div>
  )
}

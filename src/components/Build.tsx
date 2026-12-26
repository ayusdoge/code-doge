import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { bring } from '../bring'
import { check, stop } from '../python/client'
import { explain } from '../python/errors'
import { answer, play } from '../sound'
import { bonk, praise } from '../words'
import { markSolved, useProgress } from '../store'
import { mix, place, type Drop } from '../tiles'
import type { Problem } from '../types'
import { Verdict } from './Verdict'
import { useDrag } from './useDrag'
import './Build.css'

/** Builds a program from its lines: tap them into order, and drag them to fix a mistake. The real tests run it, so any order that works is right. */
export function Build({ problem: p, lines, storeKey, onType }: { problem: Problem; lines: string[]; storeKey: string; onType: () => void }) {
  const { lang } = useProgress()
  const [order] = useState(() => mix(lines))
  const [used, setUsed] = useState<number[]>([])
  const [state, setState] = useState<{ good: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  useEffect(() => () => { if (busyRef.current) stop() }, [])
  const program = useRef<HTMLOListElement>(null), tray = useRef<HTMLUListElement>(null)
  const verdict = useRef<HTMLDivElement>(null)
  useEffect(() => { if (state) bring(verdict.current) }, [state])
  const [said, setSaid] = useState('')
  const drag = useDrag({ used, off: busy, program, tray, onDrop: (id: number, drop: Drop) => move(place(used, id, drop)) })
  const move = (next: number[]) => { drag.remember(); setUsed(next); setState(null); setSaid(''); play('tap') }
  /** The arrow keys do what dragging does. */
  const nudge = (e: KeyboardEvent, i: number) => {
    const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0, to = used.indexOf(i) + by
    if (!by || busy) return
    e.preventDefault()
    if (to < 0 || to >= used.length) return
    move(place(used, i, { on: used[to] }))
    setSaid(`Line ${to + 1} of ${used.length}`)
    requestAnimationFrame(() => drag.focus(i))
  }

  async function test() {
    setBusy(true); busyRef.current = true; setState(null)
    try {
      const results = await check(used.map((i) => lines[i]).join('\n'), p.support, p.tests), bad = results.find((r) => !r.ok)
      if (!bad) markSolved(storeKey)
      answer(!bad, storeKey)
      setState(!bad ? { good: true, text: 'Your program works. Python ran it and every test passed.' }
        : { good: false, text: bad.error ? explain(bad.error, lang) || 'Python could not run the lines in this order. Drag a line to where it belongs, then try again.' : `It showed "${bad.got || 'nothing'}" instead of "${bad.want}". Drag a line to where it belongs, then try again.` })
    } catch (e) {
      setState({ good: false, text: (e as Error).message })
    }
    setBusy(false); busyRef.current = false
  }

  const left = order.filter((i) => !used.includes(i))
  const { drop, dragging } = drag
  const on = drop && drop !== 'out' && 'on' in drop ? drop.on : null, at = drop && drop !== 'out' && 'at' in drop ? drop.at : null
  const look = (i: number) => (i === dragging ? 'tile held' : 'tile')
  // The whole row lights up, because the tile being held covers most of what is under it.
  const row = (n: number) => (on === used[n] ? 'trade' : at === n ? 'drop-here' : at === used.length && n === used.length - 1 && !left.length ? 'drop-after' : undefined)
  return (
    <div className={dragging === null ? 'build' : 'build dragging'}>
      <p className="quiet">Tap the lines in the order Python should run them. To fix a mistake, <span className="by-finger">hold a line and </span>drag it to a new place, or drop it on another line to swap them.</p>
      <ol className="build-program" aria-label="Your program" ref={program}>
        {used.map((i, n) => <li key={i} className={row(n)}><button className={look(i)} disabled={busy} {...drag.tile(i, () => move(used.filter((x) => x !== i)))} onKeyDown={(e) => nudge(e, i)} aria-label={`Take out: ${lines[i].trim()}`} aria-describedby="build-keys"><code>{lines[i]}</code></button></li>)}
        {left.length > 0 && <li className={`build-gap${at === used.length ? ' drop-in' : ''}`} aria-hidden />}
      </ol>
      {left.length > 0 && <ul className={`build-tiles${drop === 'out' ? ' drop-in' : ''}`} aria-label="Lines to use" ref={tray}>
        {left.map((i) => <li key={i}><button className={look(i)} disabled={busy} {...drag.tile(i, () => move([...used, i]))} aria-label={`Add: ${lines[i].trim()}`}><code>{lines[i]}</code></button></li>)}
      </ul>}
      <p id="build-keys" hidden>The up and down arrow keys move this line.</p>
      <p className="sr" role="status">{said}</p>
      <div className="controls">
        <button className="primary big" disabled={left.length > 0 || busy} onClick={test}>{busy ? 'Checking…' : 'Check'}</button>
        <button className="plain" onClick={onType}>Type it myself</button>
      </div>
      <div className="ran" ref={verdict}>{state && <Verdict good={state.good} title={state.good ? praise(storeKey) : bonk(storeKey)}>{state.text}</Verdict>}</div>
    </div>
  )
}

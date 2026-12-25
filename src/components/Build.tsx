import { useEffect, useRef, useState } from 'react'
import { check, stop } from '../python/client'
import { explain } from '../python/errors'
import { answer, play } from '../sound'
import { bonk, praise } from '../words'
import { markSolved, useProgress } from '../store'
import { mix } from '../tiles'
import type { Problem } from '../types'
import { Verdict } from './Verdict'
import './Build.css'

/** Builds a program by tapping its lines into order. The real tests run it, so any order that works is right. */
export function Build({ problem: p, lines, storeKey, onType }: { problem: Problem; lines: string[]; storeKey: string; onType: () => void }) {
  const { lang } = useProgress()
  const [order] = useState(() => mix(lines))
  const [used, setUsed] = useState<number[]>([])
  const [state, setState] = useState<{ good: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  useEffect(() => () => { if (busyRef.current) stop() }, [])
  const move = (next: number[]) => { setUsed(next); setState(null); play('tap') }

  async function test() {
    setBusy(true); busyRef.current = true; setState(null)
    try {
      const results = await check(used.map((i) => lines[i]).join('\n'), p.support, p.tests), bad = results.find((r) => !r.ok)
      if (!bad) markSolved(storeKey)
      answer(!bad, storeKey)
      setState(!bad ? { good: true, text: 'Your program works. Python ran it and every test passed.' }
        : { good: false, text: bad.error ? explain(bad.error, lang) || 'Python could not run the lines in this order. Tap a line to take it out, then try again.' : `It showed "${bad.got || 'nothing'}" instead of "${bad.want}". Tap a line to take it out, then try again.` })
    } catch (e) {
      setState({ good: false, text: (e as Error).message })
    }
    setBusy(false); busyRef.current = false
  }

  const left = order.filter((i) => !used.includes(i))
  return (
    <div className="build">
      <p className="quiet">Tap the lines in the order Python should run them.</p>
      <ol className="build-program" aria-label="Your program">
        {used.map((i) => <li key={i}><button className="tile" disabled={busy} onClick={() => move(used.filter((x) => x !== i))} aria-label={`Take out: ${lines[i].trim()}`}><code>{lines[i]}</code></button></li>)}
        {left.length > 0 && <li className="build-gap" aria-hidden />}
      </ol>
      {left.length > 0 && <ul className="build-tiles" aria-label="Lines to use">
        {left.map((i) => <li key={i}><button className="tile" disabled={busy} onClick={() => move([...used, i])} aria-label={`Add: ${lines[i].trim()}`}><code>{lines[i]}</code></button></li>)}
      </ul>}
      <div className="controls">
        <button className="primary big" disabled={left.length > 0 || busy} onClick={test}>{busy ? 'Checking…' : 'Check'}</button>
        <button className="plain" onClick={onType}>Type it myself</button>
      </div>
      {state && <Verdict good={state.good} title={state.good ? praise(storeKey) : bonk(storeKey)}>{state.text}</Verdict>}
    </div>
  )
}

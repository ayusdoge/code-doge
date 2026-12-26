import { accountsOn, useSignedIn } from '../account'
import { useEffect, useRef, useState } from 'react'
import { LESSON_POINTS, unopened } from '../coins'
import { streak, useProgress } from '../store'
import type { Stage } from '../types'
import { Chest } from './Coins'
import { useVoice } from './Doge'
import { dogeOf, PAW } from './dogeDrawing'
import { FINISHED } from '../words'
import './Finish.css'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** The end of a lesson: Doge hops on to the next stone, and the XP counts up, and a chest waits to be opened. */
export function Finish({ stage, id, title, after }: { stage: Stage; id: string; title: string; after?: { id: string; title: string } }) {
  const p = useProgress()
  const { lessons, wear } = p
  const signedIn = useSignedIn()
  const doge = useRef<SVGGElement>(null)
  useVoice(doge, true)
  const [shown, setShown] = useState(calm.matches ? LESSON_POINTS : 0)
  useEffect(() => {
    if (shown >= LESSON_POINTS) return
    const t = setTimeout(() => setShown(shown + 1), shown ? 45 : 700)
    return () => clearTimeout(t)
  }, [shown])
  const at = stage.lessons.findIndex((l) => l.id === id), size = stage.lessons.length, n = streak(p)
  const whole = stage.lessons.every((l) => lessons[l.id])
  const keys = unopened(p, [stage]).filter((k) => k === `lesson:${id}` || k === `stage:${stage.id}`)
  const stop = Math.min(at + 1, size - 1) * 100 + 50
  return (
    <main className="finish">
      <p className="finish-says">{FINISHED}</p>
      <h1>{whole ? `You finished ${stage.title}` : `Done: ${title}`}</h1>
      <svg className="finish-row" viewBox={`0 -75 ${size * 100} 185`} style={{ maxWidth: `${size * 7}rem` }} aria-hidden>
        <path className="stones-track" d={`M50 65H${size * 100 - 50}`} />
        {stage.lessons.map((l, i) => <rect key={l.id} className={lessons[l.id] ? 'finish-done' : 'finish-todo'} x={i * 100 + 20} y="35" width="60" height="60" rx="21" />)}
        {stage.lessons.map((l, i) => lessons[l.id] && <path key={l.id} className="finish-paw" d={PAW} transform={`translate(${i * 100 + 50} 65)`} />)}
        <g className="finish-doge" style={{ '--from': `translateX(${at * 100 + 50 - stop}px)` } as React.CSSProperties}>
          <g className="finish-hop"><g transform={`translate(${stop - 62} -62) scale(0.6)`}><g ref={doge} className="doge-acts act-conduct late" dangerouslySetInnerHTML={{ __html: dogeOf('wow', wear) }} /></g></g>
        </g>
      </svg>
      <div className="finish-earned">
        <div className="finish-numbers">
          <p><b>+{shown}</b> XP</p>
          <p><b>{n}</b> {n === 1 ? 'day' : 'days'} in a row</p>
        </div>
        <Chest keys={keys} title={keys.length > 1 ? 'Open your chests' : 'Open your chest'} many={keys.length > 1 ? 'One for this lesson, and a big one for the whole stage.' : undefined} />
      </div>
      <div className="controls">
        {after ? <a className="button primary big" href={`#/lesson/${after.id}`}>Next: {after.title}</a> : <p>That was the last lesson of the whole trail.</p>}
        <a className="button big" href="#/">Back to my path</a>
      </div>
      {accountsOn && !signedIn && <p><a href="#/account">Sign in to keep your XP and coins on every device</a></p>}
    </main>
  )
}

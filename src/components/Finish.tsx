import { accountsOn, useSignedIn } from '../account'
import { useRef } from 'react'
import { LESSON_POINTS, PART_POINTS, unopened } from '../coins'
import { useCountUp } from '../countUp'
import type { LessonPart } from '../parts'
import { streak, useProgress } from '../store'
import type { Stage } from '../types'
import { Chest } from './Coins'
import { Remind } from './Remind'
import { useVoice } from './Doge'
import { dogeOf, PAW } from './dogeDrawing'
import { finished } from '../words'
import './Finish.css'

/** One stone for each thing to do. Doge hops from the one that was just finished to the next. */
function Row({ done, at, talks }: { done: boolean[]; at: number; talks?: boolean }) {
  const { wear } = useProgress()
  const doge = useRef<SVGGElement>(null)
  useVoice(doge, !!talks)
  const size = done.length, stop = Math.min(at + 1, size - 1) * 100 + 50
  return (
    <svg className="finish-row" viewBox={`0 -75 ${size * 100} 185`} style={{ maxWidth: `${size * 7}rem` }} aria-hidden>
      <path className="stones-track" d={`M50 65H${size * 100 - 50}`} />
      {done.map((yes, i) => <rect key={i} className={yes ? 'finish-done' : 'finish-todo'} x={i * 100 + 20} y="35" width="60" height="60" rx="21" />)}
      {done.map((yes, i) => yes && <path key={i} className="finish-paw" d={PAW} transform={`translate(${i * 100 + 50} 65)`} />)}
      <g className="finish-doge" style={{ '--from': `translateX(${at * 100 + 50 - stop}px)` } as React.CSSProperties}>
        <g className="finish-hop"><g transform={`translate(${stop - 62} -62) scale(0.6)`}><g ref={doge} className={talks ? 'doge-acts act-conduct late' : undefined} dangerouslySetInnerHTML={{ __html: dogeOf('wow', wear) }} /></g></g>
      </g>
    </svg>
  )
}

const Earned = ({ xp }: { xp: number }) => {
  const n = streak(useProgress())
  return (
    <div className="finish-numbers">
      <p><b>+{xp}</b> XP</p>
      <p><b>{n}</b> {n === 1 ? 'day' : 'days'} in a row</p>
    </div>
  )
}

/** The end of a lesson: Doge hops on to the next stone, and the XP counts up, and a chest waits to be opened. */
export function Finish({ stage, id, title, after }: { stage: Stage; id: string; title: string; after?: { id: string; title: string } }) {
  const p = useProgress()
  const { lessons } = p
  const signedIn = useSignedIn()
  const shown = useCountUp(LESSON_POINTS, 700)
  const whole = stage.lessons.every((l) => lessons[l.id])
  const keys = unopened(p, [stage]).filter((k) => k === `lesson:${id}` || k === `stage:${stage.id}`)
  return (
    <main className="finish">
      <p className="finish-says">{finished(id)}</p>
      <h1>{whole ? `You finished ${stage.title}` : `Done: ${title}`}</h1>
      <Row done={stage.lessons.map((l) => !!lessons[l.id])} at={stage.lessons.findIndex((l) => l.id === id)} talks />
      <div className="finish-earned">
        <Earned xp={shown} />
        <Chest keys={keys} title={keys.length > 1 ? 'Open your chests' : 'Open your chest'} many={keys.length > 1 ? 'One for this lesson, and a big one for the whole stage.' : undefined} />
      </div>
      <div className="controls">
        {after ? <a className="button primary big" href={`#/lesson/${after.id}`}>Next: {after.title}</a> : <p>That was the last lesson of the whole trail.</p>}
        {whole && <a className="button big" href={`#/certificate/${stage.id}`}>Get your certificate</a>}
        <a className="button big" href="#/">Back to my path</a>
      </div>
      {accountsOn && !signedIn && <p><a href="#/account">Sign in to keep your XP and coins on every device</a></p>}
      <Remind once />
    </main>
  )
}

/** The end of one part. It is a good place to stop, so it says so. */
export function PartDone({ id, title, parts, n }: { id: string; title: string; parts: LessonPart[]; n: number }) {
  const p = useProgress()
  const shown = useCountUp(PART_POINTS, 500)
  const left = parts.length - n, next = parts[n]
  return (
    <main className="finish">
      <h1>Part {n} done</h1>
      <Row done={parts.map((_, i) => !!p.parts[`${id}/${i + 1}`])} at={n - 1} />
      <Earned xp={shown} />
      <p className="finish-left">{left === 1 ? 'One more part' : `${left} more parts`} of {title}, then a chest of coins.</p>
      <div className="controls">
        <a className="button primary big" href={`#/lesson/${id}/${n + 1}`}>Next: {next.title}</a>
        <a className="button big" href="#/">Stop here for now</a>
      </div>
      <p>The next part takes about {next.minutes} {next.minutes === 1 ? 'minute' : 'minutes'}. Your place is kept.</p>
    </main>
  )
}

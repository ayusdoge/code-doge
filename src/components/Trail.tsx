import { useEffect, useRef, useState } from 'react'
import { useProgress } from '../store'
import type { Stage } from '../types'
import { DogeHead, Paw } from './Doge'
import './Trail.css'

const WIDE = 360, GAP = 112, TOP = 64, SWING = 86
type Point = { x: number; y: number }
/** The trail swings from side to side, four lessons to each side. */
const spot = (i: number): Point => ({ x: WIDE / 2 + Math.round(SWING * Math.sin((i * Math.PI) / 4)), y: TOP + i * GAP })
const curve = (points: Point[]) => points.map((p, i) => {
  if (!i) return `M${p.x} ${p.y}`
  const q = points[i - 1], half = (p.y + q.y) / 2
  return `C${q.x} ${half} ${p.x} ${half} ${p.x} ${p.y}`
}).join('')

/** The lessons of one stage as stones on a winding trail. Finished ones carry a paw print, and Doge sits on the next. */
function Stones({ stage, first, here }: { stage: Stage; first: number; here?: string }) {
  const { lessons: done } = useProgress()
  const [open, setOpen] = useState('')
  const box = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen('') }
    addEventListener('keydown', close); addEventListener('pointerdown', close)
    return () => { removeEventListener('keydown', close); removeEventListener('pointerdown', close) }
  }, [open])
  const { lessons } = stage
  const spots = lessons.map((_, i) => spot(i))
  const tall = TOP + (lessons.length - 1) * GAP + 72
  const at = lessons.findIndex((l) => l.id === here)
  // The walked part runs back from Doge over the finished lessons before him, or over the whole stage when it is done.
  const end = at >= 0 ? at : lessons.every((l) => done[l.id]) ? lessons.length - 1 : -1
  let start = end
  while (start > 0 && done[lessons[start - 1].id]) start--
  const walked = end < 0 ? [] : spots.slice(start, end + 1)
  return (
    <ol className="stones" ref={box} style={{ height: tall }}>
      <svg className="stones-back" viewBox={`0 0 ${WIDE} ${tall}`} width={WIDE} height={tall} aria-hidden>
        <path className="stones-track" d={curve(spots)} />
        {walked.length > 1 && <path className="stones-walked" pathLength={1} d={curve(walked)} />}
      </svg>
      {lessons.map((l, i) => {
        const { x, y } = spots[i], ticked = !!done[l.id], now = l.id === here
        return (
          <li key={l.id} style={{ left: `calc(50% + ${x - WIDE / 2}px)`, top: y }} className={`${now ? 'now' : ticked ? 'ticked' : ''}${x > WIDE / 2 ? ' right' : ''}`}>
            <button className="stone" aria-expanded={open === l.id} aria-current={now ? 'step' : undefined}
              aria-label={`${first + i}. ${l.title}${ticked ? ', done' : now ? ', you are here' : ''}`} onClick={() => setOpen(open === l.id ? '' : l.id)}>
              {now ? <DogeHead /> : ticked ? <Paw /> : first + i}
            </button>
            <span className="stone-name" aria-hidden>{l.title}</span>
            {open === l.id && (
              <div className="stone-card" style={{ '--shift': `${WIDE / 2 - x}px` } as React.CSSProperties}>
                <h3>{l.title}</h3>
                <p>{l.summary}</p>
                <a className="button primary" href={`#/lesson/${l.id}`}>{ticked ? 'Go over it again' : 'Start'}</a> <span>{l.parts ? `${l.parts.length} short parts` : `${l.minutes} min`}</span>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Every stage as a coloured band. The one that holds the lesson `here` starts open. */
export function Trail({ stages, here, all = stages }: { stages: Stage[]; here?: string; all?: Stage[] }) {
  const { lessons: done } = useProgress()
  return (
    <ol className="trail">
      {stages.map((s) => {
        const i = all.indexOf(s), finished = s.lessons.filter((l) => done[l.id]).length
        const first = 1 + all.slice(0, i).reduce((n, x) => n + x.lessons.length, 0)
        return (
          <li key={s.id} className={`band-${i % 4}`}>
            <details open={s.lessons.some((l) => l.id === here)}>
              <summary>
                <span className="band-number" aria-hidden>{i + 1}</span>
                <span className="band-name"><b>{s.title}</b><span>{s.goal}</span></span>
                <span className="band-count">{finished === s.lessons.length ? 'Done' : finished ? `${finished} of ${s.lessons.length}` : `${s.lessons.length} lessons`}</span>
              </summary>
              <Stones stage={s} first={first} here={here} />
            </details>
          </li>
        )
      })}
    </ol>
  )
}

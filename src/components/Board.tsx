import { useState, useSyncExternalStore } from 'react'
import { useProgress } from '../store'
import type { Stage } from '../types'
import { Head } from './Lambu'
import './Board.css'

const small = matchMedia('(max-width: 50rem)')
const useSmall = () => useSyncExternalStore((f) => { small.addEventListener('change', f); return () => small.removeEventListener('change', f) }, () => small.matches)

/** Every lesson is one square. Rows turn back at the end, as on a snakes and ladders board. */
export function Board({ stages, here, arrive }: { stages: Stage[]; here?: string; arrive?: boolean }) {
  const { lessons: done } = useProgress()
  const cols = useSmall() ? 8 : 12
  const [looking, setLooking] = useState<number | null>(null)
  const all = stages.flatMap((s, stage) => s.lessons.map((l) => ({ ...l, stage })))
  const rows = Math.ceil(all.length / cols)
  const place = (i: number) => {
    const row = Math.floor(i / cols), col = i % cols
    return { row, col: row % 2 ? cols - 1 - col : col }
  }
  // A little lower than the middle, so the number stays readable, and swaying from square to square.
  const middle = (i: number) => { const { row, col } = place(i); return [col * 100 + 50, row * 100 + 58] as const }
  const sway = (i: number) => { const [x, y] = middle(i); return [x, y + (i % 2 ? 9 : -9)] as const }

  const found = all.findIndex((l) => l.id === here)
  const head = found < 0 ? all.length - 1 : found
  let tail = head
  while (tail > 0 && done[all[tail - 1].id]) tail--
  // The tail comes in from outside the board, or covers one square after a jump ahead.
  const spine = Array.from({ length: head - tail + 1 }, (_, k) => (k === head - tail ? middle : sway)(tail + k))
  const [tx, ty] = middle(tail)
  if (tail === 0) spine.unshift([-24, 66])
  else spine.unshift([tx + (place(tail).row % 2 ? 40 : -40), ty])
  const moves = arrive && head > tail
  const [hx, hy] = middle(head), [px, py] = moves ? middle(head - 1) : [hx, hy]
  const body = `M${spine[0].join(' ')}` + spine.slice(1, -1).map(([x, y], k) => `Q${x} ${y} ${(x + spine[k + 2][0]) / 2} ${(y + spine[k + 2][1]) / 2}`).join('') + `L${spine.at(-1)!.join(' ')}`
  const shown = looking ?? head, square = all[shown]

  return (
    <div className="board-box">
      <div className="board" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }} onPointerLeave={() => setLooking(null)} onBlur={() => setLooking(null)}>
        {all.map((l, i) => {
          const { row, col } = place(i), now = l.id === here
          return (
            <a key={l.id} href={`#/lesson/${l.id}`} style={{ gridRow: row + 1, gridColumn: col + 1 }}
              className={`square${l.stage % 2 ? ' odd' : ''}${done[l.id] ? ' done' : ''}${now ? ' here' : ''}`}
              aria-label={`${i + 1}. ${l.title}${done[l.id] ? ', done' : now ? ', you are here' : ''}`} aria-current={now ? 'step' : undefined}
              onPointerEnter={() => setLooking(i)} onFocus={() => setLooking(i)}>{i + 1}</a>
          )
        })}
        <svg className="board-snake" viewBox={`0 0 ${cols * 100} ${rows * 100}`} aria-hidden>
          {moves && <mask id="grown" maskUnits="userSpaceOnUse" x="-60" y="0" width={cols * 100 + 60} height={rows * 100}><path className="arrive-body" d={body} pathLength={spine.length - 1} strokeDasharray={spine.length} /></mask>}
          <g mask={moves ? 'url(#grown)' : undefined}>
            <path className="lambu-body" d={body} strokeWidth="46" />
            <path className="lambu-bands" d={body} strokeWidth="46" strokeDasharray="12 38" />
          </g>
          <g className={moves ? 'arrive-head' : ''} style={{ transform: `translate(${hx}px, ${hy}px)`, '--from': `translate(${px}px, ${py}px)` } as React.CSSProperties}>
            <g transform={place(head).row % 2 ? 'scale(-1 1)' : undefined}><Head mood={arrive ? 'wow' : 'happy'} /></g>
          </g>
        </svg>
      </div>
      {square && <p className="board-label" aria-hidden><b>{shown + 1}. {square.title}</b> <span>{done[square.id] ? 'Done' : square.id === here ? 'You are here' : `${square.minutes} min`}</span></p>}
    </div>
  )
}

import { useProgress } from '../store'
import type { Stage } from '../types'

/** Every stage with its lessons. The stage that holds the lesson `here` starts open. */
export function Path({ stages, here }: { stages: Stage[]; here?: string }) {
  const p = useProgress()
  const firsts = stages.map((_, i) => 1 + stages.slice(0, i).reduce((n, s) => n + s.lessons.length, 0))
  return (
    <ol className="path">
      {stages.map((s, i) => {
        const finished = s.lessons.filter((l) => p.lessons[l.id]).length
        return (
          <li key={s.id}>
            <details open={s.lessons.some((l) => l.id === here)}>
              <summary>
                <span className="stage-number" aria-hidden>{i + 1}</span>
                <span className="stage-name"><b>{s.title}</b><span>{s.goal}</span></span>
                <span className="stage-count">{finished === s.lessons.length ? 'Done' : finished ? `${finished} of ${s.lessons.length} done` : `${s.lessons.length} lessons`}</span>
              </summary>
              <ol className="trail">
                {s.lessons.map((l) => {
                  const ticked = !!p.lessons[l.id], now = l.id === here, number = firsts[i] + s.lessons.indexOf(l)
                  return (
                    <li key={l.id} className={now ? 'now' : ticked ? 'ticked' : ''}>
                      <a href={`#/lesson/${l.id}`}>
                        <span className="stone" aria-hidden>{number}</span>
                        <b>{l.title}</b><small>{ticked ? 'Done' : now ? 'You are here' : `${l.minutes} min`}</small>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </details>
          </li>
        )
      })}
    </ol>
  )
}

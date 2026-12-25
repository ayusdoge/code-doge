import { Board } from '../components/Board'
import { loadStages, useLoad } from '../content'
import { day, points, streak, useProgress, type Progress } from '../store'
import type { Stage } from '../types'
import { Loading } from './Loading'

function nextLesson(stages: Stage[], p: Progress) {
  const all = stages.flatMap((s) => s.lessons)
  const from = Math.max(0, all.findIndex((l) => l.id === p.startAt))
  return all.find((l) => l.id === p.last && !p.lessons[l.id]) ?? all.slice(from).find((l) => !p.lessons[l.id]) ?? all.find((l) => !p.lessons[l.id])
}

function Week({ days }: { days: string[] }) {
  return (
    <ul className="week" aria-label="Days you learned this week">
      {[-6, -5, -4, -3, -2, -1, 0].map((n) => {
        const date = new Date(`${day(n)}T00:00`), done = days.includes(day(n))
        return (
          <li key={n} className={`${done ? 'done' : ''}${n === 0 ? ' today' : ''}`}>
            <span aria-hidden>{done ? '✓' : ''}</span><small>{n === 0 ? 'Today' : date.toLocaleDateString('en', { weekday: 'short' })}</small>
            <span className="sr">{done ? 'learned' : 'no lesson'}</span>
          </li>
        )
      })}
    </ul>
  )
}

export function Home() {
  const p = useProgress()
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  if (!stages) return <Loading failed={failed} />
  const all = stages.flatMap((s) => s.lessons)
  const done = all.filter((l) => p.lessons[l.id]).length
  const next = nextLesson(stages, p)
  const nextStage = stages.find((s) => s.lessons.some((l) => l.id === next?.id))
  const days = streak(p.days)
  const square = all.findIndex((l) => l.id === next?.id) + 1
  const firsts = stages.map((_, i) => 1 + stages.slice(0, i).reduce((n, s) => n + s.lessons.length, 0))
  return (
    <main className="home">
      <section className="hero">
        <div>
          <h1>{done ? (next ? `Next: ${next.title}` : 'You finished every lesson') : 'Learn to code by watching code move'}</h1>
          <p>{!next ? `All ${all.length} squares are yours. Open any of them to go over it again.`
            : done ? `Lambu is on square ${square} of ${all.length}. Finish this lesson and he moves up one.`
            : `${all.length} short lessons, from your first print to graph algorithms. Lambu the snake moves up one square each time you finish one. You can start knowing nothing.`}</p>
          {next && <a className="button primary big" href={`#/lesson/${next.id}`}>{done || p.last ? 'Keep going' : 'Start my first lesson'}</a>}
          {!done && !p.startAt && <p><a href="#/start">I already know some Python</a></p>}
        </div>
        <Board stages={stages} here={next?.id} />
      </section>
      {p.days.length > 0 && (
        <section className="stats" aria-label="Your progress">
          <Week days={p.days} />
          <p><b>{days}</b> {days === 1 ? 'day' : 'days'} in a row</p>
          <p><b>{points(p)}</b> points</p>
          {p.daily[day()] === undefined && <a href="#/daily">Do today's 5-minute puzzle</a>}
        </section>
      )}
      <h2 className="path-title">All lessons</h2>
      <ol className="path">
        {stages.map((s, i) => {
          const finished = s.lessons.filter((l) => p.lessons[l.id]).length
          return (
            <li key={s.id}>
              <details open={s === nextStage}>
                <summary>
                  <span className="stage-number" aria-hidden>{i + 1}</span>
                  <span className="stage-name"><b>{s.title}</b><span>{s.goal}</span></span>
                  <span className="stage-count">{finished === s.lessons.length ? 'Done' : finished ? `${finished} of ${s.lessons.length} done` : `${s.lessons.length} lessons`}</span>
                </summary>
                <ol className="trail">
                  {s.lessons.map((l) => {
                    const ticked = !!p.lessons[l.id], now = l.id === next?.id, number = firsts[i] + s.lessons.indexOf(l)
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
    </main>
  )
}

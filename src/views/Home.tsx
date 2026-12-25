import { Board } from '../components/Board'
import { Path } from '../components/Path'
import { loadStages, useLoad } from '../content'
import { day, points, streak, useProgress, type Progress } from '../store'
import type { Stage } from '../types'
import { About } from './About'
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
  // Someone new gets the front page. Opening any lesson makes this their path.
  if (!p.last && !p.days.length && !Object.keys(p.lessons).length) return <About />
  const all = stages.flatMap((s) => s.lessons)
  const done = all.filter((l) => p.lessons[l.id]).length
  const next = nextLesson(stages, p)
  const days = streak(p.days)
  const square = all.findIndex((l) => l.id === next?.id) + 1
  return (
    <main className="home">
      <section className="hero">
        <div>
          <h1>{next ? `Next: ${next.title}` : 'You finished every lesson'}</h1>
          <p>{next ? `Lambu is on square ${square} of ${all.length}. Finish this lesson and he moves up one.`
            : `All ${all.length} squares are yours. Open any of them to go over it again.`}</p>
          {next && <a className="button primary big" href={`#/lesson/${next.id}`}>Keep going</a>}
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
      <Path stages={stages} here={next?.id} />
    </main>
  )
}

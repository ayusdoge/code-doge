import { Doge } from '../components/Doge'
import { Trail } from '../components/Trail'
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
  const number = all.findIndex((l) => l.id === next?.id) + 1
  return (
    <main className="home">
      <div className="my-path">
        <div className="my-side">
          <section className="next-up">
            <Doge mood={next ? 'happy' : 'wow'} />
            <h1>{next ? next.title : 'You finished every lesson'}</h1>
            <p>{next ? `Lesson ${number} of ${all.length}. ${next.summary}` : 'Open any lesson on the trail to go over it again.'}</p>
            {next && <a className="button primary big" href={`#/lesson/${next.id}`}>Keep going</a>}
            {!done && !p.startAt && <p><a href="#/start">I already know some Python</a></p>}
          </section>
          <section className="stats" aria-label="Your progress">
            <p><b>{days}</b> {days === 1 ? 'day' : 'days'} in a row</p>
            <p><b>{points(p)}</b> treats</p>
            <Week days={p.days} />
          </section>
          {p.daily[day()] === undefined && <a className="puzzle" href="#/daily"><b>Today's puzzle</b><span>One question, about five minutes</span></a>}
        </div>
        <Trail stages={stages} here={next?.id} />
      </div>
    </main>
  )
}

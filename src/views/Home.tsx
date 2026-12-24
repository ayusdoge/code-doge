import type { CSSProperties } from 'react'
import { Lambu, lambuLength } from '../components/Lambu'
import { loadStages, stageColour, useLoad } from '../content'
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
  return (
    <main className="home">
      <section className="hero">
        <div>
          <h1>{done ? (next ? `Next up: ${next.title}` : 'You finished every lesson') : 'Learn to code by watching code move'}</h1>
          <p>{done ? `Lambu is ${lambuLength(done)} blocks long now. Finish this lesson and he grows again.` : 'This is Lambu. Finish a lesson and he grows one block. Never coded before? Perfect, we start from zero.'}</p>
          {next && <a className="button primary big" href={`#/lesson/${next.id}`}>{done || p.last ? 'Keep going' : 'Start my first lesson'}</a>}
          {!done && !p.startAt && <p><a href="#/start">I already know some Python</a></p>}
        </div>
        <div className="hero-snake"><Lambu blocks={lambuLength(done)} perRow={Math.min(12, Math.max(6, Math.ceil(done / 4)))} /></div>
      </section>
      {p.days.length > 0 && (
        <section className="stats" aria-label="Your progress">
          <Week days={p.days} />
          <p><b>{days}</b> {days === 1 ? 'day' : 'days'} in a row</p>
          <p><b>{points(p)}</b> points</p>
          <p><b>{done}</b> of {all.length} lessons</p>
        </section>
      )}
      {p.days.length > 0 && p.daily[day()] === undefined && (
        <a className="today-card" href="#/daily"><b>Today's 5-minute challenge</b><span>One small puzzle, new every day</span></a>
      )}
      <h2 className="path-title">Your path</h2>
      <ol className="path">
        {stages.map((s, i) => {
          const finished = s.lessons.filter((l) => p.lessons[l.id]).length
          return (
            <li key={s.id} style={{ '--c': stageColour(i) } as CSSProperties}>
              <details open={s === nextStage}>
                <summary>
                  <span className="badge" aria-hidden>{finished === s.lessons.length ? '✓' : i + 1}</span>
                  <span className="stage-name"><b>{s.title}</b><span>{s.goal}</span></span>
                  <span className="stage-count">{finished} of {s.lessons.length}<progress value={finished} max={s.lessons.length} aria-hidden /></span>
                </summary>
                <ol className="trail">
                  {s.lessons.map((l, n) => {
                    const ticked = !!p.lessons[l.id], now = l.id === next?.id
                    return (
                      <li key={l.id} className={now ? 'now' : ticked ? 'ticked' : ''}>
                        <a href={`#/lesson/${l.id}`}>
                          <span className="stone" aria-hidden>{ticked ? '✓' : n + 1}</span>
                          <span className="stone-name"><b>{l.title}</b><small>{ticked ? 'Done' : now ? 'You are here' : `${l.minutes} min`}</small></span>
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

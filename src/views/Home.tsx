import { AddHomeCard } from '../components/AddHome'
import { Doge } from '../components/Doge'
import { Chest, Flake } from '../components/Coins'
import { OnlineNow } from '../components/OnlineNow'
import { Quests } from '../components/Quests'
import { Trail } from '../components/Trail'
import { Week } from '../components/Week'
import { addDays, freezes, points, unopened } from '../coins'
import { loadStages, useLoad } from '../content'
import { openPart } from '../parts'
import { day, streak, useProgress, type Progress } from '../store'
import type { Stage } from '../types'
import { About } from './About'
import { Loading } from './Loading'

function nextLesson(stages: Stage[], p: Progress) {
  const all = stages.flatMap((s) => s.lessons)
  const from = Math.max(0, all.findIndex((l) => l.id === p.startAt))
  return all.find((l) => l.id === p.last && !p.lessons[l.id]) ?? all.slice(from).find((l) => !p.lessons[l.id]) ?? all.find((l) => !p.lessons[l.id])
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
  const days = streak(p)
  const keys = unopened(p, stages, day())
  const yesterday = addDays(day(), -1), saved = p.frozen[yesterday] && !p.days.includes(yesterday)
  const parts = next?.parts, part = next && parts ? openPart(p, next.id, parts.length) : 1
  const number = all.findIndex((l) => l.id === next?.id) + 1
  return (
    <main className="home">
      <div className="my-path">
        <div className="my-side">
          <section className="next-up">
            <Doge mood={next ? 'happy' : 'wow'} />
            <h1>{next ? next.title : 'You finished every lesson'}</h1>
            <p>{next ? `Lesson ${number} of ${all.length}. ${next.summary}` : 'Open any lesson on the trail to go over it again.'}</p>
            {parts && <p className="next-part">Part {part} of {parts.length}, about {parts[part - 1].minutes} {parts[part - 1].minutes === 1 ? 'minute' : 'minutes'}</p>}
            {next && <a className="button primary big" href={`#/lesson/${next.id}`}>Keep going</a>}
            {!done && !p.startAt && <p><a href="#/start">I already know some Python</a></p>}
            <OnlineNow />
          </section>
          <section className="stats" aria-label="Your progress">
            <p><b>{days}</b> {days === 1 ? 'day' : 'days'} in a row</p>
            <p><b>{points(p)}</b> XP</p>
            <Week days={p.days} frozen={p.frozen} />
            {saved && <p className="saved-streak"><Flake /> A streak freeze kept your streak yesterday.</p>}
            {!saved && days >= 3 && !freezes(p) && <p className="saved-streak"><Flake /> <a href="#/shop">Get a streak freeze</a>, so one missed day does not end it.</p>}
          </section>
          <Chest keys={keys} title={keys.length === 1 ? 'Open your chest' : `Open ${keys.length} chests`} />
          <Quests stages={stages} />
        </div>
        <div>
          <Trail stages={stages} here={next?.id} />
          {done > 0 && <AddHomeCard />}
        </div>
      </div>
    </main>
  )
}

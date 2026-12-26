import type { ReactNode } from 'react'
import { accountsOn } from '../account'
import { loadStages, useLoad } from '../content'
import { useFriends } from '../friends'
import { day } from '../store'
import { Doge } from './Doge'
import type { Wear } from './dogeDrawing'
import { Week } from './Week'
import './Me.css'

/** The pages about the learner sit side by side under Profile. */
export function MeNav({ at }: { at: string }) {
  const { asking } = useFriends()
  const link = (to: string, label: ReactNode) => <a href={`#/${to}`} aria-current={at === to ? 'page' : undefined}>{label}</a>
  return (
    <nav className="me-nav" aria-label="Your pages">
      {link('profile', 'Profile')}
      {link('friends', <>Friends{asking.length > 0 && <span className="asks">{asking.length}<span className="sr"> waiting for your answer</span></span>}</>)}
      {link('shop', 'Shop')}
      {accountsOn && link('account', 'Account')}
    </nav>
  )
}

type Facts = { wear: Wear; streak: number; xp: number; weekXp: number; lessons: number; last: string; since: string; days: string[]; frozen?: Record<string, boolean> }
const longDate = (date: string) => new Date(`${date}T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

/** The top of a profile, the same for you and for a friend. */
export function Who({ facts: f, name, children }: { facts: Facts; name: ReactNode; children?: ReactNode }) {
  const { data: stages } = useLoad(loadStages, 'stages')
  const all = stages?.flatMap((s) => s.lessons) ?? []
  const last = all.find((l) => l.id === f.last)
  return (
    <>
      <section className="who">
        <Doge wear={f.wear} tall mood={f.days.includes(day()) ? 'wow' : 'happy'} />
        <div>
          {name}
          <p>{f.since ? `Learning since ${longDate(f.since)}.` : 'Just getting started.'}{last && <> Last finished: {last.title}.</>}</p>
          {children}
        </div>
      </section>
      <section className="who-numbers" aria-label="Progress">
        <p><b>{f.streak}</b> {f.streak === 1 ? 'day' : 'days'} in a row</p>
        <p><b>{f.xp}</b> XP</p>
        <p><b>{f.weekXp}</b> XP this week</p>
        <p><b>{f.lessons}</b> {all.length ? `of ${all.length} lessons` : 'lessons'}</p>
      </section>
      <Week days={f.days} frozen={f.frozen} label="The last seven days" />
    </>
  )
}

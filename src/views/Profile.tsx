import { useState, type FormEvent } from 'react'
import { accountsOn, shownName, useAccount, useSignedIn } from '../account'
import { cardOf, coins, freezes, MAX_FREEZES, NAME_MAX, unopened } from '../coins'
import { Chest, Coin, Flake } from '../components/Coins'
import { KeepOffline } from '../components/KeepOffline'
import { openFeedback } from '../components/Feedback'
import { feedbackOn } from '../feedback'
import { MeNav, Who } from '../components/Me'
import { setLook, useLook, type Look } from '../look'
import { Remind } from '../components/Remind'
import { StreakCard } from '../components/StreakCard'
import { Tags } from '../components/Tags'
import { loadStages, useLoad } from '../content'
import { day, setName, streak, update, useProgress, type Progress } from '../store'
import type { Stage } from '../types'
import { Loading } from './Loading'

/** The next target of each kind. Reaching one brings the next. */
function goals(p: Progress, stages: Stage[]) {
  const lessons = stages.flatMap((s) => s.lessons).filter((l) => p.lessons[l.id]).length, every = stages.flatMap((s) => s.lessons).length
  const list: [string, number, number[]][] = [
    ['Days in a row', streak(p), [3, 7, 14, 30, 50, 100, 200, 365]],
    ['Lessons finished', lessons, [1, 5, 10, 25, 50, every]],
    ['Stages completed', stages.filter((s) => s.lessons.every((l) => p.lessons[l.id])).length, [1, 3, 7, stages.length]],
    ['Problems solved', Object.keys(p.solved).length, [5, 25, 50, 100, 250, 500]],
    ['Daily puzzles tried', Object.keys(p.daily).length, [3, 10, 30, 60, 100, 365]],
  ]
  return list.map(([name, now, steps]) => ({ name, now, target: steps.find((n) => n > now) ?? steps.at(-1)! }))
}

function Name() {
  const p = useProgress()
  const { name: google } = useAccount()
  const signedIn = useSignedIn()
  const shown = shownName(p.name, google)
  const [typed, setTyped] = useState<string | null>(null)
  const save = (e: FormEvent) => { e.preventDefault(); setName(typed ?? ''); setTyped(null) }
  if (typed === null) return <><h1>{shown}</h1><button onClick={() => setTyped(p.name || (shown === 'Learner' ? '' : shown))}>Change name</button></>
  return (
    <form onSubmit={save}>
      <label>Your name<input autoFocus maxLength={NAME_MAX} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="nickname" /></label>
      <button className="primary">Save name</button><button type="button" onClick={() => setTyped(null)}>Cancel</button>
      {signedIn && <p>Your friends will see this name.</p>}
    </form>
  )
}

export function Profile() {
  const p = useProgress()
  const { look } = useLook(p.theme)
  const signedIn = useSignedIn()
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  if (!stages) return <Loading failed={failed} />
  const keys = unopened(p, stages, day()), held = freezes(p)
  const whole = stages.filter((s) => s.lessons.every((l) => p.lessons[l.id]))
  return (
    <main className="page">
      <MeNav at="profile" />
      <Who name={<Name />} facts={{ ...cardOf(p, '', day()), frozen: p.frozen }} />
      {accountsOn && !signedIn && <p className="card due">Your profile is only in this browser. <a href="#/account">Sign in with Google</a> to keep it and to add friends.</p>}
      <section>
        <h2>Doge coins</h2>
        <div className="purse">
          <p><Coin /><b>{coins(p)}</b> {coins(p) === 1 ? 'coin' : 'coins'}</p>
          <p><Flake /><b>{held}</b> of {MAX_FREEZES} streak freezes</p>
          <a className="button" href="#/shop">Open the shop</a>
        </div>
        {keys.length === 0 && <p className="quiet">Finish a lesson, a quest or the daily puzzle to earn a chest.</p>}
        <Chest keys={keys} title={keys.length === 1 ? 'Open your chest' : `Open ${keys.length} chests`} />
      </section>
      <Tags stages={stages} />
      <StreakCard />
      {whole.length > 0 && (
        <section>
          <h2>Certificates</h2>
          <ul className="papers">{whole.map((s) => <li key={s.id}><a href={`#/certificate/${s.id}`}>{s.title}</a></li>)}</ul>
        </section>
      )}
      <section>
        <h2>Next goals</h2>
        <ul className="goals">
          {goals(p, stages).map((g) => <li key={g.name}><b>{g.name}</b><progress max={g.target} value={Math.min(g.now, g.target)} aria-label={g.name} /><span>{g.now} of {g.target}</span></li>)}
        </ul>
      </section>
      <section>
        <h2>Settings</h2>
        <div className="settings">
          <label>Lessons in<select value={p.lang} onChange={(e) => update({ lang: e.target.value as Progress['lang'] })}><option value="en">English</option><option value="hi">Hinglish</option></select></label>
          <label>Sounds<select value={p.sound ? 'on' : 'off'} onChange={(e) => update({ sound: e.target.value === 'on' })}><option value="on">On</option><option value="off">Off</option></select></label>
          <label>Colours<select value={look} onChange={(e) => setLook(e.target.value as Look)}><option value="auto">Same as my device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
        </div>
      </section>
      <Remind />
      <KeepOffline />
      {feedbackOn && <section>
        <h2>Help make Code Doge better</h2>
        <p>Tell us what confused you, what broke, or what you want next.</p>
        <button onClick={openFeedback}>Give feedback</button>
      </section>}
    </main>
  )
}

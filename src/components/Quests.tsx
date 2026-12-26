import { onPhone } from '../bring'
import { ALL_COINS, QUEST_COINS, questsOn } from '../quests'
import { day, useProgress } from '../store'
import type { Stage } from '../types'
import { Coin } from './Coins'
import { PAW } from './dogeDrawing'
import './Quests.css'

/** Today's three quests and the daily puzzle. On a phone they start folded, so the path is not pushed off the screen. A finished one gets a paw print, and its coins wait in the chest next to it. */
export function Quests({ stages }: { stages: Stage[] }) {
  const p = useProgress()
  const quests = questsOn(p, day(), stages), done = quests.filter((q) => q.now >= q.target).length
  return (
    <details className="quests" open={!onPhone()}>
      <summary><h2>Today's quests</h2> <span>{done} of {quests.length} done</span></summary>
      <ul>
        {quests.map((q) => {
          const ready = q.now >= q.target
          return (
            <li key={q.id} className={ready ? 'ready' : ''}>
              <svg viewBox="-20 -20 40 40" aria-hidden><circle r="18" />{ready && <path d={PAW} transform="scale(0.75)" />}</svg>
              <div>
                {ready ? <b>{q.title}<span className="sr">, done</span></b> : <a href={q.to}>{q.title}</a>}
                {q.target > 1 && !ready && <><progress max={q.target} value={q.now} aria-label={q.title} /><small>{q.now} of {q.target}</small></>}
              </div>
              <span className="price"><Coin />{QUEST_COINS}</span>
            </li>
          )
        })}
      </ul>
      <p>{done === quests.length ? 'All three done. Three new ones come tomorrow.' : `Finish all three for ${ALL_COINS} more coins.`}</p>
      {p.daily[day()] === undefined && !quests.some((q) => q.id === 'daily') && <a className="puzzle" href="#/daily"><b>Today's puzzle</b><span>One question, about five minutes</span></a>}
    </details>
  )
}

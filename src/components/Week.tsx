import { day } from '../store'
import { Flake } from './Coins'

/** The last seven days. A day saved by a streak freeze shows a snowflake. */
export function Week({ days, frozen = {}, label = 'Days you learned this week' }: { days: string[]; frozen?: Record<string, boolean>; label?: string }) {
  return (
    <ul className="week" aria-label={label}>
      {[-6, -5, -4, -3, -2, -1, 0].map((n) => {
        const date = new Date(`${day(n)}T00:00`), done = days.includes(day(n)), ice = !done && frozen[day(n)]
        return (
          <li key={n} className={`${done ? 'done' : ice ? 'ice' : ''}${n === 0 ? ' today' : ''}`}>
            <span aria-hidden>{done ? '✓' : ice ? <Flake /> : ''}</span><small>{n === 0 ? 'Today' : date.toLocaleDateString('en', { weekday: 'short' })}</small>
            <span className="sr">{done ? 'learned' : ice ? 'saved by a streak freeze' : 'no lesson'}</span>
          </li>
        )
      })}
    </ul>
  )
}

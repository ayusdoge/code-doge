import { badges, has, type Badge } from '../badges'
import { useProgress } from '../store'
import type { Stage } from '../types'
import './Tags.css'

const SHAPES = {
  round: 'M0-24a24 24 0 1 1 0 48 24 24 0 0 1 0-48z',
  bone: 'M-16-9H16a8.5 8.5 0 1 1 11 9 8.5 8.5 0 1 1-11 9H-16a8.5 8.5 0 1 1-11-9 8.5 8.5 0 1 1 11-9z',
  star: 'M0-27 8-13 24-14 16 0 24 14 8 13 0 27-8 13-24 14-16 0-24-14-8-13z',
}
export const Tag = ({ badge: b }: { badge: Badge }) => (
  <svg className={has(b) ? `tag ${b.shape} won` : `tag ${b.shape}`} viewBox="-38 -44 76 76" aria-hidden>
    <circle className="tag-ring" cy={b.shape === 'bone' ? -18 : -33} r="7" />
    <path className="tag-body" d={SHAPES[b.shape]} strokeLinejoin="round" />
    <text y="6.5" style={{ fontSize: b.tag.length > 2 ? 14 : 19 }}>{b.tag}</text>
  </svg>
)

/** Collar tags, the won ones first. */
export function Tags({ stages }: { stages: Stage[] }) {
  const list = badges(useProgress(), stages), won = list.filter(has)
  return (
    <section>
      <h2>Collar tags</h2>
      <p className="quiet">{won.length} of {list.length} on Doge's collar.</p>
      <ul className="tags">
        {[...won, ...list.filter((b) => !has(b))].map((b) => (
          <li key={b.id}><Tag badge={b} /><b>{b.name}</b><small>{b.how}{!has(b) && b.target > 1 && <> ({b.now} so far)</>}<span className="sr">{has(b) ? '. Yours.' : '. Not yet.'}</span></small></li>
        ))}
      </ul>
    </section>
  )
}

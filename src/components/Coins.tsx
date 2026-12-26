import { useEffect, useState } from 'react'
import { coins } from '../coins'
import { play } from '../sound'
import { openChests, useProgress } from '../store'
import { PAW } from './dogeDrawing'
import './Coins.css'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** The front of a Doge coin, to place inside another drawing. */
const Face = () => <><circle r="19" className="coin-rim" /><circle r="15.5" className="coin-gold" /><path d={PAW} transform="scale(0.72)" className="coin-paw" /></>
export const Coin = () => <svg className="coin" viewBox="-20 -20 40 40" aria-hidden><Face /></svg>
export const Flake = () => (
  <svg className="flake" viewBox="-20 -20 40 40" aria-hidden>{[0, 60, 120].map((turn) => <path key={turn} transform={`rotate(${turn})`} d="M0-16V16M-5-13l5 5 5-5M-5 13l5-5 5 5" />)}</svg>
)

/** Where each coin lands when it jumps out. */
const JUMPS = [[-58, -34], [-34, -62], [-8, -74], [20, -66], [44, -46], [64, -22]]

/** A chest to tap. It stays on the screen after opening, to show what was inside. */
export function Chest({ keys, title, many }: { keys: string[]; title: string; many?: string }) {
  const p = useProgress()
  const [found, setFound] = useState(0)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (shown >= found) return
    const t = setTimeout(() => setShown(calm.matches ? found : Math.min(found, shown + Math.ceil(found / 30))), shown ? 30 : 250)
    return () => clearTimeout(t)
  }, [shown, found])
  if (!keys.length && !found) return null
  const open = found > 0 && !keys.length
  return (
    <div className={open ? 'chest open' : 'chest'}>
      <button className="chest-tap" disabled={open} onClick={() => { setShown(0); setFound(openChests(keys)); play('coins') }}>
        <svg viewBox="0 -44 160 170" width="150" height="160" aria-hidden>
          <ellipse cx="80" cy="119" rx="66" ry="7" className="chest-ground" />
          <path d="M22 62h116v12H22z" className="chest-inside" />
          <g className="chest-heap">{[42, 66, 92, 118].map((x, i) => <g key={x} transform={`translate(${x} ${i % 2 ? 56 : 62})`}><Face /></g>)}</g>
          {JUMPS.map(([x, y], i) => <g key={i} transform="translate(80 56)"><g className="chest-coin" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${i * 0.05}s` } as React.CSSProperties}><g transform="scale(0.6)"><Face /></g></g></g>)}
          <path d="M18 66h124v42q0 10-10 10H28q-10 0-10-10z" className="chest-wood" />
          <path d="M18 66h124v9H18zM34 66h11v52H34zM115 66h11v52h-11z" className="chest-band" />
          <g className="chest-lid">
            <path d="M18 64V52q0-34 34-34h56q34 0 34 34v12z" className="chest-top" />
            <path d="M34 22q5-3 11-4v46H34zM115 18q6 1 11 4v42h-11zM18 56h124v8H18z" className="chest-band" />
            <g transform="translate(80 65) scale(0.85)"><Face /></g>
          </g>
        </svg>
        {!open && <b>{title}</b>}
      </button>
      <p className="chest-found" role="status">{open && <><b>+{shown}</b> Doge coins<span>You have {coins(p)} now. <a href="#/shop">Open the shop</a></span></>}</p>
      {!open && many && <p className="chest-many">{many}</p>}
    </div>
  )
}

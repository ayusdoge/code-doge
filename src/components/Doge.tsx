import { memo } from 'react'
import { useProgress } from '../store'
import { dogeOf, headOf, PAW, type Mood, type Wear } from './dogeDrawing'
import './Doge.css'

/** Doge wears what the learner bought, on every page. A friend's Doge brings his own `wear`. `tall` leaves room for a hat. */
export const Doge = memo(({ mood = 'happy', wear, tall }: { mood?: Mood; wear?: Wear; tall?: boolean }) => {
  const mine = useProgress().wear
  return <svg className={`doge ${mood}`} viewBox={tall ? '0 -50 206 272' : '0 -14 206 236'} width="96" height={tall ? 127 : 110} role="img" aria-label="Doge" dangerouslySetInnerHTML={{ __html: dogeOf(mood, wear ?? mine) }} />
})
/** For use inside another drawing or button, which has its own label. */
export const DogeHead = memo(({ mood = 'happy', wear, tall }: { mood?: Mood; wear?: Wear; tall?: boolean }) => {
  const mine = useProgress().wear
  return <svg className="doge-face" viewBox={tall ? '0 -50 200 216' : '14 -14 172 160'} aria-hidden dangerouslySetInnerHTML={{ __html: headOf(mood, wear ?? mine) }} />
})
export const Paw = () => <svg className="paw" viewBox="-20 -20 40 40" aria-hidden><path d={PAW} /></svg>

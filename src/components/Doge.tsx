import { memo } from 'react'
import { dogeOf, headOf, PAW, type Mood } from './dogeDrawing'
import './Doge.css'

export const Doge = memo(({ mood = 'happy' }: { mood?: Mood }) => (
  <svg className={`doge ${mood}`} viewBox="0 -14 206 236" width="96" height="110" role="img" aria-label="Doge" dangerouslySetInnerHTML={{ __html: dogeOf(mood) }} />
))
/** For use inside another drawing or button, which has its own label. */
export const DogeHead = memo(({ mood = 'happy' }: { mood?: Mood }) => (
  <svg className="doge-face" viewBox="14 -14 172 160" aria-hidden dangerouslySetInnerHTML={{ __html: headOf(mood) }} />
))
export const Paw = () => <svg className="paw" viewBox="-20 -20 40 40" aria-hidden><path d={PAW} /></svg>

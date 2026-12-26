import { memo, useEffect, useRef, type RefObject } from 'react'
import { onVoice } from '../sound'
import { useProgress } from '../store'
import type { Act } from '../words'
import { dogeOf, headOf, PAW, type Mood, type Wear } from './dogeDrawing'
import './Doge.css'

/** While Doge's voice plays, his mouth opens as wide as he is loud. */
export function useVoice(doge: RefObject<SVGElement | null>, talks: boolean) {
  useEffect(() => talks ? onVoice((loud) => {
    doge.current?.classList.toggle('talking', loud !== null)
    if (loud !== null) doge.current?.style.setProperty('--loud', loud.toFixed(2))
  }) : undefined, [doge, talks])
}

/** Doge wears what the learner bought, on every page. A friend's Doge brings his own `wear`. `tall` leaves room for a hat.
    `act` is a movement he makes once. `talks` is for the Doge who is saying the line that is playing. */
export const Doge = memo(({ mood = 'happy', wear, tall, act, talks = false }: { mood?: Mood; wear?: Wear; tall?: boolean; act?: Act; talks?: boolean }) => {
  const mine = useProgress().wear, svg = useRef<SVGSVGElement>(null)
  useVoice(svg, talks)
  return <svg ref={svg} className={`doge ${mood}`} viewBox={tall ? '0 -50 206 272' : '0 -14 206 236'} width="96" height={tall ? 127 : 110} role="img" aria-label="Doge">
    <g className={act ? `doge-acts act-${act}` : 'doge-acts'} dangerouslySetInnerHTML={{ __html: dogeOf(mood, wear ?? mine) }} />
  </svg>
})
/** For use inside another drawing or button, which has its own label. */
export const DogeHead = memo(({ mood = 'happy', wear, tall }: { mood?: Mood; wear?: Wear; tall?: boolean }) => {
  const mine = useProgress().wear
  return <svg className="doge-face" viewBox={tall ? '0 -50 200 216' : '14 -14 172 160'} aria-hidden dangerouslySetInnerHTML={{ __html: headOf(mood, wear ?? mine) }} />
})
export const Paw = () => <svg className="paw" viewBox="-20 -20 40 40" aria-hidden><path d={PAW} /></svg>

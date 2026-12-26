import { useEffect, useState } from 'react'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** Counts from 0 to `to` in step with the screen, fast at first and slowing down at the end. */
export function useCountUp(to: number, wait: number, long = 900) {
  const [shown, setShown] = useState(calm.matches ? to : 0)
  useEffect(() => {
    if (calm.matches || !to) return setShown(to)
    let frame = 0, from = 0
    const tick = (now: number) => {
      from ||= now + wait
      const part = Math.min(1, Math.max(0, (now - from) / long))
      setShown(Math.round(to * (1 - (1 - part) ** 3)))
      if (part < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return shown
}

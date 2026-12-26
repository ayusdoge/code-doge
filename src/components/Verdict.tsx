import { useEffect, useRef, type ReactNode } from 'react'
import { actOf } from '../words'
import { Doge } from './Doge'
import './Verdict.css'

/** The bar that slides up from the bottom to say how an answer went. */
export function Verdict({ good, title, children, onNext, next = 'Continue' }: { good: boolean; title: string; children?: ReactNode; onNext?: () => void; next?: string }) {
  const button = useRef<HTMLButtonElement>(null)
  // The bar is always in view, so the page can stay where the answer is.
  useEffect(() => button.current?.focus({ preventScroll: true }), [])
  return (
    <div className={`verdict-bar ${good ? 'good-bar' : 'not-yet'}`}>
      <Doge mood={good ? 'wow' : 'oops'} act={actOf(title) ?? (good ? 'leap' : 'shake')} talks />
      <div role="status"><b>{title}</b>{children && <div>{children}</div>}</div>
      {onNext && <button ref={button} className="primary big" onClick={onNext}>{next}</button>}
    </div>
  )
}

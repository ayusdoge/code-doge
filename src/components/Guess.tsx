import { useEffect, useRef } from 'react'
import type { Question } from '../predict'
import { Inline } from './Markdown'
import './Guess.css'

export function Guess({ question, onPick }: { question: Question; onPick: (i?: number) => void }) {
  const ask = useRef<HTMLParagraphElement>(null)
  useEffect(() => ask.current?.focus(), [])
  return (
    <div className="guess" role="group" aria-labelledby="guess-ask">
      <p id="guess-ask" className="guess-ask" ref={ask} tabIndex={-1}><Inline text={question.ask} /></p>
      <div className="guess-options">
        {question.options.map((o, i) => <button key={o} className="option" onClick={() => onPick(i)}><code>{o}</code></button>)}
      </div>
      <button className="plain" onClick={() => onPick()}>Just show me</button>
    </div>
  )
}

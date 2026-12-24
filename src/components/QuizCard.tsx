import { useState } from 'react'
import { answerQuiz } from '../store'
import type { Quiz } from '../types'
import { Inline, Markdown } from './Markdown'

export function QuizCard({ quiz, storeKey, onAnswered }: { quiz: Quiz; storeKey: string; onAnswered?: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const pick = (i: number) => {
    setPicked(i)
    answerQuiz(storeKey, i === quiz.answer)
    onAnswered?.()
  }
  return (
    <fieldset className="card quiz">
      <legend><Markdown text={quiz.q} /></legend>
      {quiz.code && <pre className="output">{quiz.code.trimEnd()}</pre>}
      {quiz.options.map((o, i) => (
        <button key={i} disabled={picked !== null} onClick={() => pick(i)}
          className={picked === null ? 'option' : i === quiz.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
          <Inline text={o} />
          {picked !== null && i === quiz.answer && <span className="note">Correct answer</span>}
          {picked === i && i !== quiz.answer && <span className="note">You chose this</span>}
        </button>
      ))}
      {picked !== null && <p role="status" className="why"><b>{picked === quiz.answer ? 'Yes, that is it.' : 'Not this time.'}</b> <Inline text={quiz.why} /></p>}
    </fieldset>
  )
}

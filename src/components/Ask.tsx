import { useState } from 'react'
import { answer, play } from '../sound'
import { bonk, praise } from '../words'
import { answerQuiz } from '../store'
import type { Quiz } from '../types'
import { Inline, Markdown } from './Markdown'
import { Verdict } from './Verdict'
import './Ask.css'

/** One question. Pick a tile, check it, and hear about it at once. `again` questions do not change the revision plan. */
export function Ask({ quiz, storeKey, again, onNext, onCheck, next }: { quiz: Quiz; storeKey: string; again?: boolean; onNext: (right: boolean) => void; onCheck?: () => void; next?: string }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const right = picked === quiz.answer
  const check = () => {
    setChecked(true)
    onCheck?.()
    answer(right, storeKey)
    if (!again) answerQuiz(storeKey, right)
  }
  return (
    <>
      <fieldset className="card quiz ask">
        <legend><Markdown text={quiz.q} /></legend>
        {quiz.code && <pre className="output">{quiz.code.trimEnd()}</pre>}
        {quiz.options.map((o, i) => (
          <button key={i} disabled={checked} aria-pressed={picked === i} onClick={() => { setPicked(i); play('tap') }}
            className={!checked ? 'option' : i === quiz.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
            <Inline text={o} />
            {checked && i === quiz.answer && <span className="note">Correct answer</span>}
            {checked && picked === i && !right && <span className="note">You chose this</span>}
          </button>
        ))}
        {!checked && <button className="primary big" disabled={picked === null} onClick={check}>Check</button>}
      </fieldset>
      {checked && <Verdict good={right} title={right ? praise(storeKey) : bonk(storeKey)} onNext={() => onNext(right)} next={next}><b className="verdict-plain">{right ? 'Right.' : 'Not this one.'}</b> {!right && <>The answer is <Inline text={String(quiz.options[quiz.answer]).replace(/\.$/, '')} />. </>}<Inline text={quiz.why} /></Verdict>}
    </>
  )
}

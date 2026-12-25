import { useEffect, useRef, useState } from 'react'
import type { Quiz } from '../types'
import { Ask } from './Ask'
import { Doge } from './Doge'

/** The lesson quiz, one question at a time. A missed question comes back once at the end. */
export function QuizRun({ id, quiz, onMove, onDone }: { id: string; quiz: Quiz[]; onMove: (part: number) => void; onDone: () => void }) {
  const [turn, setTurn] = useState(0)
  const [missed, setMissed] = useState<number[]>([])
  const top = useRef<HTMLHeadingElement>(null)
  const order = [...quiz.keys(), ...missed], over = turn === order.length, n = order[turn], again = turn >= quiz.length
  useEffect(() => {
    onMove(turn / order.length)
    if (turn) top.current?.focus()
    if (over) onDone()
  }, [turn])
  if (over) return (
    <section className="card quiz-over">
      <Doge mood="wow" />
      <h2 ref={top} tabIndex={-1}>{missed.length ? `${quiz.length - missed.length} of ${quiz.length} right first time` : `All ${quiz.length} right first time`}</h2>
      <p>{missed.length ? 'The ones you missed will come back tomorrow in Revise, so you do not have to remember them now.' : 'Now use what you know and write some code.'}</p>
    </section>
  )
  return (
    <>
      <h2 className="quiz-turn" ref={top} tabIndex={-1}>{again ? 'Once more' : `Question ${turn + 1} of ${quiz.length}`}</h2>
      <Ask key={turn} quiz={quiz[n]} storeKey={`${id}#${n}`} again={again} onNext={(right) => { if (!right && !again) setMissed([...missed, n]); setTurn(turn + 1) }} />
    </>
  )
}

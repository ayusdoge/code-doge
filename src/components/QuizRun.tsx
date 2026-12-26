import { useEffect, useRef, useState } from 'react'
import type { Quiz } from '../types'
import { Ask } from './Ask'
import { Doge } from './Doge'

/** The questions `pick` names from the lesson quiz, one at a time. A missed question comes back once at the end. */
export function QuizRun({ id, quiz, pick, onMove, onDone }: { id: string; quiz: Quiz[]; pick: number[]; onMove: (part: number) => void; onDone: () => void }) {
  const [turn, setTurn] = useState(0)
  const [missed, setMissed] = useState<number[]>([])
  const top = useRef<HTMLHeadingElement>(null)
  const order = [...pick, ...missed], over = turn === order.length, n = order[turn], again = turn >= pick.length
  useEffect(() => {
    onMove(turn / order.length)
    if (turn) top.current?.focus()
    if (over) onDone()
  }, [turn])
  if (over) return (
    <section className="card quiz-over">
      <Doge mood="wow" />
      <h2 ref={top} tabIndex={-1}>{missed.length ? `${pick.length - missed.length} of ${pick.length} right first time` : pick.length > 1 ? `${pick.length > 2 ? `All ${pick.length}` : 'Both'} right first time` : 'Right first time'}</h2>
      <p>{missed.length ? 'What you missed will come back tomorrow in Revise, so you do not have to remember it now.' : 'That idea is yours now.'}</p>
    </section>
  )
  return (
    <>
      <h2 className="quiz-turn" ref={top} tabIndex={-1}>{again ? 'Once more' : pick.length > 1 ? `Question ${turn + 1} of ${pick.length}` : 'Quick question'}</h2>
      <Ask key={turn} quiz={quiz[n]} storeKey={`${id}#${n}`} again={again} onNext={(right) => { if (!right && !again) setMissed([...missed, n]); setTurn(turn + 1) }} />
    </>
  )
}

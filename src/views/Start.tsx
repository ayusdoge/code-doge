import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Lambu } from '../components/Lambu'
import { Inline, Markdown } from '../components/Markdown'
import { loadPlacement, loadStages, stageColour, useLoad } from '../content'
import { nextStep, pickLesson } from '../placement'
import { update, useProgress } from '../store'
import type { PlacementQuestion, Stage } from '../types'
import { Loading } from './Loading'
import './Start.css'

const DONT_KNOW = -1

function Question({ quiz, number, onNext }: { quiz: PlacementQuestion; number: number; onNext: (right: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const top = useRef<HTMLHeadingElement>(null)
  useEffect(() => { top.current!.focus(); scrollTo(0, 0) }, [])
  const right = picked === quiz.answer
  return (
    <>
      <h1 ref={top} tabIndex={-1} className="start-title">Question {number}</h1>
      <p className="quiet">Usually 8 to 12 questions, never more than 15. They can jump from easy to hard, so not knowing some is normal.</p>
      <fieldset className="card quiz start-quiz">
        <legend><Markdown text={quiz.q} /></legend>
        {quiz.code && <pre className="output" tabIndex={0}>{quiz.code.trimEnd()}</pre>}
        {quiz.options.map((o, i) => (
          <button key={i} disabled={picked !== null} onClick={() => setPicked(i)}
            className={picked === null ? 'option' : i === quiz.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
            <Inline text={o} />
            {picked !== null && i === quiz.answer && <span className="note">Correct answer</span>}
            {picked === i && !right && <span className="note">You chose this</span>}
          </button>
        ))}
        <button className="option start-unsure" disabled={picked !== null} onClick={() => setPicked(DONT_KNOW)}>
          I don't know yet
          {picked === DONT_KNOW && <span className="note">You chose this</span>}
        </button>
        <div role="status">
          {picked !== null && <p className="why"><b>{right ? 'Yes, that is it.' : picked === DONT_KNOW ? 'That is fine, and good to know.' : 'Not this time.'}</b> <Inline text={quiz.why} /></p>}
        </div>
        {picked !== null && <button autoFocus className="primary" onClick={() => onNext(right)}>Continue</button>}
      </fieldset>
    </>
  )
}

function Result({ stages, known, total, onRetry }: { stages: Stage[]; known: number; total: number; onRetry: () => void }) {
  const { lessons } = useProgress()
  const top = useRef<HTMLHeadingElement>(null)
  useEffect(() => { top.current!.focus(); scrollTo(0, 0) }, [])
  const best = pickLesson(stages, known, lessons), first = pickLesson(stages, 0, lessons)
  if (!best || !first) return <><h1 ref={top} tabIndex={-1} className="start-title">You finished every lesson</h1><p>There is nothing left to skip. <a href="#/practice">Try some practice problems</a>.</p></>
  const why = lessons[stages[known].lessons[0].id] ? 'You have already finished some lessons, so this is the next new one for you.'
    : known === 0 ? 'The first ideas are still new to you, and this lesson explains them from zero.'
    : known === total ? `You know the ideas up to and including ${stages[known - 1].title}, which is as far as this quiz goes.`
    : `You know the ideas up to and including ${stages[known - 1].title}, and the next stage is where new things begin.`
  const save = (id: string) => update({ startAt: id, last: id })
  return (
    <>
      <h1 ref={top} tabIndex={-1} className="start-title">{best.lesson === stages[0].lessons[0] ? 'Start from the beginning' : 'Here is a good place to start'}</h1>
      <section className="card start-result" style={{ '--c': stageColour(stages.indexOf(best.stage)) } as CSSProperties}>
        <div className="start-snake"><Lambu mood={known ? 'wow' : 'happy'} /></div>
        <p>Stage {stages.indexOf(best.stage) + 1}: {best.stage.title}</p>
        <h2>{best.lesson.title}</h2>
        <p>{why}</p>
        <a className="button primary big" href={`#/lesson/${best.lesson.id}`} onClick={() => save(best.lesson.id)}>Start with this lesson</a>
      </section>
      <div className="controls">
        {first.lesson.id !== best.lesson.id && <a className="button" href={`#/lesson/${first.lesson.id}`} onClick={() => save(first.lesson.id)}>Start from the very beginning</a>}
        <button onClick={onRetry}>Try the quiz again</button>
      </div>
      <p className="quiet">Every lesson stays open on <a href="#/">your path</a>, so you can go back or jump ahead at any time.</p>
    </>
  )
}

export function Start() {
  const stages = useLoad(loadStages, 'stages'), questions = useLoad(loadPlacement, 'placement')
  const [answers, setAnswers] = useState<boolean[] | null>(null)
  if (!stages.data || !questions.data) return <Loading failed={stages.failed || questions.failed} />
  const total = new Set(questions.data.map((q) => q.stage)).size
  const step = answers && nextStep(total, answers)
  return (
    <main className="page">
      {!step ? (
        <>
          <h1>Where do I start?</h1>
          <section className="card start-intro">
            <p className="tip">Already know some Python? Answer a few short questions and Lambu will suggest a lesson, so you can skip what you know.</p>
            <ul>
              <li>It takes about 5 minutes, and there is no timer.</li>
              <li>Press "I don't know yet" whenever you like. It is more useful than a guess.</li>
              <li>Nothing is saved until you choose a lesson at the end.</li>
            </ul>
            <button className="primary big" onClick={() => setAnswers([])}>Start the quiz</button>
          </section>
          <p>Never coded before? You can skip this and <a href="#/">go to your path</a>.</p>
        </>
      ) : step.done ? <Result stages={stages.data} known={step.known} total={total} onRetry={() => setAnswers([])} />
        : <Question key={answers.length} number={answers.length + 1} quiz={questions.data.filter((q) => q.stage === stages.data![step.stage].id)[step.n]} onNext={(right) => setAnswers([...answers, right])} />}
    </main>
  )
}

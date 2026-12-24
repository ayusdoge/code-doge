import { useEffect, useEffectEvent, useRef, useState, type Ref } from 'react'
import { Confetti, Lambu } from '../components/Lambu'
import { Inline, Markdown } from '../components/Markdown'
import { loadLesson, loadStages, useLoad } from '../content'
import { buildExam, chooseLessons, clock, inWords, isRight, lastScore, score, SIZES, sizesFor, sum, warnAt, weakSpots, type Answer, type Question } from '../exam'
import { answerQuiz, day, get, saveExam, useProgress, type Exam as Saved } from '../store'
import type { Stage } from '../types'
import './Exam.css'
import { Loading } from './Loading'

type Plan = { topics: string[]; count: number; seconds: number; seen?: string[] }
type Result = { questions: Question[]; answers: Answer[]; plan: Plan; late: boolean; before: Saved[] }
type Phase =
  | { at: 'setup' | 'loading' }
  | { at: 'failed'; plan: Plan }
  | { at: 'sitting'; plan: Plan; questions: Question[]; deadline: number | null }
  | { at: 'results'; result: Result }

const TIMES: [number, string][] = [[45, '45 seconds a question'], [90, '90 seconds a question'], [0, 'No timer']]

export function Exam() {
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  const [phase, setPhase] = useState<Phase>({ at: 'setup' })
  if (!stages) return <Loading failed={failed} />

  const start = async (plan: Plan) => {
    setPhase({ at: 'loading' })
    try {
      const lessons = await Promise.all(chooseLessons(stages, plan.topics, plan.count, Math.random).map(loadLesson))
      const questions = buildExam(lessons, plan.count, Math.random, plan.seen)
      setPhase({ at: 'sitting', plan, questions, deadline: plan.seconds ? Date.now() + questions.length * plan.seconds * 1000 : null })
    } catch {
      setPhase({ at: 'failed', plan })
    }
  }
  const setup = () => setPhase({ at: 'setup' })

  if (phase.at === 'loading') return <main className="page"><p role="status" className="quiet">Getting your questions ready…</p></main>
  if (phase.at === 'failed') return (
    <main className="page">
      <h1>Exam</h1>
      <div role="alert" className="problem">Some questions could not be loaded, so the exam has not started. Check your connection and try again.</div>
      <div className="controls"><button className="primary" onClick={() => start(phase.plan)}>Try again</button><button onClick={setup}>Back to exam setup</button></div>
    </main>
  )
  if (phase.at === 'sitting') return <Sitting {...phase} onEnd={(result) => setPhase({ at: 'results', result })} />
  if (phase.at === 'results') return <Results {...phase.result} stages={stages} onStart={start} onSetup={setup} />
  return <Setup stages={stages} onStart={start} />
}

function Setup({ stages, onStart }: { stages: Stage[]; onStart: (p: Plan) => void }) {
  const p = useProgress()
  const doneIn = (s: Stage) => s.lessons.filter((l) => p.lessons[l.id]).length
  const [topics, setTopics] = useState(() => {
    const begun = stages.filter(doneIn)
    return (begun.length ? begun : stages.slice(0, 1)).map((s) => s.id)
  })
  const [wanted, setWanted] = useState(SIZES[0])
  const [seconds, setSeconds] = useState(TIMES[0][0])
  const finished = stages.filter((s) => doneIn(s) === s.lessons.length).map((s) => s.id)
  const sizes = sizesFor(stages, topics)
  const count = sizes.includes(wanted) ? wanted : sizes.at(-1)
  return (
    <main className="page exam">
      <h1>Exam</h1>
      <p>Answer questions from the lesson quizzes, then see which topics to look at again.</p>
      <section className="card">
        <fieldset className="exam-set">
          <legend>Topics</legend>
          {finished.length > 0 && <button onClick={() => setTopics(finished)}>Topics I have finished</button>}
          <ul className="exam-topics">
            {stages.map((s) => (
              <li key={s.id}><label>
                <input type="checkbox" checked={topics.includes(s.id)} onChange={(e) => setTopics(e.target.checked ? [...topics, s.id] : topics.filter((t) => t !== s.id))} />
                <span><b>{s.title}</b><small>{doneIn(s)} of {s.lessons.length} lessons finished</small></span>
              </label></li>
            ))}
          </ul>
        </fieldset>
        <fieldset className="exam-set">
          <legend>Number of questions</legend>
          <div className="controls">
            {SIZES.map((n) => <label className="exam-choice" key={n}><input type="radio" name="count" disabled={!sizes.includes(n)} checked={count === n} onChange={() => setWanted(n)} />{n}</label>)}
          </div>
          {topics.length > 0 && sizes.length < SIZES.length && <p className="quiet">Choose more topics for a longer exam.</p>}
        </fieldset>
        <fieldset className="exam-set">
          <legend>Time</legend>
          <div className="controls">
            {TIMES.map(([s, label]) => <label className="exam-choice" key={s}><input type="radio" name="time" checked={seconds === s} onChange={() => setSeconds(s)} />{label}</label>)}
          </div>
        </fieldset>
        <p role="status">{count
          ? <>{count} questions from {topics.length} {topics.length === 1 ? 'topic' : 'topics'}, {seconds ? `in ${inWords(count * seconds * 1000)}` : 'with no time limit'}. You see the answers at the end.</>
          : 'Choose at least one topic to start.'}</p>
        <button className="primary big" disabled={!count} onClick={() => onStart({ topics, count: count!, seconds })}>Start the exam</button>
      </section>
      {p.exams.length > 0 && (
        <section>
          <h2>Past exams</h2>
          <ul className="exam-past card">
            {p.exams.slice(-5).reverse().map((e, i) => {
              const { right, total } = sum(e.topics)
              return <li key={i}><b>{right} of {total} right</b> on {new Date(e.date + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}<br /><span className="quiet">{stages.filter((s) => e.topics[s.id]).map((s) => s.title).join(', ')}</span></li>
            })}
          </ul>
        </section>
      )}
    </main>
  )
}

/** Looks like QuizCard, but the answer can be changed, and right and wrong show only when `marked` is set. */
function QuestionCard({ quiz, picked, onPick, marked, legend }: { quiz: Question['quiz']; picked: Answer; onPick?: (i: number) => void; marked?: boolean; legend?: Ref<HTMLLegendElement> }) {
  return (
    <fieldset className="card quiz">
      <legend ref={legend} tabIndex={-1}><Markdown text={quiz.q} /></legend>
      {quiz.code && <pre className="output">{quiz.code.trimEnd()}</pre>}
      {quiz.options.map((o, i) => (
        <button key={i} disabled={marked} aria-pressed={marked ? undefined : picked === i} onClick={() => onPick?.(i)}
          className={!marked ? 'option' : i === quiz.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
          <Inline text={o} />
          {marked && i === quiz.answer && <span className="note">Correct answer</span>}
          {picked === i && <span className="note">Your answer</span>}
        </button>
      ))}
      {marked && <p className="why">{picked === null && <b>You did not answer this one. </b>}<Inline text={quiz.why} /></p>}
    </fieldset>
  )
}

function Sitting({ plan, questions, deadline, onEnd }: { plan: Plan; questions: Question[]; deadline: number | null; onEnd: (r: Result) => void }) {
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>(() => questions.map(() => null))
  const [flags, setFlags] = useState<number[]>([])
  const [left, setLeft] = useState(() => (deadline ? deadline - Date.now() : 0))
  const [warning, setWarning] = useState('')
  const ended = useRef(false)
  const legend = useRef<HTMLLegendElement>(null)
  const open = answers.filter((a) => a === null).length

  const finish = (late: boolean) => {
    if (ended.current) return
    ended.current = true
    const before = get().exams
    questions.forEach((q, i) => { if (!isRight(q, answers[i])) answerQuiz(q.key, false) })
    saveExam({ date: day(), topics: score(questions, answers) })
    onEnd({ questions, answers, plan, late, before })
  }
  const handIn = () => {
    const missing = open ? `${open} ${open === 1 ? 'question has' : 'questions have'} no answer yet. ` : ''
    if (confirm(`${missing}Hand in your exam now? You cannot change your answers after this.`)) finish(false)
  }
  const tick = useEffectEvent(() => {
    const ms = deadline! - Date.now()
    setLeft(ms)
    if (ms <= 0) finish(true)
    else if (!warning && ms <= warnAt(questions.length * plan.seconds * 1000)) setWarning(`You have ${inWords(ms)} left.`)
  })
  useEffect(() => {
    if (!deadline) return
    const t = setInterval(() => tick(), 500)
    return () => clearInterval(t)
  }, [deadline])

  useEffect(() => {
    const unload = (e: BeforeUnloadEvent) => e.preventDefault()
    // popstate comes before the hashchange the router listens to, so putting the address back here keeps the exam open.
    const leave = () => {
      if (location.hash !== '#/exam' && !ended.current && !confirm('Leave the exam? Your answers will be lost.')) history.pushState(null, '', '#/exam')
    }
    addEventListener('beforeunload', unload)
    addEventListener('popstate', leave)
    return () => { removeEventListener('beforeunload', unload); removeEventListener('popstate', leave) }
  }, [])
  useEffect(() => legend.current?.focus(), [at])

  const flagged = flags.includes(at), last = at === questions.length - 1
  return (
    <main className="page exam">
      <h1 className="sr">Exam</h1>
      <div className="exam-top">
        <b>Question {at + 1} of {questions.length}</b>
        {deadline && <span role="timer" className="exam-clock"><span className="quiet">Time left</span> {clock(left)}</span>}
      </div>
      <p role="status" className="exam-warning">{warning}</p>
      <QuestionCard key={at} quiz={questions[at].quiz} picked={answers[at]} legend={legend} onPick={(i) => setAnswers(answers.map((a, n) => (n === at ? i : a)))} />
      <div className="controls">
        <button disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        {!last && <button className="primary" onClick={() => setAt(at + 1)}>Next</button>}
        <button aria-pressed={flagged} onClick={() => setFlags(flagged ? flags.filter((f) => f !== at) : [...flags, at])}>{flagged ? 'Marked to return to' : 'Mark to return to'}</button>
      </div>
      <nav className="card" aria-label="Questions">
        <p>{questions.length - open} of {questions.length} answered{flags.length > 0 && `, ${flags.length} marked to return to`}</p>
        <ol className="exam-map">
          {questions.map((q, i) => {
            const done = answers[i] !== null, flag = flags.includes(i)
            return <li key={q.key}><button className={done ? 'answered' : ''} aria-current={i === at ? 'step' : undefined} onClick={() => setAt(i)}
              aria-label={`Question ${i + 1}, ${done ? 'answered' : 'no answer yet'}${flag ? ', marked to return to' : ''}`}>
              {i + 1}<span>{done && '✓'}{flag && '?'}</span>
            </button></li>
          })}
        </ol>
        <p className="quiet">✓ answered, ? marked to return to</p>
        <button className={last ? 'primary' : ''} onClick={handIn}>Hand in the exam</button>
      </nav>
    </main>
  )
}

function Results({ questions, answers, plan, late, before, stages, onStart, onSetup }: Result & { stages: Stage[]; onStart: (p: Plan) => void; onSetup: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { scrollTo(0, 0); title.current?.focus({ preventScroll: true }) }, [])
  const topics = score(questions, answers), { right, total } = sum(topics), weak = weakSpots(questions, answers)
  const nameOf = (id: string) => stages.find((s) => s.id === id)!.title
  const share = right / total
  const words = share === 1 ? 'Every answer is right. You know these topics well.'
    : share >= 0.8 ? 'Strong work. Only a few things to look at again.'
    : share >= 0.5 ? 'Good work. You know a lot of this, and the list below shows what to look at next.'
    : 'Thank you for trying this. Now you know exactly what to practise next, and that is what an exam is for.'
  return (
    <main className="page exam">
      {share === 1 && <Confetti />}
      <Lambu blocks={3} mood={share === 1 ? 'wow' : 'happy'} />
      <h1 ref={title} tabIndex={-1}>You got {right} of {total} right</h1>
      {late && <p role="status">Time ran out, so your exam was handed in with the answers you had.</p>}
      <p className="tip">{words}</p>
      <section className="card">
        <h2>Your topics</h2>
        <ul className="exam-bars">
          {stages.filter((s) => topics[s.id]).map((s) => {
            const t = topics[s.id], then = lastScore(before, s.id)
            return <li key={s.id}><b id={`bar-${s.id}`}>{s.title}</b><span>{t.right} of {t.total}</span><progress aria-labelledby={`bar-${s.id}`} max={t.total} value={t.right} />{then && <small className="quiet">Last time: {then.right} of {then.total}</small>}</li>
          })}
        </ul>
      </section>
      {weak.length > 0 && (
        <section className="card">
          <h2>Weak spots</h2>
          <p>Weakest first. Read these lessons again:</p>
          <ol className="exam-weak">
            {weak.map((w) => <li key={w.topic}><b>{nameOf(w.topic)}</b>, {w.right} of {w.total} right<ul>{w.lessons.map((l) => <li key={l.id}><a href={`#/lesson/${l.id}`}>{l.title}</a></li>)}</ul></li>)}
          </ol>
          <button className="primary" onClick={() => onStart({ topics: weak.map((w) => w.topic), count: SIZES[0], seconds: plan.seconds, seen: questions.map((q) => q.key) })}>Practise my weak spots</button>
          <p className="quiet">A new exam with {SIZES[0]} questions from {weak.length === 1 ? 'this topic' : 'these topics'}, {plan.seconds ? `in ${inWords(SIZES[0] * plan.seconds * 1000)}` : 'with no time limit'}.</p>
        </section>
      )}
      <div className="controls"><button onClick={onSetup}>Set up another exam</button><a className="button" href="#/practice">Back to practice</a></div>
      {weak.length > 0 && (
        <section>
          <h2>Questions to look at again</h2>
          <p>These will come back on the <a href="#/revise">Revise</a> page from tomorrow.</p>
          {questions.map((q, i) => !isRight(q, answers[i]) && (
            <div key={q.key}>
              <p className="quiet">Question {i + 1}, from <a href={`#/lesson/${q.lesson}`}>{q.title}</a></p>
              <QuestionCard quiz={q.quiz} picked={answers[i]} marked />
            </div>
          ))}
        </section>
      )}
    </main>
  )
}

import { useEffect, useState } from 'react'
import { CodeRunner } from '../components/CodeRunner'
import { Exercise } from '../components/Exercise'
import { Finish } from '../components/Finish'
import { Inline } from '../components/Markdown'
import { QuizRun } from '../components/QuizRun'
import { Reading } from '../components/Reading'
import { loadLesson, loadStages, useLoad } from '../content'
import { finish } from '../sound'
import { finishLesson, update, useProgress } from '../store'
import { Loading } from './Loading'
import './Lesson.css'

const STEPS = [['learn', 'Learn'], ['try', 'Try it'], ['quiz', 'Quiz'], ['practise', 'Practise']] as const
/** In these first stages, exercises start with tiles to tap instead of an empty editor. */
const TILE_STAGES = 3

export function LessonView({ id, step = 'learn' }: { id: string; step?: string }) {
  const p = useProgress()
  const { data: l, failed } = useLoad(() => loadLesson(id), id)
  const { data: stages, failed: noStages } = useLoad(loadStages, 'stages')
  const [readAll, setReadAll] = useState(false)
  const [quizOver, setQuizOver] = useState(false)
  /** How much of this step is behind the learner, from 0 to 1. */
  const [part, setPart] = useState(0)
  useEffect(() => { if (l) { if (!p.lessons[id]) update({ last: id }); document.title = `${l.title} | Code Doge` } }, [l, id])
  useEffect(() => { setQuizOver(false); if (step !== 'learn') setPart(0) }, [step])
  if (!l || !stages) return <Loading failed={failed || noStages} />
  const all = stages.flatMap((s) => s.lessons)
  const after = all[all.findIndex((x) => x.id === id) + 1]
  const n = stages.findIndex((s) => s.id === l.stage)
  if (step === 'done') return <Finish stage={stages[n]} id={id} title={l.title} after={after} />

  const at = Math.max(0, STEPS.findIndex(([key]) => key === step))
  const [now] = STEPS[at], next = STEPS[at + 1]
  const solved = l.exercises.filter((e) => p.solved[`${id}/${e.id}`]).length / l.exercises.length
  const filled = (i: number) => (i < at ? 1 : i > at ? 0 : now === 'practise' ? solved : now === 'try' ? 0.5 : part)
  return (
    <main className="lesson">
      <nav className="steps" aria-label="Lesson steps">
        <a className="steps-out" href="#/" aria-label="Leave this lesson and go to my path">✕</a>
        <ol>
          {STEPS.map(([key, label], i) => (
            <li key={key}><a href={`#/lesson/${id}/${key}`} aria-current={i === at ? 'step' : undefined}>
              {label}<span className="steps-bar" aria-hidden><i style={{ transform: `scaleX(${filled(i)})` }} /></span>
            </a></li>
          ))}
        </ol>
      </nav>
      <div className="page">
        <header className={now === 'learn' ? 'lesson-title' : 'lesson-title again'}>
          <h1>{l.title}</h1>
          {now === 'learn' && <p>{l.summary}</p>}
        </header>
        {now === 'learn' && (
          <>
            <div className="tabs" role="group" aria-label="Lesson language">
              <button aria-pressed={p.lang === 'en'} onClick={() => update({ lang: 'en' })}>English</button>
              <button aria-pressed={p.lang === 'hi'} onClick={() => update({ lang: 'hi' })}>Hinglish</button>
            </div>
            <Reading id={id} text={l[p.lang]} whole={!!p.lessons[id]} onAll={() => setReadAll(true)} onMove={setPart} />
            {readAll && l.complexity && (
              <section className="card">
                <h2>What it costs</h2>
                <div className="scroll"><table className="costs">
                  <thead><tr><th scope="col">Operation</th><th scope="col">Time</th><th scope="col">Extra space</th></tr></thead>
                  <tbody>{l.complexity.map((c) => <tr key={c.what}><th scope="row"><Inline text={c.what} /></th><td>{c.time}</td><td>{c.space}</td></tr>)}</tbody>
                </table></div>
              </section>
            )}
          </>
        )}
        {now === 'try' && (
          <>
            <p className="tip">Press <b>Run</b> to see the result, or <b>Watch it move</b> to go one line at a time. Change anything you like. You cannot break it.</p>
            {l.examples.map((e, i) => (
              <section className="card" key={`${id}-${i}`}>
                <h2>{e.title}</h2>
                <p><Inline text={e.note} /></p>
                <CodeRunner id={`${id}/example-${i}`} code={e.code.trimEnd()} stdin={e.stdin} viz={e.viz} label={e.title} />
              </section>
            ))}
            <section className="card oops">
              <h2>Easy mistakes to make</h2>
              <ul className="mistakes">{l.mistakes.map((m) => <li key={m}><Inline text={m} /></li>)}</ul>
            </section>
          </>
        )}
        {now === 'quiz' && <QuizRun id={id} quiz={l.quiz} onMove={setPart} onDone={() => setQuizOver(true)} />}
        {now === 'practise' && (
          <>
            <p className="tip">Your turn. Start with the first one. Stuck? Open a hint, that is what they are for.</p>
            {l.exercises.map((e) => <Exercise key={`${id}-${e.id}`} problem={e} storeKey={`${id}/${e.id}`} tiles={n < TILE_STAGES} />)}
          </>
        )}
        {(now === 'learn' ? readAll : now !== 'quiz' || quizOver) && <nav className="next" aria-label="Move through the lesson">
          {at > 0 && <a className="button" href={`#/lesson/${id}/${STEPS[at - 1][0]}`}>Back</a>}
          {next ? <a className="button primary big" href={`#/lesson/${id}/${next[0]}`}>Next: {next[1]}</a>
            : <a className="button primary big" href={`#/lesson/${id}/done`} onClick={() => { finishLesson(id); finish(id) }}>Finish lesson</a>}
        </nav>}
      </div>
    </main>
  )
}

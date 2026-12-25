import { useEffect, useState } from 'react'
import { Board } from '../components/Board'
import { CodeRunner } from '../components/CodeRunner'
import { Exercise } from '../components/Exercise'
import { Inline } from '../components/Markdown'
import { Reading } from '../components/Reading'
import { QuizCard } from '../components/QuizCard'
import { loadLesson, loadStages, useLoad } from '../content'
import { finishLesson, LESSON_POINTS, update, useProgress } from '../store'
import { Loading } from './Loading'

const STEPS = [['learn', 'Learn'], ['try', 'Try it'], ['quiz', 'Quiz'], ['practise', 'Practise']] as const

export function LessonView({ id, step = 'learn' }: { id: string; step?: string }) {
  const p = useProgress()
  const { data: l, failed } = useLoad(() => loadLesson(id), id)
  const { data: stages, failed: noStages } = useLoad(loadStages, 'stages')
  const [readAll, setReadAll] = useState(false)
  useEffect(() => { if (l) { if (!p.lessons[id]) update({ last: id }); document.title = `${l.title} | DryRun` } }, [l, id])
  if (!l || !stages) return <Loading failed={failed || noStages} />
  const all = stages.flatMap((s) => s.lessons)
  const after = all[all.findIndex((x) => x.id === id) + 1]
  const n = stages.findIndex((s) => s.id === l.stage)

  if (step === 'done') return (
    <main className="home"><section className="hero finished">
      <div>
      <h1>Done: {l.title}</h1>
      <p>You earned {LESSON_POINTS} points{after && ' and Lambu moved up one square'}.</p>
      <div className="controls">
      {after ? <a className="button primary big" href={`#/lesson/${after.id}`}>Next: {after.title}</a> : <p>That was the last lesson of the whole path.</p>}
      <a className="button" href="#/">Back to my path</a>
      </div>
      </div>
      <Board stages={stages} here={after?.id} arrive />
    </section></main>
  )

  const at = Math.max(0, STEPS.findIndex(([key]) => key === step))
  const [now] = STEPS[at], next = STEPS[at + 1]
  return (
    <main className="lesson">
      <header className="lesson-head">
        <div>
          <a href="#/">Stage {n + 1}: {stages[n].title}</a>
          <h1>{l.title}</h1>
          <p>{l.summary}</p>
          <ol className="strip" aria-label="Lessons in this stage">
            {stages[n].lessons.map((x) => (
              <li key={x.id}><a className={`square${p.lessons[x.id] ? ' done' : ''}${x.id === id ? ' here' : ''}`} href={`#/lesson/${x.id}`} title={x.title}
                aria-label={x.title} aria-current={x.id === id ? 'page' : undefined}>{all.indexOf(x) + 1}</a></li>
            ))}
          </ol>
        </div>
      </header>
      <nav className="steps" aria-label="Lesson steps"><ol>
        {STEPS.map(([key, label], i) => (
          <li key={key}><a href={`#/lesson/${id}/${key}`} aria-current={i === at ? 'step' : undefined} className={i < at ? 'past' : ''}><span aria-hidden>{i < at ? '✓' : i + 1}</span>{label}</a></li>
        ))}
      </ol></nav>
      <div className="page">
        {now === 'learn' && (
          <>
            <div className="tabs" role="group" aria-label="Lesson language">
              <button aria-pressed={p.lang === 'en'} onClick={() => update({ lang: 'en' })}>English</button>
              <button aria-pressed={p.lang === 'hi'} onClick={() => update({ lang: 'hi' })}>Hinglish</button>
            </div>
            <Reading id={id} text={l[p.lang]} whole={!!p.lessons[id]} onAll={() => setReadAll(true)} />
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
        {now === 'quiz' && (
          <>
            <p className="tip">A wrong answer costs nothing. It just comes back tomorrow in Revise.</p>
            {l.quiz.map((q, i) => <QuizCard key={`${id}-${i}`} quiz={q} storeKey={`${id}#${i}`} />)}
          </>
        )}
        {now === 'practise' && (
          <>
            <p className="tip">Your turn to write code. Start with the first one. Stuck? Open a hint, that is what they are for.</p>
            {l.exercises.map((e) => <Exercise key={`${id}-${e.id}`} problem={e} storeKey={`${id}/${e.id}`} />)}
          </>
        )}
        {(now !== 'learn' || readAll) && <nav className="next" aria-label="Move through the lesson">
          {at > 0 && <a className="button" href={`#/lesson/${id}/${STEPS[at - 1][0]}`}>Back</a>}
          {next ? <a className="button primary big" href={`#/lesson/${id}/${next[0]}`}>Next: {next[1]}</a>
            : <a className="button primary big" href={`#/lesson/${id}/done`} onClick={() => finishLesson(id)}>Finish lesson</a>}
        </nav>}
      </div>
    </main>
  )
}

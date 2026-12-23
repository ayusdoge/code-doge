import { useEffect } from 'react'
import { CodeRunner } from '../components/CodeRunner'
import { Exercise } from '../components/Exercise'
import { Inline, Markdown } from '../components/Markdown'
import { QuizCard } from '../components/QuizCard'
import { loadLesson, loadStages, useLoad } from '../content'
import { finishLesson, update, useProgress } from '../store'
import { Loading } from './Loading'

export function LessonView({ id }: { id: string }) {
  const p = useProgress()
  const { data: l, failed } = useLoad(() => loadLesson(id), id)
  const { data: stages } = useLoad(loadStages, 'stages')
  useEffect(() => { if (l) { update({ last: id }); document.title = `${l.title} | DryRun` } }, [l, id])
  if (!l || !stages) return <Loading failed={failed} />
  const all = stages.flatMap((s) => s.lessons)
  const here = all.findIndex((x) => x.id === id)
  const before = all[here - 1], after = all[here + 1]
  const stage = stages.find((s) => s.id === l.stage)!
  return (
    <main className="page lesson">
      <header className="lesson-head">
        <a href="#/">{stage.title}</a>
        <h1>{l.title}</h1>
        <p>{l.summary}</p>
        <div className="tabs" role="group" aria-label="Lesson language">
          <button aria-pressed={p.lang === 'en'} onClick={() => update({ lang: 'en' })}>English</button>
          <button aria-pressed={p.lang === 'hi'} onClick={() => update({ lang: 'hi' })}>Hinglish</button>
        </div>
      </header>
      <Markdown text={l[p.lang]} />
      <section>
        <h2>Try it</h2>
        {l.examples.map((e, i) => (
          <div className="example" key={`${id}-${i}`}>
            <h3>{e.title}</h3>
            <p><Inline text={e.note} /></p>
            <CodeRunner id={`${id}/example-${i}`} code={e.code.trimEnd()} stdin={e.stdin} viz={e.viz} label={e.title} />
          </div>
        ))}
      </section>
      {l.complexity && (
        <section>
          <h2>What it costs</h2>
          <div className="scroll"><table className="costs">
            <thead><tr><th scope="col">Operation</th><th scope="col">Time</th><th scope="col">Extra space</th></tr></thead>
            <tbody>{l.complexity.map((c) => <tr key={c.what}><th scope="row"><Inline text={c.what} /></th><td>{c.time}</td><td>{c.space}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}
      <section>
        <h2>Common mistakes</h2>
        <ul className="mistakes">{l.mistakes.map((m) => <li key={m}><Inline text={m} /></li>)}</ul>
      </section>
      <section>
        <h2>Check yourself</h2>
        {l.quiz.map((q, i) => <QuizCard key={`${id}-${i}`} quiz={q} storeKey={`${id}#${i}`} />)}
      </section>
      <section>
        <h2>Exercises</h2>
        {l.exercises.map((e) => <Exercise key={`${id}-${e.id}`} problem={e} storeKey={`${id}/${e.id}`} />)}
      </section>
      <nav className="next" aria-label="Lessons">
        {before && <a href={`#/lesson/${before.id}`}>Previous: {before.title}</a>}
        <a className="button primary" href={after ? `#/lesson/${after.id}` : '#/'} onClick={() => finishLesson(id)}>
          {after ? `Finish, then ${after.title}` : 'Finish the last lesson'}
        </a>
      </nav>
    </main>
  )
}

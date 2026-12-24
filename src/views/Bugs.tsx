import { Exercise } from '../components/Exercise'
import { Lambu } from '../components/Lambu'
import { Inline } from '../components/Markdown'
import { loadBugs, stageColour, useLoad } from '../content'
import { useProgress } from '../store'
import type { Bug } from '../types'
import './Bugs.css'
import { Loading } from './Loading'

const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]
const keyOf = (b: Bug) => `bug/${b.id}`

export function Bugs({ id }: { id?: string }) {
  const { data, failed } = useLoad(loadBugs, 'bugs')
  const { solved } = useProgress()
  if (!data) return <Loading failed={failed} />

  if (id) {
    const i = data.findIndex((b) => b.id === id), bug = data[i], next = data[i + 1]
    if (!bug) return <main className="page"><h1>Bug not found</h1><p>This link does not match any of our bugs. <a href="#/bugs">See all bugs</a></p></main>
    const done = !!solved[keyOf(bug)]
    return (
      <main className="page">
        <p><a href="#/bugs">All bugs</a></p>
        <h1 className="bugs-count">Bug {i + 1} of {data.length}</h1>
        <section className="card" aria-labelledby="bugs-symptom">
          <div className="says bugs-says">
            <Lambu blocks={1} mood="oops" />
            <div className="narration"><h2 id="bugs-symptom">What goes wrong</h2><p><Inline text={bug.symptom} /></p></div>
          </div>
          <p>The code below has one mistake. Check it as it is to see what happens, then change only what you need to.</p>
        </section>
        <Exercise key={id} problem={bug} storeKey={keyOf(bug)} />
        {done && bug.explanation && <section className="card"><h2>What was wrong</h2><p><Inline text={bug.explanation} /></p></section>}
        <div className="next">
          <a href="#/bugs">Back to all bugs</a>
          {next && <a className={done ? 'button primary' : 'button'} href={`#/bugs/${next.id}`}>Next bug</a>}
        </div>
      </main>
    )
  }

  const count = (bugs: Bug[]) => bugs.filter((b) => solved[keyOf(b)]).length
  const next = data.find((b) => !solved[keyOf(b)])
  const topics = [...new Set(data.map((b) => b.topic))]
  return (
    <main className="page">
      <h1>Fix the bug</h1>
      <p>Each program here has one mistake. Find it and repair it. This is what you do in labs and exams, and in every programming job.</p>
      <section className="card due">
        {next ? <>
          <h2>{count(data) ? 'Your next bug' : 'Start with this one'}</h2>
          <p><b>{next.title}</b>. <Inline text={next.symptom} /></p>
          <a className="button bugs-go" href={`#/bugs/${next.id}`}>Fix this bug</a>
        </> : <><h2>You fixed every bug</h2><p>All {data.length} programs work now. Open any of them again to practise.</p></>}
      </section>
      {LEVELS.map(([level, name]) => {
        const bugs = data.filter((b) => b.level === level)
        return (
          <section key={level} aria-labelledby={`bugs-${level}`}>
            <h2 id={`bugs-${level}`}>{name}</h2>
            <p>{count(bugs)} of {bugs.length} fixed</p>
            <ul className="problems">
              {bugs.map((b) => (
                <li key={b.id}><a href={`#/bugs/${b.id}`}>
                  <span className="box">{solved[keyOf(b)] && <><span aria-hidden>✓</span><span className="sr">Solved</span></>}</span>
                  <span><b>{b.title}</b><br /><Inline text={b.symptom} /></span>
                  <small style={{ background: stageColour(topics.indexOf(b.topic)) }}>{b.topic}</small>
                </a></li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}

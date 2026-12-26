import { useEffect, useMemo, useRef, useState } from 'react'
import { bring } from '../bring'
import { CodeRunner } from '../components/CodeRunner'
import { Exercise } from '../components/Exercise'
import { Finish, PartDone } from '../components/Finish'
import { Inline } from '../components/Markdown'
import { QuizRun } from '../components/QuizRun'
import { Reading } from '../components/Reading'
import { loadLesson, loadStages, useLoad } from '../content'
import { openPart, partsOf, phasesOf, type LessonPart } from '../parts'
import { splitIdeas } from '../reading'
import { finish, play } from '../sound'
import { finishLesson, finishPart, update, useProgress } from '../store'
import type { Lesson } from '../types'
import { Loading } from './Loading'
import './Lesson.css'

const NEXT = { learn: 'Next', try: 'Next: Try it', quiz: 'Next: Quiz', practise: 'Next: Write code' }
/** In these first stages, exercises start with tiles to tap instead of an empty editor. */
const TILE_STAGES = 3

/** The address is /lesson/ID/PART/PHASE. Without a part, the lesson opens where the learner stopped. */
export function LessonView({ id, step = '', phase = '' }: { id: string; step?: string; phase?: string }) {
  const p = useProgress()
  const { data: l, failed } = useLoad(() => loadLesson(id), id)
  const { data: stages, failed: noStages } = useLoad(loadStages, 'stages')
  const parts = useMemo(() => (l ? partsOf(l) : []), [l])
  // Chosen once. Otherwise finishing this part would swap the page before the next address has arrived.
  const from = useMemo(() => openPart(p, id, parts.length), [parts, step])
  useEffect(() => { if (l) { if (!p.lessons[id]) update({ last: id }); document.title = `${l.title} | Code Doge` } }, [l, id])
  if (!l || !stages) return <Loading failed={failed || noStages} />
  const all = stages.flatMap((s) => s.lessons), stage = stages.findIndex((s) => s.id === l.stage)
  if (step === 'done') return <Finish stage={stages[stage]} id={id} title={l.title} after={all[all.findIndex((x) => x.id === id) + 1]} />
  const n = parts[Number(step) - 1] ? Number(step) : from
  if (phase === 'done' && n < parts.length) return <PartDone key={n} id={id} title={l.title} parts={parts} n={n} />
  return <PartView key={n} l={l} parts={parts} n={n} phase={phase} tiles={stage < TILE_STAGES} />
}

function PartView({ l, parts, n, phase, tiles }: { l: Lesson; parts: LessonPart[]; n: number; phase: string; tiles: boolean }) {
  const p = useProgress(), { id } = l
  const part = parts[n - 1], phases = phasesOf(part), at = Math.max(0, phases.findIndex((x) => x === phase)), now = phases[at], next = phases[at + 1]
  const [readAll, setReadAll] = useState(false)
  const [quizOver, setQuizOver] = useState(false)
  /** How much of this phase is behind the learner, from 0 to 1. */
  const [moved, setMoved] = useState(0)
  useEffect(() => { setQuizOver(false); if (now !== 'learn') setMoved(0) }, [now])
  const ideas = useMemo(() => { const text = splitIdeas(l[p.lang]); return part.ideas.map((i) => text[i]) }, [l, p.lang, part])
  const exercises = part.exercises.map((i) => l.exercises[i])
  const solved = exercises.filter((e) => p.solved[`${id}/${e.id}`]).length
  const inside = now === 'practise' ? solved / exercises.length : now === 'try' ? 0.5 : moved
  const last = n === parts.length, unsolved = solved < exercises.length
  // Solved just now: the way on is below the screen, so it comes up once the good news has been read.
  const way = useRef<HTMLElement>(null), waited = useRef(unsolved)
  useEffect(() => {
    if (unsolved || !waited.current) { waited.current = unsolved; return }
    waited.current = false
    const t = setTimeout(() => bring(way.current), 1200)
    return () => clearTimeout(t)
  }, [unsolved])
  // A part with a problem in it counts once the problem is solved. Leaving it for later is always allowed.
  const over = () => {
    if (!unsolved) finishPart(id, n)
    if (last) { finishLesson(id); finish(id) } else if (!unsolved) play('finish')
  }
  const onward = last ? `#/lesson/${id}/done` : unsolved ? `#/lesson/${id}/${n + 1}` : `#/lesson/${id}/${n}/done`
  return (
    <main className="lesson">
      <nav className="steps" aria-label="Parts of this lesson">
        <a className="steps-out" href="#/" aria-label="Leave this lesson and go to my path">✕</a>
        <ol>
          {parts.map((x, i) => {
            const done = !!p.parts[`${id}/${i + 1}`]
            return (
              <li key={i}><a href={`#/lesson/${id}/${i + 1}`} title={x.title} aria-label={`Part ${i + 1}: ${x.title}${done ? ', done' : ''}`} aria-current={i + 1 === n ? 'step' : undefined}>
                <span className="steps-bar" aria-hidden><i style={{ transform: `scaleX(${done ? 1 : i + 1 === n ? (at + inside) / phases.length : 0})` }} /></span>
              </a></li>
            )
          })}
        </ol>
        <span className="steps-count">Part {n} of {parts.length}</span>
      </nav>
      <div className="page">
        <header className={n === 1 && !at ? 'lesson-title' : 'lesson-title again'}>
          <h1>{l.title}{(n > 1 || at > 0) && <small>{part.title}</small>}</h1>
          {n === 1 && !at && <p>{l.summary}</p>}
        </header>
        {now === 'learn' && (
          <>
            <div className="tabs" role="group" aria-label="Lesson language">
              <button aria-pressed={p.lang === 'en'} onClick={() => update({ lang: 'en' })}>English</button>
              <button aria-pressed={p.lang === 'hi'} onClick={() => update({ lang: 'hi' })}>Hinglish</button>
            </div>
            <Reading id={`${id}/${n}`} ideas={ideas} whole={!!p.lessons[id]} onAll={() => setReadAll(true)} onMove={setMoved} />
            {readAll && l.complexity && part.ideas.at(-1) === splitIdeas(l.en).length - 1 && (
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
            {part.examples.length > 0 && <p className="tip">Press <b>Run</b> to see the result, or <b>Watch it move</b> to go one line at a time. Change anything you like. You cannot break it.</p>}
            {part.examples.map((i) => {
              const e = l.examples[i]
              return (
                <section className="card" key={i}>
                  <h2>{e.title}</h2>
                  <p><Inline text={e.note} /></p>
                  <CodeRunner id={`${id}/example-${i}`} code={e.code.trimEnd()} stdin={e.stdin} viz={e.viz} label={e.title} />
                </section>
              )
            })}
            {part.mistakes.length > 0 && <section className="card oops">
              <h2>{part.mistakes.length > 1 ? 'Easy mistakes to make' : 'An easy mistake to make'}</h2>
              <ul className="mistakes">{part.mistakes.map((i) => <li key={i}><Inline text={l.mistakes[i]} /></li>)}</ul>
            </section>}
          </>
        )}
        {now === 'quiz' && <QuizRun id={id} quiz={l.quiz} pick={part.quiz} onMove={setMoved} onDone={() => setQuizOver(true)} />}
        {now === 'practise' && (
          <>
            {!tiles && <p className="tip">Your turn. Stuck? Open a hint, that is what they are for.</p>}
            {exercises.map((e) => <Exercise key={e.id} problem={e} storeKey={`${id}/${e.id}`} tiles={tiles} />)}
          </>
        )}
        {(now === 'learn' ? readAll : now !== 'quiz' || quizOver) && <nav className="next" ref={way} aria-label="Move through the lesson">
          {at > 0 && <a className="button" href={`#/lesson/${id}/${n}/${phases[at - 1]}`}>Back</a>}
          {next ? <a className="button primary big" href={`#/lesson/${id}/${n}/${next}`}>{next === 'try' && !part.examples.length ? 'Next: Easy mistakes' : NEXT[next]}</a>
            : <a className={unsolved ? 'button big' : 'button primary big'} href={onward} onClick={over}>{unsolved ? (last ? 'Finish without solving it' : 'Leave it for later') : last ? 'Finish lesson' : `Finish part ${n}`}</a>}
        </nav>}
      </div>
    </main>
  )
}

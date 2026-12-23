import { useEffect, useState } from 'react'
import { loadStages, useLoad } from '../content'
import { streak, useProgress } from '../store'
import type { Stage } from '../types'
import { Loading } from './Loading'

const DEMO = ['nums = [4, 9, 2, 7]', 'best = nums[0]', 'for n in nums:', '    if n > best:', '        best = n', 'print(best)']
const ROWS: [number, string, string][] = [[2, '', '4'], [3, '4', '4'], [4, '4', '4'], [3, '9', '4'], [4, '9', '4'], [5, '9', '9'], [3, '2', '9'], [4, '2', '9'], [3, '7', '9'], [4, '7', '9'], [6, '7', '9']]

function Demo() {
  const [at, setAt] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? ROWS.length - 1 : 0))
  useEffect(() => {
    if (at >= ROWS.length - 1) return
    const t = setTimeout(() => setAt(at + 1), 950)
    return () => clearTimeout(t)
  }, [at])
  return (
    <div className="demo" aria-hidden>
      <pre>{DEMO.map((l, i) => <span key={i} className={ROWS[at][0] === i + 1 ? 'now' : ''}>{l}{'\n'}</span>)}</pre>
      <table className="dryrun">
        <thead><tr><th>Line</th><th>n</th><th>best</th></tr></thead>
        <tbody>{ROWS.map(([line, n, best], i) => (
          <tr key={i} className={i === at ? 'now' : i > at ? 'later' : ''}><td>{line}</td><td>{n}</td><td className={i > 0 && best !== ROWS[i - 1][2] ? 'changed' : ''}>{best}</td></tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export function nextLesson(stages: Stage[], done: Record<string, string>) {
  return stages.flatMap((s) => s.lessons).find((l) => !done[l.id])
}

export function Home() {
  const p = useProgress()
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  if (!stages) return <Loading failed={failed} />
  const all = stages.flatMap((s) => s.lessons)
  const done = all.filter((l) => p.lessons[l.id]).length
  const last = all.find((l) => l.id === p.last && !p.lessons[l.id])
  const next = last ?? nextLesson(stages, p.lessons)
  const days = streak(p.days)
  return (
    <main className="home">
      <section className="hero">
        <div>
          <h1>See what your code does, one line at a time</h1>
          <p>Learn Python and data structures from your first <code>print</code> to max flow. Read a short lesson in English or Hinglish, run the code here, and watch every variable change.</p>
          {next && <a className="button primary" href={`#/lesson/${next.id}`}>{done || last ? `Continue: ${next.title}` : `Start with ${next.title}`}</a>}
          {done > 0 && <p className="quiet">{done} of {all.length} lessons finished{days > 1 && `, ${days} days in a row`}</p>}
        </div>
        <Demo />
      </section>
      <ol className="roadmap">
        {stages.map((s, i) => {
          const finished = s.lessons.filter((l) => p.lessons[l.id]).length
          return (
            <li key={s.id} className={finished === s.lessons.length ? 'complete' : ''}>
              <span className="number" aria-hidden>{i + 1}</span>
              <div>
                <h2>{s.title}</h2>
                <p>{s.goal} <span className="quiet">{finished ? `${finished} of ${s.lessons.length} finished` : `${s.lessons.length} lessons`}</span></p>
                <ul className="lessons">
                  {s.lessons.map((l) => {
                    const solved = l.exercises.filter((e) => p.solved[`${l.id}/${e}`]).length
                    return (
                      <li key={l.id}>
                        <a href={`#/lesson/${l.id}`} title={l.summary}>
                          <span className={p.lessons[l.id] ? 'box ticked' : 'box'}>{p.lessons[l.id] && <><span aria-hidden>✓</span><span className="sr">Finished</span></>}</span>
                          <span>{l.title}</span>
                          <small>{solved ? `${solved}/${l.exercises.length} solved` : `${l.minutes} min`}</small>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </li>
          )
        })}
      </ol>
    </main>
  )
}

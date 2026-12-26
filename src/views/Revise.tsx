import { accountsOn, useSignedIn } from '../account'
import { useRef, useState } from 'react'
import { Ask } from '../components/Ask'
import { loadLesson, useLoad } from '../content'
import { day, get, parseProgress, update, useProgress } from '../store'
import { Loading } from './Loading'

const COSTS: [string, string, string][] = [
  ['O(1)', 'Same work for any size', 'Reading a list item, looking up a dictionary key'],
  ['O(log n)', 'Halves the work each step', 'Binary search, pushing to a heap'],
  ['O(n)', 'One pass', 'Two pointers, sliding window, linear search'],
  ['O(n log n)', 'Sorting', 'Merge sort, heap sort, sorted()'],
  ['O(n²)', 'Every pair', 'Bubble sort, checking all pairs'],
  ['O(2ⁿ)', 'Every subset', 'Subsets by backtracking'],
  ['O(n!)', 'Every order', 'Permutations'],
]

function Review({ keys, onEnd }: { keys: string[]; onEnd: () => void }) {
  const [i, setI] = useState(0)
  const [id, n] = keys[i].split('#')
  const { data, failed } = useLoad(() => loadLesson(id), id)
  if (!data) return <Loading failed={failed} />
  const quiz = data.quiz[Number(n)]
  const next = () => { if (i + 1 < keys.length) setI(i + 1); else onEnd() }
  return (
    <section>
      <p className="quiet">Question {i + 1} of {keys.length}, from <a href={`#/lesson/${id}`}>{data.title}</a></p>
      {quiz ? <Ask key={keys[i]} quiz={quiz} storeKey={keys[i]} onNext={next} next={i + 1 < keys.length ? 'Next question' : 'Finish revision'} />
        : <><p>This question was removed from the lesson.</p><button className="primary" onClick={next}>Continue</button></>}
    </section>
  )
}

export function Revise() {
  const p = useProgress()
  const signedIn = useSignedIn()
  const [keys, setKeys] = useState<string[] | null>(null)
  const [message, setMessage] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const cards = Object.entries(p.quiz).sort((a, b) => a[1].due.localeCompare(b[1].due))
  const due = cards.filter(([, c]) => c.due <= day()).map(([k]) => k)

  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(get())], { type: 'application/json' }))
    a.download = `code-doge-progress-${day()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const restore = async (f?: File) => {
    if (!f) return
    const next = parseProgress(await f.text())
    if (!next) return setMessage('That file is not a Code Doge backup, so nothing was changed.')
    if (confirm(signedIn ? 'Replace the progress in this browser and in your account with the backup?' : 'Replace the progress in this browser with the backup?')) { update(next); setMessage('Backup restored.') }
  }
  return (
    <main className="page">
      <h1>Revise</h1>
      {keys ? <Review keys={keys} onEnd={() => setKeys(null)} /> : (
        <section className="card due">
          {!cards.length ? <p>Answer quiz questions in any lesson and they will come back here just before you forget them. <a href="#/">Choose a lesson</a>.</p>
            : due.length ? <><p>{due.length} {due.length === 1 ? 'question is' : 'questions are'} ready to revise today.</p><button className="primary" onClick={() => setKeys(due.slice(0, 20))}>Start revising</button></>
            : <><p>Nothing is due today. The next question is due on {new Date(cards[0][1].due + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.</p><button onClick={() => setKeys(cards.slice(0, 10).map(([k]) => k))}>Revise early</button></>}
        </section>
      )}
      <section>
        <h2>Big-O on one page</h2>
        <div className="scroll"><table className="costs">
          <thead><tr><th scope="col">Cost</th><th scope="col">Meaning</th><th scope="col">Examples</th></tr></thead>
          <tbody>{COSTS.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="card">
        <h2>Your progress file</h2>
        <p>{signedIn ? 'Your progress is saved in your account. You can also keep a copy as a file.' : 'Progress is saved only in this browser. Download a backup before you clear your browser or change computers.'}{accountsOn && !signedIn && <> Or <a href="#/account">sign in</a> to save it to an account.</>}</p>
        <div className="controls">
          <button onClick={save}>Download backup</button>
          <button onClick={() => file.current!.click()}>Restore backup</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        {message && <p role="status" className="notice">{message}</p>}
      </section>
    </main>
  )
}

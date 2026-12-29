import { useEffect, useRef, useState } from 'react'
import { bring } from '../bring'
import { check, pythonReady, stop, trace } from '../python/client'
import { clearCode, count, markSolved, setCode, useProgress } from '../store'
import type { Problem, Test, TestResult, TraceResult } from '../types'
import { answer, play } from '../sound'
import { actOf, praise } from '../words'
import { tilesFor } from '../tiles'
import { Build } from './Build'
import { ErrorBox } from './CodeRunner'
import { Doge } from './Doge'
import { Editor } from './Editor'
import { Inline, Markdown } from './Markdown'
import { Visualizer } from './Visualizer'

const describeTest = (t: Test) => t.call ?? (t.stdin ? `Input: ${t.stdin.trim().split('\n').join(', ')}` : 'Run the program')

/** `tiles` offers to build the answer from tiles before typing it. */
export function Exercise({ problem: p, storeKey, tiles }: { problem: Problem; storeKey: string; tiles?: boolean }) {
  const progress = useProgress()
  const code = progress.code[storeKey] ?? p.starter
  const lines = tiles ? tilesFor(p) : null
  const [building, setBuilding] = useState(!!lines && progress.code[storeKey] === undefined)
  const [results, setResults] = useState<TestResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [hints, setHints] = useState(0)
  const [traced, setTraced] = useState<{ result: TraceResult; code: string } | null>(null)
  const busyRef = useRef(false)
  const verdict = useRef<HTMLDivElement>(null)
  const news = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (results) bring(verdict.current) }, [results])
  useEffect(() => { if (results && notice) bring(news.current) }, [notice])
  useEffect(() => () => { if (busyRef.current) stop() }, [])

  async function work(job: () => Promise<void>) {
    setBusy(true); busyRef.current = true
    setTraced(null); setNotice(pythonReady() ? '' : 'Waking up Python. The first time can take up to a minute on slow internet.')
    try { await job(); setNotice('') } catch (e) { setNotice((e as Error).message) }
    setBusy(false); busyRef.current = false
  }
  const checkAll = () => work(async () => {
    setResults(null)
    count('run')
    const r = await check(code, p.support, p.tests)
    setResults(r)
    if (r.every((x) => x.ok)) markSolved(storeKey)
    if (r.every((x) => x.ok)) answer(true, storeKey)
    else play('notYet')
  })
  const watch = (t: Test) => work(async () => {
    count('watch')
    const full = t.call ? `${code.trimEnd()}\n\nresult = ${t.call}\n` : code
    const r = await trace(full, t.stdin, p.support)
    if (r.steps.length) setTraced({ result: r, code: full })
    // Thrown, because work() clears the notice of a job that went well.
    else throw new Error(r.error ? 'Python cannot start this code yet, so there is nothing to watch. Fix the error shown above, then check your code again.' : 'There was nothing to show.')
  })

  const passed = results?.filter((r) => r.ok).length ?? 0
  const broken = results?.length && results.every((r) => r.error && r.error.trace === results[0].error?.trace) ? results[0].error : null
  // Under the results it is close to the button that was pressed.
  const told = notice && <p className="notice" role="status" ref={news}>{notice}</p>
  return (
    <article className="card exercise">
      <header>
        <h3>{p.title}</h3>
        {p.level && <span className={`level ${p.level}`}>{p.level}</span>}
        {progress.solved[storeKey] && <span className="solved">Solved</span>}
      </header>
      {p.plain ? <p>{p.prompt}</p> : <Markdown text={p.prompt} />}
      {p.support && <details><summary>Code already provided for you</summary><pre className="output">{p.support}</pre></details>}
      {lines && building ? <Build problem={p} lines={lines} storeKey={storeKey} onType={() => setBuilding(false)} /> : <>
      <Editor value={code} onChange={(v) => { setCode(storeKey, v); setResults(null) }} label={`Your answer for ${p.title}`} errorLine={broken?.line} minHeight="9rem" onRun={() => busy || checkAll()} />
      <div className="controls">
        {busy ? <button className="danger" onClick={() => stop()}>Stop</button> : <button className="primary" onClick={checkAll}>Check my code</button>}
        {!!p.hints?.length && hints < p.hints.length && <button onClick={() => setHints(hints + 1)}>{hints ? 'Next hint' : 'I need a hint'}</button>}
        {code !== p.starter && !busy && <button className="plain" onClick={() => { clearCode(storeKey); setResults(null); setTraced(null) }}>Start over</button>}
        {lines && !busy && <button className="plain" onClick={() => setBuilding(true)}>Build it with tiles</button>}
      </div>
      {!results && told}
      {hints > 0 && <ol className="hints">{p.hints!.slice(0, hints).map((h) => <li key={h}><Inline text={h} /></li>)}</ol>}
      {results && (
        <div className="results" ref={verdict}>
          {passed === results.length && <Doge mood="wow" act={actOf(praise(storeKey))} talks />}
          <p role="status" className={passed === results.length ? 'verdict good' : 'verdict'}>
            {passed === results.length ? `${praise(storeKey)} ${passed === 1 ? 'The test' : `All ${passed} tests`} passed.` : broken ? 'Your code hit an error before it could finish. Fix this one thing first.' : passed ? `Getting there: ${passed} of ${results.length} tests passed.` : 'Not yet. Compare what was expected with what you got.'}
          </p>
          {broken && <ErrorBox error={broken} code={code} />}
          <ul>
            {results.map((r, i) => (
              <li key={i} className={r.ok ? 'pass' : 'fail'}>
                <span className="sign" aria-label={r.ok ? 'Passed' : 'Failed'}>{r.ok ? '✓' : '✗'}</span>
                <div>
                  <code>{describeTest(p.tests[i])}</code>
                  {!r.ok && !broken && (r.error ? <ErrorBox error={r.error} code={code} /> : (
                    <dl className="compare"><div><dt>Expected</dt><dd><pre>{r.want}</pre></dd></div><div><dt>Yours</dt><dd><pre>{r.got || '(nothing)'}</pre></dd></div></dl>
                  ))}
                  {!r.ok && p.tests[i].call && r.output && <p className="quiet">Your code also printed: <code>{r.output.slice(0, 200)}</code></p>}
                </div>
                <button className="plain" disabled={busy} onClick={() => watch(p.tests[i])}>Watch this test</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {results && told}
      {traced && <Visualizer key={traced.code + traced.result.steps.length} {...traced} onClose={() => setTraced(null)} />}
      <details>
        <summary>Show the solution</summary>
        <Editor value={p.solution.trimEnd()} label={`Solution for ${p.title}`} />
        {p.explanation && <p><Inline text={p.explanation} /></p>}
      </details>
      </>}
    </article>
  )
}

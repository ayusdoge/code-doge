import { useEffect, useMemo, useState } from 'react'
import type { Step, TraceResult, Viz } from '../types'
import { describeChange, Picture, show } from './drawings'
import { Editor } from './Editor'
import { Lambu } from './Lambu'

const SPEEDS = { Slow: 1600, Normal: 800, Fast: 300 }
const top = (s: Step) => s.frames[s.frames.length - 1]

function narrate(step: Step, prev?: Step): string {
  if (step.event === 'end') return 'All done. The program has finished.'
  if (step.event === 'error') return 'Oops. The program hit an error here.'
  if (step.event === 'return') return `${top(step).name} returns ${show(step.ret, step.heap)}.`
  const next = `Line ${step.line} is next.`
  if (!prev) return next
  if (step.frames.length > prev.frames.length) return `${top(step).name} was called. ${next}`
  if (step.frames.length < prev.frames.length) return `Back in ${top(step).name}. ${next}`
  const old = new Map(top(prev).vars)
  const changes = top(step).vars.flatMap(([k, v]) => {
    const before = old.get(k), now = show(v, step.heap)
    if (!before) return [now.length > 90 ? `${k} was created` : `${k} is now ${now}`]
    return show(before, prev.heap) !== now ? [describeChange(k, before, prev.heap, v, step.heap)] : []
  })
  return (changes.length ? changes.slice(0, 3).join(', ') + '. ' : '') + next
}

function DryRunTable({ steps, at, go }: { steps: Step[]; at: number; go: (i: number) => void }) {
  const LIMIT = 300
  const columns = useMemo(() => {
    const names = new Set<string>()
    steps.forEach((s) => top(s).vars.forEach(([k]) => names.add(k)))
    return [...names].slice(0, 12)
  }, [steps])
  const inFunctions = steps.some((s) => s.frames.length > 1)
  let last: Record<string, string> = {}
  return (
    <div className="scroll table-box">
      <table className="dryrun">
        <thead><tr><th scope="col">Step</th><th scope="col">Line</th>{inFunctions && <th scope="col">In</th>}{columns.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {steps.slice(0, LIMIT).map((s, i) => {
            const row = Object.fromEntries(top(s).vars.map(([k, v]) => [k, show(v, s.heap)]))
            const before = last
            last = row
            return (
              <tr key={i} className={i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
                <td><button className="plain" onClick={() => go(i)} aria-label={`Go to step ${i + 1}`}>{i + 1}</button></td>
                <td>{s.event === 'end' ? 'end' : s.line}</td>
                {inFunctions && <td>{top(s).name}</td>}
                {columns.map((c) => <td key={c} className={i > 0 && row[c] !== before[c] && row[c] !== undefined ? 'changed' : ''}>{row[c]}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
      {steps.length > LIMIT && <p className="quiet">The table shows the first {LIMIT} steps.</p>}
    </div>
  )
}

export function Visualizer({ result, code, viz, onClose }: { result: TraceResult; code: string; viz?: Viz; onClose: () => void }) {
  const { steps, output, error } = result
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>('Normal')
  const [table, setTable] = useState(false)
  const last = steps.length - 1

  useEffect(() => {
    if (!playing) return
    if (at >= last) return setPlaying(false)
    const t = setTimeout(() => setAt(at + 1), SPEEDS[speed])
    return () => clearTimeout(t)
  }, [playing, at, last, speed])

  if (!steps.length) return null
  const step = steps[at], prev = steps[at - 1]
  const go = (i: number) => { setPlaying(false); setAt(Math.max(0, Math.min(last, i))) }
  const shownOutput = output.slice(0, step.out)
  return (
    <section className="visualizer" aria-label="Step-by-step view">
      <div className="controls">
        <button onClick={() => go(at - 1)} disabled={at === 0}>Back</button>
        <button className="primary" onClick={() => go(at + 1)} disabled={at === last}>Next line</button>
        <button onClick={() => { if (at === last) setAt(0); setPlaying(!playing) }}>{playing ? 'Pause' : at === last ? 'Play again' : 'Play'}</button>
        <input type="range" min={0} max={last} value={at} onChange={(e) => go(Number(e.target.value))} aria-label="Step" aria-valuetext={`Step ${at + 1} of ${steps.length}`} />
        <span className="count">{at + 1} of {steps.length}</span>
        <label>Speed <select value={speed} onChange={(e) => setSpeed(e.target.value as keyof typeof SPEEDS)}>{Object.keys(SPEEDS).map((s) => <option key={s}>{s}</option>)}</select></label>
        <button className="plain" onClick={onClose}>Close</button>
      </div>
      <div className="says">
        <Lambu blocks={2} mood={step.event === 'error' ? 'oops' : step.event === 'end' ? 'wow' : 'happy'} />
        <p className="narration" aria-live={playing ? 'off' : 'polite'}>{narrate(step, prev)}</p>
      </div>
      <div className="stage">
        <Editor value={code} label="Code being traced" activeLine={step.line} maxHeight="34rem" />
        <div className="state">
          <div className="tabs">
            <button aria-pressed={!table} onClick={() => setTable(false)}>Picture</button>
            <button aria-pressed={table} onClick={() => setTable(true)}>Dry-run table</button>
          </div>
          {table ? <DryRunTable steps={steps} at={at} go={go} /> : (
            <>
              <Picture step={step} prev={prev} code={code} viz={viz} />
              <div className="frames">
                {[...step.frames].reverse().map((f, i) => (
                  <div key={step.frames.length - i} className={i === 0 ? 'frame top' : 'frame'}>
                    <h4>{f.name === 'main' ? 'Main program' : `${f.name}()`}{i > 0 && f.line ? <small> waiting at line {f.line}</small> : null}</h4>
                    {f.vars.length === 0 && <p className="quiet">No variables yet</p>}
                    <dl>{f.vars.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{show(v, step.heap)}</dd></div>)}</dl>
                  </div>
                ))}
              </div>
            </>
          )}
          {output && <><h4>Output so far</h4><pre className="output">{shownOutput || ' '}</pre></>}
          {error && at === last && <p className="problem"><b>{error.type}:</b> {error.message}</p>}
        </div>
      </div>
    </section>
  )
}

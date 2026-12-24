import { useEffect, useRef, useState } from 'react'
import { pythonReady, run, stop, trace } from '../python/client'
import { explain } from '../python/errors'
import { clearCode, setCode, useProgress } from '../store'
import type { PyError, TraceResult, Viz } from '../types'
import { Editor } from './Editor'
import { Visualizer } from './Visualizer'

export function ErrorBox({ error }: { error: PyError }) {
  const { lang } = useProgress()
  const help = explain(error, lang)
  return (
    <div className="problem" role="alert">
      <b className="oops-title">{error.type === 'Stopped' ? 'Stopped' : `Oops${error.line ? `, something is off on line ${error.line}` : ', something is off'}`}</b>
      {help && <p>{help}</p>}
      <details open={!help}><summary>What Python said</summary><pre>{error.trace}</pre></details>
    </div>
  )
}

type Traced = { result: TraceResult; code: string }

export function CodeRunner({ id, code: original, stdin: firstInput = '', viz, label, minHeight }: { id: string; code: string; stdin?: string; viz?: Viz; label: string; minHeight?: string }) {
  const saved = useProgress().code[id]
  const code = saved ?? original
  const [stdin, setStdin] = useState(firstInput)
  const [busy, setBusy] = useState<'' | 'run' | 'trace'>('')
  const [output, setOutput] = useState<string | null>(null)
  const [error, setError] = useState<PyError | null>(null)
  const [notice, setNotice] = useState('')
  const [traced, setTraced] = useState<Traced | null>(null)
  const busyRef = useRef(false)
  // Leaving the page must not keep an endless loop running.
  useEffect(() => () => { if (busyRef.current) stop() }, [])

  async function start(kind: 'run' | 'trace') {
    setBusy(kind); busyRef.current = true
    setError(null); setNotice(pythonReady() ? '' : 'Waking up Python. The first time takes a few seconds.'); setTraced(null)
    setOutput(kind === 'run' ? '' : null)
    try {
      if (kind === 'run') {
        let text = '', queued = false
        const r = await run(code, stdin, (t) => {
          text += t
          if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; setOutput(text) }) }
        })
        setOutput(r.output); setError(r.error)
      } else {
        const r = await trace(code, stdin)
        if (r.steps.length) setTraced({ result: r, code })
        else setError(r.error)
      }
      setNotice('')
    } catch (e) {
      setNotice((e as Error).message)
    }
    setBusy(''); busyRef.current = false
  }

  const wantsInput = /\binput\s*\(/.test(code)
  return (
    <div className="runner">
      <Editor value={code} onChange={(v) => { setCode(id, v); setError(null) }} label={label} errorLine={error?.line} minHeight={minHeight} />
      {wantsInput && (
        <label className="stdin">What you would type, one line for each input()
          <textarea rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
        </label>
      )}
      <div className="controls">
        {busy ? <button className="danger" onClick={() => stop()}>Stop</button> : (
          <>
            <button className="primary" onClick={() => start('run')}>Run</button>
            <button onClick={() => start('trace')}>Watch it move</button>
          </>
        )}
        {saved !== undefined && saved !== original && !busy && <button className="plain" onClick={() => { clearCode(id); setError(null); setTraced(null) }}>Undo my changes</button>}
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {output !== null && (output || !error) && <pre className="output" aria-label="Output">{output || (busy ? 'Running…' : 'It ran fine, but nothing was printed. Try adding a print().')}</pre>}
      {error && <ErrorBox error={error} />}
      {traced && <Visualizer key={traced.result.steps.length + traced.code} {...traced} viz={viz} onClose={() => setTraced(null)} />}
    </div>
  )
}

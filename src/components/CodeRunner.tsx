import { useEffect, useRef, useState, type ReactNode } from 'react'
import { bring } from '../bring'
import { pythonReady, run, stop, trace } from '../python/client'
import { diagnose } from '../python/errors'
import { shareLink } from '../share'
import { clearCode, count, setCode, useProgress } from '../store'
import type { PyError, TraceResult, Viz } from '../types'
import { DogeHead } from './Doge'
import { Editor } from './Editor'
import { Said } from './Markdown'
import { Visualizer } from './Visualizer'

/** Doge reads the error. `code` is what ran, so he can point at the exact mistake. */
export function ErrorBox({ error, code }: { error: PyError; code: string }) {
  const { lang } = useProgress()
  const help = diagnose(error, code, lang)
  const line = error.line ? code.split('\n')[error.line - 1]?.trim() : ''
  return (
    <div className="problem" role="alert">
      <DogeHead mood="oops" />
      <div>
        <b className="oops-title">{error.type === 'Stopped' ? 'Stopped' : error.line ? `Line ${error.line} needs a look` : 'Something needs a look'}</b>
        {help && <p><Said text={help.text} /></p>}
        {help?.fix && <dl className="fix"><div><dt>Now</dt><dd><code>{line}</code></dd></div><div><dt>Try</dt><dd><code>{help.fix}</code></dd></div></dl>}
        <details open={!help}><summary>What Python said</summary><pre>{error.trace}</pre></details>
      </div>
    </div>
  )
}

/** On a phone the share sheet reaches chat apps directly. */
const canSend = !!navigator.share && matchMedia('(pointer: coarse)').matches
const onlyHere = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(location.hostname)

function Share({ code, stdin, viz }: { code: string; stdin: string; viz?: Viz }) {
  const [made, setMade] = useState<{ url: string | null; copied: boolean } | null>(null)
  // The old link does not hold the new code.
  useEffect(() => setMade(null), [code, stdin])

  async function share() {
    const url = await shareLink({ code, stdin, viz }, location.origin + location.pathname)
    let copied = false
    if (url) try { await navigator.clipboard.writeText(url); copied = true } catch { /* blocked, so the link is shown instead */ }
    setMade({ url, copied })
  }

  return (
    <div className="share">
      <button onClick={share}>Share</button>
      {made?.url && canSend && <button onClick={() => navigator.share({ title: 'My dry run', url: made.url! }).catch(() => {})}>Send to an app</button>}
      <div role="status">
        {made && (!made.url ? <p>This code is too long to fit in a link. Try sharing a smaller part of it.</p> : <>
          <p>{made.copied ? 'Link copied.' : 'Your browser did not let us copy the link. Select it below and copy it yourself.'} Anyone who opens it can see this code{stdin && ' and the input you typed'}.</p>
          {onlyHere && <p>Code Doge is running on your own computer right now, so this link only works on this computer.</p>}
        </>)}
      </div>
      {made?.url && !made.copied && <label>Link to share<input readOnly value={made.url} onFocus={(e) => e.target.select()} /></label>}
    </div>
  )
}

type Traced = { result: TraceResult; code: string }

type Draft = [code: string | undefined, set: (code?: string) => void]

/** Edits are saved under `id`, unless the page passes a `draft` to hold them itself. `simple` offers only Run. */
export function CodeRunner({ id, code: original, stdin: firstInput = '', viz, label, minHeight, draft, simple, tabs }: { id: string; code: string; stdin?: string; viz?: Viz; label: string; minHeight?: string; draft?: Draft; simple?: boolean; tabs?: ReactNode }) {
  const stored = useProgress().code[id]
  const [saved, save]: Draft = draft ?? [stored, (v) => (v === undefined ? clearCode(id) : setCode(id, v))]
  const code = saved ?? original
  const [stdin, setStdin] = useState(firstInput)
  const [busy, setBusy] = useState<'' | 'run' | 'trace'>('')
  const [output, setOutput] = useState<string | null>(null)
  const [error, setError] = useState<PyError | null>(null)
  const [ran, setRan] = useState('')
  const [notice, setNotice] = useState('')
  const [traced, setTraced] = useState<Traced | null>(null)
  const busyRef = useRef(false)
  const shown = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!busy && ran && (output !== null || error)) bring(shown.current) }, [busy])
  // Leaving the page must not keep an endless loop running.
  useEffect(() => () => { if (busyRef.current) stop() }, [])

  async function start(kind: 'run' | 'trace') {
    setBusy(kind); setRan(code); busyRef.current = true
    setError(null); setNotice(pythonReady() ? '' : 'Waking up Python. The first time can take up to a minute on slow internet.'); setTraced(null)
    setOutput(kind === 'run' ? '' : null)
    count(kind === 'run' ? 'run' : 'watch')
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
      <Editor value={code} onChange={(v) => { save(v); setError(null) }} label={label} errorLine={error?.line} minHeight={minHeight} onRun={() => busy || start('run')} tabs={tabs} />
      {wantsInput && (
        <label className="stdin">What you would type, one line for each input()
          <textarea rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
        </label>
      )}
      <div className="controls">
        {busy ? <button className="danger" onClick={() => stop()}>Stop</button> : (
          <>
            <button className="primary" onClick={() => start('run')}>Run</button>
            {!simple && <button onClick={() => start('trace')}>Watch it move</button>}
          </>
        )}
        {saved !== undefined && saved !== original && !busy && <button className="plain" onClick={() => { save(undefined); setError(null); setTraced(null) }}>Undo my changes</button>}
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="ran" ref={shown}>
      {output !== null && (output || !error) && <pre className="output" aria-label="Output">{output || (busy ? 'Running…' : 'It ran fine, but nothing was printed. Try adding a print().')}</pre>}
      {error && <ErrorBox error={error} code={ran} />}
      </div>
      {traced && <Visualizer key={traced.result.steps.length + traced.code} {...traced} viz={viz} onClose={() => setTraced(null)} />}
      {!simple && (output !== null || traced) && !busy && <Share code={code} stdin={wantsInput ? stdin : ''} viz={viz} />}
    </div>
  )
}

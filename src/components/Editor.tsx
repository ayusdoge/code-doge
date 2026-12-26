import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Handle, Place, Props } from './CodeBox'
import './Editor.css'

const load = () => import('./CodeBox')
// If the internet drops before it arrives, a plain text box does the job and the page keeps working.
const CodeBox = lazy(() => load().catch(() => ({ default: PlainBox })))
function PlainBox({ value, onChange, label, minHeight }: Props) {
  return <textarea className="editor editor-plain" aria-label={label} value={value} readOnly={!onChange} spellCheck={false} rows={value.split('\n').length + 1} style={{ minHeight, width: '100%' }} onChange={(e) => onChange?.(e.target.value)} />
}

/** Fetched soon after the app opens, so the first lesson does not wait for it. */
export const fetchEditor = () => { load().catch(() => {}) }

/** Boxes are built one at a time, with a frame between them, after the page has moved in. Built together they make it stutter. */
const waiting: (() => void)[] = []
let working = false
function work() {
  const next = waiting.shift()
  if (!next) { working = false; return }
  next()
  setTimeout(work, 32)
}
function inTurn(build: () => void) {
  waiting.push(build)
  if (!working) { working = true; setTimeout(work, 300) }
  return () => { const i = waiting.indexOf(build); if (i >= 0) waiting.splice(i, 1) }
}

const mac = /Mac|iP(hone|ad)/.test(navigator.platform), MOD = mac ? '⌘' : 'Ctrl+', ALT = mac ? '⌥' : 'Alt+'
const KEYS: [string, string][] = [
  ['Tab', 'Write the suggestion, or indent'], [`${MOD}Enter`, 'Run'], [mac ? '⌃Space' : 'Ctrl+Space', 'Show suggestions'],
  [`${MOD}/`, 'Turn the line into a comment, or back'], [`${ALT}↑ ↓`, 'Move the line'], [mac ? '⇧⌥↓' : 'Shift+Alt+↓', 'Copy the line'],
  [`${MOD}D`, 'Pick the next place with the same word'], [`${MOD}F`, 'Find and replace'], [`${MOD}Z`, 'Undo'], ['Esc, then Tab', 'Leave the code box'],
]

/** Shows the code as plain text at the size the box will have, then swaps in the box. A box you can type in gets a file tab and a status line. */
export function Editor({ tabs, ...props }: Omit<Props, 'handle' | 'onPlace'> & { tabs?: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [place, setPlace] = useState<Place>({ line: 1, column: 1, picked: 0 })
  const handle = useRef<Handle>(null)
  useEffect(() => inTurn(() => setReady(true)), [])
  const { value, minHeight, maxHeight = '30rem', onChange } = props
  const plain = <pre className="editor editor-plain" style={{ minHeight, maxHeight }} onPointerDown={() => setReady(true)}>{value + '\n'}</pre>
  const box = ready ? <Suspense fallback={plain}><CodeBox {...props} onPlace={setPlace} handle={handle} /></Suspense> : plain
  if (!onChange) return box
  return (
    <div className="ide">
      <div className="ide-tabs">{tabs ?? <span className="ide-tab" aria-hidden>main.py</span>}</div>
      {box}
      <div className="ide-status">
        <span>Line {place.line}, column {place.column}{place.picked > 0 && ` (${place.picked} selected)`}</span>
        <button type="button" className="plain ide-touch" onPointerDown={(e) => e.preventDefault()} onClick={() => handle.current?.tab()}>Tab ⇥</button>
        <span className="ide-wide">Spaces: 4</span><span className="ide-wide">Python</span>
        <details className="ide-keys">
          <summary>Shortcuts</summary>
          <dl>{KEYS.map(([key, does]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{does}</dd></div>)}</dl>
        </details>
      </div>
    </div>
  )
}

import { lazy, Suspense, useEffect, useState } from 'react'
import type { Props } from './CodeBox'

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

/** Shows the code as plain text at the size the box will have, then swaps in the box. */
export function Editor(props: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => inTurn(() => setReady(true)), [])
  const { value, minHeight, maxHeight = '30rem' } = props
  const plain = <pre className="editor editor-plain" style={{ minHeight, maxHeight }} onPointerDown={() => setReady(true)}>{value + '\n'}</pre>
  return ready ? <Suspense fallback={plain}><CodeBox {...props} /></Suspense> : plain
}

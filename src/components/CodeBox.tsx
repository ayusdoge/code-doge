import { indentMore } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { indentUnit } from '@codemirror/language'
import { EditorState, Prec, RangeSetBuilder } from '@codemirror/state'
import { Decoration, EditorView, keymap } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { createTheme } from '@uiw/codemirror-themes'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import { codeHelp, writeForMe } from './codeHelp'

/** The colours are the ones VS Code uses, light and dark. They are set in styles.css. */
const theme = createTheme({
  theme: 'light',
  settings: {
    background: 'var(--sheet)', foreground: 'var(--ink)', caret: 'var(--ink)', selection: 'var(--code-select)',
    selectionMatch: 'var(--code-match)', lineHighlight: 'transparent', gutterBackground: 'var(--sheet)',
    gutterForeground: 'var(--muted)', gutterActiveForeground: 'var(--ink)', fontFamily: 'var(--mono)',
  },
  styles: [
    { tag: [t.controlKeyword, t.moduleKeyword], color: 'var(--code-flow)' },
    { tag: [t.keyword, t.operatorKeyword, t.definitionKeyword, t.bool, t.null, t.self], color: 'var(--code-word)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], color: 'var(--code-call)' },
    { tag: [t.className, t.definition(t.className)], color: 'var(--code-class)' },
    { tag: [t.variableName, t.propertyName], color: 'var(--code-name)' },
    { tag: t.comment, color: 'var(--code-note)', fontStyle: 'italic' },
    { tag: [t.string, t.special(t.string)], color: 'var(--code-text)' },
    { tag: t.number, color: 'var(--code-number)' },
  ],
})

/** On a phone a long line goes on below, because its end would be out of sight. */
const wraps = matchMedia('(max-width: 50rem)').matches

const READ = { foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false, autocompletion: false, tabSize: 4 }

const WRITE = { ...READ, foldGutter: !wraps, highlightActiveLine: true, highlightActiveLineGutter: true }

export type Place = { line: number; column: number; picked: number }
/** What the frame around the box can ask of it. */
export type Handle = { tab: () => void }
export type Props = { value: string; onChange?: (v: string) => void; label: string; activeLine?: number | null; errorLine?: number | null; minHeight?: string; maxHeight?: string; onRun?: () => void; onPlace?: (p: Place) => void; handle?: Ref<Handle> }

/** The real code box. It is heavy, so Editor.tsx brings it in after the page has appeared. */
export default function CodeBox({ value, onChange, label, activeLine, errorLine, minHeight, maxHeight = '30rem', onRun, onPlace, handle }: Props) {
  // The newest functions. A new function in the settings makes CodeMirror start again, and an open snippet would lose its blanks.
  const latest = useRef({ onChange, onRun, onPlace })
  latest.current = { onChange, onRun, onPlace }
  const changed = useCallback((v: string) => latest.current.onChange?.(v), [])
  const basics = useMemo(() => [wraps ? EditorView.lineWrapping : [], python(), indentUnit.of('    '), ...(onChange ? [
    codeHelp,
    Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { if (!latest.current.onRun) return false; latest.current.onRun(); return true } }])),
    EditorView.updateListener.of((u) => {
      if (!u.selectionSet && !u.docChanged) return
      const { main } = u.state.selection, line = u.state.doc.lineAt(main.head)
      latest.current.onPlace?.({ line: line.number, column: main.head - line.from + 1, picked: main.to - main.from })
    }),
  ] : []), EditorView.contentAttributes.of({ 'aria-label': onChange ? `${label}. Tab writes the suggestion. To leave the code box, press Escape, then Tab.` : label })], [label, !onChange])
  const marks = useMemo(() => EditorView.decorations.compute(['doc'], (state: EditorState) => {
    const b = new RangeSetBuilder<Decoration>()
    const line = activeLine ?? errorLine
    if (line && line <= state.doc.lines) {
      const at = state.doc.line(line).from
      b.add(at, at, Decoration.line({ class: activeLine ? 'cm-now' : 'cm-wrong' }))
    }
    return b.finish()
  }), [activeLine, errorLine])
  // The same list between renders. A new one makes CodeMirror set itself up again on every key press.
  const extensions = useMemo(() => [...basics, marks], [basics, marks])
  const ref = useRef<ReactCodeMirrorRef>(null)
  useImperativeHandle(handle, () => ({ tab: () => { const view = ref.current?.view; if (view) { view.focus(); if (!writeForMe(view)) indentMore(view) } } }), [])
  // Keep the running line visible by scrolling the code box only, never the page.
  useEffect(() => {
    const view = ref.current?.view
    if (!view || !activeLine || activeLine > view.state.doc.lines) return
    const box = view.scrollDOM, block = view.lineBlockAt(view.state.doc.line(activeLine).from)
    if (block.top < box.scrollTop || block.bottom > box.scrollTop + box.clientHeight - 30) box.scrollTop = block.top - box.clientHeight / 2
  }, [activeLine])
  return (
    <CodeMirror
      ref={ref}
      className="editor" value={value} onChange={changed} readOnly={!onChange} editable={!!onChange} theme={theme}
      extensions={extensions} minHeight={minHeight} maxHeight={maxHeight}
      basicSetup={onChange ? WRITE : READ}
    />
  )
}

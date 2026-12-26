import { python } from '@codemirror/lang-python'
import { indentUnit } from '@codemirror/language'
import { EditorState, RangeSetBuilder } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { createTheme } from '@uiw/codemirror-themes'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { useEffect, useMemo, useRef } from 'react'

const theme = createTheme({
  theme: 'light',
  settings: {
    background: 'var(--sheet)', foreground: 'var(--ink)', caret: 'var(--pen)', selection: 'var(--select)',
    selectionMatch: 'var(--select)', lineHighlight: 'transparent', gutterBackground: 'var(--sheet)',
    gutterForeground: 'var(--muted)', fontFamily: 'var(--mono)',
  },
  styles: [
    { tag: [t.keyword, t.operatorKeyword, t.controlKeyword], color: 'var(--pen)', fontWeight: '600' },
    { tag: t.comment, color: 'var(--muted)', fontStyle: 'italic' },
    { tag: t.string, color: 'var(--tick)' },
    { tag: [t.number, t.bool, t.null], color: 'var(--margin-text)' },
  ],
})

const SETUP = { foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false, autocompletion: false, tabSize: 4 }

export type Props = { value: string; onChange?: (v: string) => void; label: string; activeLine?: number | null; errorLine?: number | null; minHeight?: string; maxHeight?: string }

/** The real code box. It is heavy, so Editor.tsx brings it in after the page has appeared. */
export default function CodeBox({ value, onChange, label, activeLine, errorLine, minHeight, maxHeight = '30rem' }: Props) {
  const basics = useMemo(() => [python(), indentUnit.of('    '), EditorView.contentAttributes.of({ 'aria-label': onChange ? `${label}. To leave the code box, press Escape, then Tab.` : label })], [label, !onChange])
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
      className="editor" value={value} onChange={onChange} readOnly={!onChange} editable={!!onChange} theme={theme}
      extensions={extensions} minHeight={minHeight} maxHeight={maxHeight}
      basicSetup={SETUP}
    />
  )
}

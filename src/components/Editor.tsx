import { python } from '@codemirror/lang-python'
import { indentUnit } from '@codemirror/language'
import { EditorState, RangeSetBuilder } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { createTheme } from '@uiw/codemirror-themes'
import CodeMirror from '@uiw/react-codemirror'
import { useMemo } from 'react'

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

type Props = { value: string; onChange?: (v: string) => void; label: string; activeLine?: number | null; errorLine?: number | null; minHeight?: string; maxHeight?: string }

export function Editor({ value, onChange, label, activeLine, errorLine, minHeight, maxHeight = '30rem' }: Props) {
  const extensions = useMemo(() => [python(), indentUnit.of('    '), EditorView.contentAttributes.of({ 'aria-label': label })], [label])
  const marks = useMemo(() => EditorView.decorations.compute(['doc'], (state: EditorState) => {
    const b = new RangeSetBuilder<Decoration>()
    const line = activeLine ?? errorLine
    if (line && line <= state.doc.lines) {
      const at = state.doc.line(line).from
      b.add(at, at, Decoration.line({ class: activeLine ? 'cm-now' : 'cm-wrong' }))
    }
    return b.finish()
  }), [activeLine, errorLine])
  return (
    <CodeMirror
      className="editor" value={value} onChange={onChange} readOnly={!onChange} editable={!!onChange} theme={theme}
      extensions={[...extensions, marks]} minHeight={minHeight} maxHeight={maxHeight}
      basicSetup={{ foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false, autocompletion: false, tabSize: 4 }}
    />
  )
}

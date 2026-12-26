import { acceptCompletion, autocompletion, clearSnippet, completionStatus, nextSnippetField, pickedCompletion, prevSnippetField, selectedCompletionIndex, snippetKeymap, moveCompletionSelection, closeCompletion, snippetCompletion, startCompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete'
import { localCompletionSource } from '@codemirror/lang-python'
import { syntaxTree } from '@codemirror/language'
import { EditorState, Prec, type Extension } from '@codemirror/state'
import { Decoration, EditorView, hoverTooltip, keymap, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { about, BUILTINS, KEYWORDS, membersOf, MODULE_NAMES, nextWords, SNIPPETS, type Word } from '../python/words'

/** Writes a name, and only the part of it that is missing. Replacing what was typed would end the snippet it is in. */
function write(view: EditorView, done: Completion, from: number, to: number, after = '', back = 0) {
  const start = done.label.startsWith(view.state.sliceDoc(from, to)) ? to : from
  view.dispatch({
    changes: { from: start, to, insert: done.label.slice(start - from) + after },
    selection: { anchor: from + done.label.length + after.length - back }, userEvent: 'input.complete', annotations: pickedCompletion.of(done),
  })
}
/** Writes brackets too, and leaves the cursor between them if something belongs there. */
const call = (empty: boolean) => (view: EditorView, done: Completion, from: number, to: number) =>
  view.state.sliceDoc(to, to + 1) === '(' ? write(view, done, from, to) : write(view, done, from, to, '()', empty ? 0 : 1)
const option = ([label, use, info]: Word, type: string): Completion => ({ label, type, detail: use === label ? '' : use.slice(label.length), info, apply: use.includes('(') ? call(use.endsWith('()')) : write })
const GENERAL: Completion[] = [
  ...SNIPPETS.map(([label, body, detail]) => snippetCompletion(body, { label, detail, type: 'keyword', boost: 2 })),
  ...BUILTINS.map((w) => ({ ...option(w, 'function'), boost: 1 })),
  ...KEYWORDS.filter((k) => !SNIPPETS.some(([s]) => s === k)).map((label) => ({ label, type: 'keyword', apply: write })),
]
const quiet = (c: CompletionContext) => /String|Comment/.test(syntaxTree(c.state).resolveInner(c.pos, -1).name)

function words(c: CompletionContext) {
  if (quiet(c)) return null
  const dot = c.matchBefore(/([A-Za-z_]\w*|["'])\.\w*/)
  if (dot) {
    const name = dot.text.slice(0, dot.text.indexOf('.'))
    return { from: dot.from + name.length + 1, options: membersOf(name, c.state.doc.toString()).map((w) => option(w, w[1].includes('(') ? 'method' : 'constant')), validFor: /^\w*$/ }
  }
  const from = c.matchBefore(/^\s*(import|from)\s+\w*/)
  if (from) return { from: c.pos - /\w*$/.exec(from.text)![0].length, options: MODULE_NAMES.map((label) => ({ label, type: 'namespace', apply: write })), validFor: /^\w*$/ }
  const word = c.matchBefore(/\w+/)
  // Naming something new: suggestions would only be in the way.
  if ((!word && !c.explicit) || (word && /^\d/.test(word.text)) || c.matchBefore(/\b(def|class|as|for)\s+\w*/)) return null
  return { from: word?.from ?? c.pos, options: GENERAL, validFor: /^\w*$/ }
}
function names(c: CompletionContext) {
  if (quiet(c) || c.matchBefore(/\.\w*|\b(def|class|as|for|import|from)\s+\w*/)) return null
  const found = localCompletionSource(c)
  return found && { ...found, options: found.options.map((o) => ({ ...o, apply: write })) }
}

class Grey extends WidgetType {
  constructor(readonly text: string) { super() }
  override eq(other: Grey) { return other.text === this.text }
  toDOM() {
    const el = document.createElement('span')
    el.className = 'cm-grey'
    el.setAttribute('aria-hidden', 'true')
    el.textContent = this.text
    return el
  }
  override ignoreEvent() { return false }
}
function greyText(view: EditorView) {
  const { state } = view, { main } = state.selection
  if (!main.empty || state.selection.ranges.length > 1 || !view.hasFocus || completionStatus(state) === 'active') return ''
  const line = state.doc.lineAt(main.head)
  // Brackets and quotes that the editor closed by itself may stand after the cursor.
  if (main.head !== line.to || /String|Comment/.test(syntaxTree(state).resolveInner(main.head, -1).name)) return ''
  return nextWords(line.text, state.sliceDoc(0, line.from))
}
const grey = ViewPlugin.fromClass(class {
  text = ''
  show: DecorationSet = Decoration.none
  update(u: ViewUpdate) {
    const typed = u.docChanged && u.transactions.some((t) => t.isUserEvent('input') || t.isUserEvent('delete'))
    // Only while typing: moving about in finished code should stay calm.
    if (typed || (this.text && !u.docChanged && !u.selectionSet)) this.text = greyText(u.view)
    else if (u.docChanged || u.selectionSet || u.focusChanged) this.text = ''
    else if (completionStatus(u.startState) !== completionStatus(u.state) && u.view.hasFocus) this.text = greyText(u.view)
    this.show = this.text ? Decoration.set(Decoration.widget({ widget: new Grey(this.text), side: 1 }).range(u.state.selection.main.head)) : Decoration.none
  }
}, { decorations: (v) => v.show })

/** What Tab does first. If it finds nothing to write, Tab indents as usual. */
export function writeForMe(view: EditorView) {
  if (completionStatus(view.state) === 'active') return acceptCompletion(view)
  const text = view.plugin(grey)?.text
  if (!text) return false
  const at = view.state.selection.main.head
  view.dispatch({ changes: { from: at, insert: text }, selection: { anchor: at + text.length }, userEvent: 'input.complete', scrollIntoView: true })
  return true
}

const hover = hoverTooltip((view, pos) => {
  const word = view.state.wordAt(pos)
  if (!word || /String|Comment/.test(syntaxTree(view.state).resolveInner(pos, 1).name)) return null
  const known = about(view.state.sliceDoc(word.from, word.to))
  if (!known || (view.state.sliceDoc(word.from - 1, word.from) !== '.' && !BUILTINS.includes(known))) return null
  return { pos: word.from, end: word.to, above: true, create: () => {
    const dom = document.createElement('div')
    dom.className = 'cm-about'
    dom.append(Object.assign(document.createElement('code'), { textContent: known[1] }), Object.assign(document.createElement('p'), { textContent: known[2] }))
    return { dom }
  } }
})

/** Everything that helps while typing. Enter makes a new line, unless somebody went down the list to pick one, so a suggestion never
    lands in the code by surprise. */
export const codeHelp: Extension = [
  autocompletion({ override: [words, names], defaultKeymap: false, interactionDelay: 0, maxRenderedOptions: 40, icons: true }),
  Prec.high(keymap.of([
    { key: 'Tab', run: writeForMe },
    { key: 'Enter', run: (view) => (selectedCompletionIndex(view.state) ?? 0) > 0 && acceptCompletion(view) },
    { key: 'Ctrl-Space', run: startCompletion }, { mac: 'Alt-Escape', run: startCompletion },
    { key: 'Escape', run: closeCompletion },
    { key: 'ArrowDown', run: moveCompletionSelection(true) }, { key: 'ArrowUp', run: moveCompletionSelection(false) },
  ])),
  EditorState.languageData.of(() => [{ closeBrackets: { brackets: ['(', '[', '{', "'", '"', "'''", '"""'] } }]),
  // Inside a snippet, Tab takes the open suggestion first and goes to the next blank after that.
  snippetKeymap.of([{ key: 'Tab', run: (view) => (completionStatus(view.state) === 'active' ? acceptCompletion(view) : nextSnippetField(view)), shift: prevSnippetField }, { key: 'Escape', run: clearSnippet }]),
  grey, hover,
]

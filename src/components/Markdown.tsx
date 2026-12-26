import { marked } from 'marked'
import { memo } from 'react'

// A short piece of code, such as `17 + 5`, never breaks in the middle.
// Only for our own lesson files. Even there, HTML tags are shown as text and never become part of the page.
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
marked.use({ renderer: { html: ({ text }) => escape(text), codespan: ({ text }) => `<code${text.length <= 14 ? ' class="short"' : ''}>${escape(text)}</code>` } })
export const Markdown = memo(({ text }: { text: string }) => (
  <div className="prose" dangerouslySetInnerHTML={{ __html: marked.parse(text, { async: false }) }} />
))
export const Inline = memo(({ text }: { text: string | number | boolean }) => (
  <span dangerouslySetInnerHTML={{ __html: marked.parseInline(String(text), { async: false }) }} />
))

/** For sentences that repeat something from a program, such as an error or a variable. The program can come from a stranger's link,
    so nothing in it may turn into a tag or a link. Only `code` between backticks looks different. */
export const Said = ({ text }: { text: string }) => <span>{text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</span>

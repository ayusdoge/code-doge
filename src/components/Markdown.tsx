import { marked } from 'marked'
import { memo } from 'react'

// Only for our own lesson files. Text from other sources is rendered as plain text.
export const Markdown = memo(({ text }: { text: string }) => (
  <div className="prose" dangerouslySetInnerHTML={{ __html: marked.parse(text, { async: false }) }} />
))
export const Inline = memo(({ text }: { text: string | number | boolean }) => (
  <span dangerouslySetInnerHTML={{ __html: marked.parseInline(String(text), { async: false }) }} />
))

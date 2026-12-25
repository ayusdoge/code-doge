import { useEffect, useMemo, useRef, useState } from 'react'
import { play } from '../sound'
import { splitCode, splitIdeas } from '../reading'
import { CodeRunner } from './CodeRunner'
import { Markdown } from './Markdown'

/** A program inside the lesson text. Changes to it are not saved, so the text always makes sense on the next visit. */
function Snippet({ code }: { code: string }) {
  const draft = useState<string>()
  return <CodeRunner id="" code={code} draft={draft} label="Example from the lesson" simple />
}

/** How far each lesson was opened, so that going to the next step and back does not hide it again. */
const opened = new Map<string, number>()

/** Shows one idea at a time. A page full of text is what makes a beginner give up. */
export function Reading({ id, text, whole, onAll, onMove }: { id: string; text: string; whole: boolean; onAll: () => void; onMove: (part: number) => void }) {
  const ideas = useMemo(() => splitIdeas(text), [text])
  const [shown, setShown] = useState(() => (whole ? Infinity : opened.get(id) ?? 1))
  const latest = useRef<HTMLElement>(null)
  const moved = useRef(false)
  const all = shown >= ideas.length
  useEffect(() => {
    opened.set(id, shown)
    onMove(all ? 1 : (shown - 1) / ideas.length)
    if (all) onAll()
    if (!moved.current) return
    moved.current = false
    latest.current?.focus({ preventScroll: true })
    latest.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [shown, all])
  return (
    <>
      {ideas.slice(0, shown).map((idea, i) => (
        <section className="card idea" key={i} tabIndex={-1} ref={i === shown - 1 ? latest : undefined}>
          {splitCode(idea).map((part, k) => (part.run ? <Snippet key={k + part.text} code={part.text} /> : <Markdown key={k} text={part.text} />))}
        </section>
      ))}
      {!all && (
        <div className="controls reading-next">
          <button className="primary big" onClick={() => { moved.current = true; play('tap'); setShown(shown + 1) }}>Continue</button>
          <span className="quiet">{shown} of {ideas.length}</span>
          <button className="plain" onClick={() => setShown(Infinity)}>Show the whole lesson</button>
        </div>
      )}
    </>
  )
}

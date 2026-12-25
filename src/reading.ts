/** Each heading starts a new idea. The introduction is the first one. */
export const splitIdeas = (text: string) => text.split(/\n(?=## )/)

export type Part = { text: string; run: boolean }

/** Pulls out the code blocks that a learner can run. A block that prints nothing, needs typed input,
    or is marked ```python part because it is only a piece of a program, stays plain text. */
export function splitCode(idea: string): Part[] {
  const parts: Part[] = []
  let from = 0
  for (const m of idea.matchAll(/^```python\n([\s\S]*?)^```$/gm)) {
    if (!/\bprint\(/.test(m[1]) || /\binput\(/.test(m[1])) continue
    parts.push({ text: idea.slice(from, m.index), run: false }, { text: m[1].trimEnd(), run: true })
    from = m.index + m[0].length
  }
  parts.push({ text: idea.slice(from), run: false })
  return parts.filter((p) => p.text.trim())
}

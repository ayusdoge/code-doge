/** The front page plays one small program. The steps are worked out here, so a newcomer never waits for Python to load. */
export const demoCode = (marks: number[]) => `marks = [${marks.join(', ')}]
top = marks[0]
for m in marks:
    if m > top:
        top = m
print(top)`

/** `line` has just run, and `m` and `top` are what Python remembers after it. `at` is the mark being looked at. */
export type DemoStep = { line: number; at: number; m?: number; top?: number; says: string }

export function demoSteps(marks: number[]): DemoStep[] {
  let top = marks[0], m: number | undefined
  const steps: DemoStep[] = [
    { line: 1, at: -1, says: `Here are ${marks.length} marks. Which is the highest?` },
    { line: 2, at: -1, top, says: `Start with the first one, ${top}. It is the top mark so far.` },
  ]
  marks.forEach((next, at) => {
    m = next
    steps.push({ line: 3, at, m, top, says: at ? `Move to the next mark, ${m}.` : `Now go through the marks, starting at ${m}.` })
    const more = m > top
    steps.push({ line: 4, at, m, top, says: `Is ${m} more than ${top}? ${more ? 'Yes.' : 'No, so nothing changes.'}` })
    if (more) { top = m; steps.push({ line: 5, at, m, top, says: `So the top mark is now ${top}.` }) }
  })
  const at = marks.length - 1
  steps.push({ line: 3, at, m, top, says: 'There are no marks left to look at.' })
  steps.push({ line: 6, at, m, top, says: `Show the answer on the screen: ${top}.` })
  return steps
}

/** Five different marks where the first is never the highest, so there is always something to see. */
export function newMarks(random = Math.random): number[] {
  const marks: number[] = []
  while (marks.length < 5) {
    const m = 35 + Math.floor(random() * 65)
    if (!marks.includes(m)) marks.push(m)
  }
  if (marks[0] === Math.max(...marks)) marks.reverse()
  return marks
}

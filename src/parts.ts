import { splitIdeas } from './reading.ts'
import type { Lesson } from './types'

/** Nobody has 25 minutes on a bus. Every lesson is cut into parts of a few minutes, and each part has its own finish.
    A lesson file can say what goes in each part (`parts`, see content/FORMAT.md). Otherwise the text, the examples and the quiz are
    one part each, and so is every exercise. Nothing here touches the browser, so the build and the tests can run it. */
export type LessonPart = { title: string; minutes: number; ideas: number[]; examples: number[]; mistakes: number[]; quiz: number[]; exercises: number[] }
export const PHASES = ['learn', 'try', 'quiz', 'practise'] as const
export type Phase = (typeof PHASES)[number]

const words = (text: string) => text.split(/\s+/).length
const HARD: Record<string, number> = { easy: 2.5, medium: 4.5, hard: 6.5 }

export function partsOf(l: Lesson): LessonPart[] {
  const ideas = splitIdeas(l.en), every = (list: unknown[]) => list.map((_, i) => i)
  const none = { ideas: [], examples: [], mistakes: [], quiz: [], exercises: [] }
  const cut: Omit<LessonPart, 'minutes'>[] = l.parts
    ? l.parts.map((p) => ({ ...none, ...p, exercises: (p.exercises ?? []).map((id) => l.exercises.findIndex((e) => e.id === id)) }))
    : [
      { ...none, title: 'Learn the idea', ideas: every(ideas) },
      { ...none, title: 'Try it', examples: every(l.examples), mistakes: every(l.mistakes) },
      { ...none, title: 'Quiz', quiz: every(l.quiz) },
      ...l.exercises.map((e, i) => ({ ...none, title: e.title, exercises: [i] })),
    ]
  // How much work each part is, compared with the others. Together they take as long as the lesson says.
  const work = cut.map((p) => p.ideas.reduce((n, i) => n + words(ideas[i]) / 110, 0) + p.examples.length * 1.2 + p.mistakes.length * 0.15 + p.quiz.length * 0.6
    + p.exercises.reduce((n, i) => n + (HARD[l.exercises[i]?.level ?? ''] ?? 4), 0))
  const all = work.reduce((a, b) => a + b, 0)
  return cut.map((p, i) => ({ ...p, minutes: Math.max(1, Math.round((work[i] / all) * l.minutes)) }))
}

/** What a part holds, in the order it is done. */
export const phasesOf = (p: LessonPart) => PHASES.filter((x) => (x === 'learn' ? p.ideas : x === 'try' ? [...p.examples, ...p.mistakes] : x === 'quiz' ? p.quiz : p.exercises).length)

/** The part to go on with, counted from 1. A finished lesson starts from the beginning again. */
export function openPart(p: { parts: Record<string, string>; lessons: Record<string, string> }, id: string, count: number) {
  if (p.lessons[id]) return 1
  for (let n = 1; n <= count; n++) if (!p.parts[`${id}/${n}`]) return n
  return count
}

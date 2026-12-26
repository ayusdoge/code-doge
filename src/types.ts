export type Lang = 'en' | 'hi'
export type VizHint = { as?: 'bars' | 'array' | 'graph' | 'heap' | 'grid'; pointers?: string[]; current?: string; visited?: string; row?: string; col?: string; base?: 0 | 1 }
export type Viz = Record<string, VizHint>
export type Test = { call?: string; expect?: string; stdin?: string; stdout?: string }
export type Example = { title: string; note: string; code: string; stdin?: string; viz?: Viz }
export type Quiz = { q: string; code?: string; options: (string | number | boolean)[]; answer: number; why: string }
export type Problem = {
  id: string; title: string; level?: string; prompt: string; plain?: boolean; support?: string; starter: string
  tests: Test[]; hints?: string[]; solution: string; explanation?: string
}
export type Lesson = {
  id: string; stage: string; title: string; minutes: number; summary: string; en: string; hi: string
  examples: Example[]; mistakes: string[]; complexity?: { what: string; time: string; space: string }[]
  quiz: Quiz[]; exercises: Problem[]
  /** What goes in each part, by position, and by id for exercises. See parts.ts. */
  parts?: { title: string; ideas?: number[]; examples?: number[]; mistakes?: number[]; quiz?: number[]; exercises?: string[] }[]
}
export type LessonInfo = Pick<Lesson, 'id' | 'title' | 'summary' | 'minutes'> & { exercises: string[]; parts?: { title: string; minutes: number }[] }
export type Stage = { id: string; title: string; goal: string; lessons: LessonInfo[] }
export type PracticeItem = Omit<Problem, 'title'> & { topic: string; size: string }

/** Broken code to repair. `starter` holds the bug, `solution` the fix, `symptom` what goes wrong. */
export type Bug = Problem & { level: 'easy' | 'medium' | 'hard'; topic: string; symptom: string }
/** One small question a day. `code` is always shown. The answer is checked against real Python by the tests. */
export type DailyPuzzle = { id: string; title: string; question: string; code: string; options: string[]; answer: number; why: string }
/** A start quiz question. `stage` is the stage it proves you know. */
export type PlacementQuestion = Quiz & { stage: string }

export type PyError = { type: string; message: string; line: number | null; trace: string }
export type RunResult = { output: string; error: PyError | null }
export type TestResult = { ok: boolean; got: string; want: string; output: string; error: PyError | null }
/** ["p", repr] is a plain value and ["r", id] points into the heap. */
export type Val = ['p', string] | ['r', number]
export type Entry =
  | { t: 'list' | 'tuple' | 'deque' | 'set'; n: number; items: Val[] }
  | { t: 'dict'; n: number; pairs: [Val, Val][] }
  | { t: 'obj'; cls: string; attrs: [string, Val][] }
export type Heap = Record<string, Entry>
export type Frame = { name: string; line: number | null; vars: [string, Val][] }
export type Step = { line: number | null; event: 'line' | 'return' | 'end' | 'error'; frames: Frame[]; heap: Heap; out: number; ret?: Val }
export type TraceResult = { steps: Step[]; output: string; error: PyError | null }

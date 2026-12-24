import type { Exam } from './store'
import type { Lesson, Quiz, Stage } from './types'

type Rand = () => number
export type Question = { key: string; topic: string; lesson: string; title: string; quiz: Quiz }
export type Answer = number | null
export type Weak = { topic: string; right: number; total: number; lessons: { id: string; title: string }[] }

export const SIZES = [10, 20, 30]
/** Every lesson has at least this many quiz questions, so lengths can be offered before any lesson is loaded. A test guards it. */
export const PER_LESSON = 3

const shuffle = <T>(list: T[], rand: Rand) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** The first item of every list, then the second of every list, and so on. */
const takeTurns = <T>(lists: T[][]) =>
  Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat()

export const sizesFor = (stages: Stage[], topics: string[]) => {
  const lessons = stages.filter((s) => topics.includes(s.id)).reduce((n, s) => n + s.lessons.length, 0)
  return SIZES.filter((n) => n <= lessons * PER_LESSON)
}

/** Ids of the lessons to load: enough for `count` questions spread evenly over the topics. */
export function chooseLessons(stages: Stage[], topics: string[], count: number, rand: Rand) {
  const chosen = shuffle(stages.filter((s) => topics.includes(s.id)), rand).slice(0, count)
  return chosen.flatMap((s) => shuffle(s.lessons, rand).slice(0, Math.ceil(count / chosen.length)).map((l) => l.id))
}

const POINTS_AT_OTHERS = /\b(all|none|both|neither|either|any) of (them|these|those|the)\b|\b(above|below)\W*$/i
const NAMES_A_POSITION = /\b(first|second|third|fourth|last)\b[^.]{0,20}\b(options?|choices?|answers?)\b|\b(option|answer|choice) [A-D1-4]\b/i
/** "All of them" belongs at the end, and "the last option is wrong" in the why needs the written order. */
export const keepsOrder = (q: Quiz) => NAMES_A_POSITION.test(`${q.q} ${q.why}`) || q.options.some((o) => POINTS_AT_OTHERS.test(String(o)))

export function shuffleOptions(quiz: Quiz, rand: Rand): Quiz {
  if (keepsOrder(quiz)) return quiz
  const order = shuffle(quiz.options.map((_, i) => i), rand)
  return { ...quiz, options: order.map((i) => quiz.options[i]), answer: order.indexOf(quiz.answer) }
}

/** Takes turns between topics, and inside a topic between lessons. Questions in `seen` are used only when a topic has no others. */
export function buildExam(lessons: Lesson[], count: number, rand: Rand, seen: string[] = []): Question[] {
  const topics = shuffle([...new Set(lessons.map((l) => l.stage))], rand)
  return takeTurns(topics.map((topic) => {
    const mixed = takeTurns(shuffle(lessons.filter((l) => l.stage === topic), rand).map((l) => {
      const all = shuffle(l.quiz.map((quiz, i) => ({ key: `${l.id}#${i}`, topic, lesson: l.id, title: l.title, quiz })), rand)
      return [...all.filter((q) => !seen.includes(q.key)), ...all.filter((q) => seen.includes(q.key))]
    }))
    return [...mixed.filter((q) => !seen.includes(q.key)), ...mixed.filter((q) => seen.includes(q.key))]
  })).slice(0, count).map((q) => ({ ...q, quiz: shuffleOptions(q.quiz, rand) }))
}

export const isRight = (q: Question, a: Answer) => a === q.quiz.answer

export function score(questions: Question[], answers: Answer[]) {
  const topics: Exam['topics'] = {}
  questions.forEach((q, i) => {
    const t = (topics[q.topic] ??= { right: 0, total: 0 })
    t.total++
    if (isRight(q, answers[i])) t.right++
  })
  return topics
}

export const sum = (topics: Exam['topics']) =>
  Object.values(topics).reduce((a, t) => ({ right: a.right + t.right, total: a.total + t.total }), { right: 0, total: 0 })

/** Topics with a wrong or missing answer, weakest first, with the lessons those questions came from. */
export function weakSpots(questions: Question[], answers: Answer[]): Weak[] {
  const missed = questions.filter((q, i) => !isRight(q, answers[i]))
  return Object.entries(score(questions, answers)).filter(([, t]) => t.right < t.total)
    .map(([topic, t]) => ({ topic, ...t, lessons: [...new Map(missed.filter((q) => q.topic === topic).map((q) => [q.lesson, { id: q.lesson, title: q.title }])).values()] }))
    .sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total)
}

/** The newest earlier score for one topic. */
export const lastScore = (exams: Exam[], topic: string) => exams.findLast((e) => e.topics[topic])?.topics[topic]

const MINUTE = 60_000
/** When to say that time is running low: 5 minutes before the end, or 1 minute in an exam of under 10 minutes. */
export const warnAt = (limit: number) => (limit >= 10 * MINUTE ? 5 : 1) * MINUTE

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
export const inWords = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60)
  const part = (n: number, unit: string) => (n ? [`${n} ${unit}${n === 1 ? '' : 's'}`] : [])
  return [...part(m, 'minute'), ...part(s % 60, 'second')].join(' ') || '0 seconds'
}

import { useSyncExternalStore } from 'react'
import type { Lang } from './types'

export type Card = { box: number; due: string }
export type Exam = { date: string; topics: Record<string, { right: number; total: number }> }
export type Progress = {
  lang: Lang
  theme: 'light' | 'dark'
  sound: boolean
  last: string
  lessons: Record<string, string>
  solved: Record<string, string>
  code: Record<string, string>
  quiz: Record<string, Card>
  days: string[]
  /** Lesson the start quiz suggested. Earlier lessons stay open but are not pushed. */
  startAt: string
  /** Daily challenge results by date: was the answer right? */
  daily: Record<string, boolean>
  exams: Exam[]
}

/** The app's first name. Changing it would lose everyone's progress. */
const KEY = 'dryrun:v1'
export const empty = (): Progress => ({
  lang: 'en', theme: 'light', sound: true,
  last: '', lessons: {}, solved: {}, code: {}, quiz: {}, days: [],
  startAt: '', daily: {}, exams: [],
})

const isMap = (v: unknown, ok: (x: any) => boolean) =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(ok)
const isText = (x: unknown) => typeof x === 'string'

/** Accepts saved or imported data only if every part has the right shape. */
export function parseProgress(text: string): Progress | null {
  try {
    const { sync: _, ...saved } = JSON.parse(text)
    const p = { ...empty(), ...saved }
    const ok = ['en', 'hi'].includes(p.lang) && ['light', 'dark'].includes(p.theme) && typeof p.sound === 'boolean' && isText(p.last)
      && isMap(p.lessons, isText) && isMap(p.solved, isText) && isMap(p.code, isText)
      && isMap(p.quiz, (c) => Number.isInteger(c?.box) && isText(c?.due))
      && Array.isArray(p.days) && p.days.every(isText)
      && isText(p.startAt) && isMap(p.daily, (x) => typeof x === 'boolean')
      && Array.isArray(p.exams) && p.exams.every((e: any) => isText(e?.date) && isMap(e.topics, (t) => Number.isInteger(t?.right) && Number.isInteger(t?.total)))
    return ok ? p : null
  } catch {
    return null
  }
}

/** Which account this browser's progress belongs to, and what the account held when they last matched. */
export type Link = { uid: string; base: Progress }
function parseLink(text: string): Link | null {
  try {
    const { sync } = JSON.parse(text), base = sync && parseProgress(JSON.stringify(sync.base))
    return base && isText(sync.uid) ? { uid: sync.uid, base } : null
  } catch {
    return null
  }
}

const stored = localStorage.getItem(KEY) ?? '{}'
let state = parseProgress(stored) ?? empty()
let link = parseLink(stored)
let saveFailed = false
const listeners = new Set<() => void>()
export const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

/** Progress and its link are saved as one value. Saved apart, a tab could pair old progress with a newer link and look as if it had deleted things. */
export function replace(progress: Progress, nextLink: Link | null) {
  state = progress; link = nextLink
  try { localStorage.setItem(KEY, JSON.stringify(link ? { ...state, sync: link } : state)); saveFailed = false } catch { saveFailed = true }
  listeners.forEach((f) => f())
}
export const update = (change: Partial<Progress>) => replace({ ...state, ...change }, link)
// Another tab saved: take its version, or this tab would overwrite it.
addEventListener('storage', (e) => {
  const next = e.key === KEY && e.newValue && parseProgress(e.newValue)
  if (next) { state = next; link = parseLink(e.newValue!); listeners.forEach((f) => f()) }
})

export const getLink = () => link
export const get = () => state
export const useProgress = () => useSyncExternalStore(subscribe, get)
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)

export function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const studied = () => (state.days.includes(day()) ? state.days : [...state.days, day()])

export function streak(days: string[]) {
  const seen = new Set(days)
  let n = 0
  for (let i = seen.has(day()) ? 0 : -1; seen.has(day(i)); i--) n++
  return n
}

export const LESSON_POINTS = 20, SOLVE_POINTS = 10
export const points = (p: Progress) => Object.keys(p.lessons).length * LESSON_POINTS + Object.keys(p.solved).length * SOLVE_POINTS

export const setCode = (key: string, code: string) => update({ code: { ...state.code, [key]: code } })
export function clearCode(key: string) {
  const { [key]: _, ...code } = state.code
  update({ code })
}
export const markSolved = (key: string) => update({ solved: { ...state.solved, [key]: state.solved[key] ?? day() }, days: studied() })
export const finishLesson = (id: string) => update({ lessons: { ...state.lessons, [id]: state.lessons[id] ?? day() }, days: studied() })

export const saveDaily = (date: string, right: boolean) => update({ daily: { ...state.daily, [date]: state.daily[date] ?? right }, days: studied() })
export const saveExam = (exam: Exam) => update({ exams: [...state.exams, exam].slice(-50), days: studied() })

const GAPS = [1, 3, 7, 16, 35]
/** Leitner boxes: a right answer waits longer each time, a wrong one comes back tomorrow. */
export function answerQuiz(key: string, right: boolean) {
  const box = right ? Math.min((state.quiz[key]?.box ?? 0) + 1, GAPS.length - 1) : 0
  update({ quiz: { ...state.quiz, [key]: { box, due: day(GAPS[box]) } }, days: studied() })
}

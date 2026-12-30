import { useSyncExternalStore } from 'react'
import { coins, coinsIn, coverMissedDays, FREEZE, FREEZE_PRICE, freezes, ITEMS, MAX_FREEZES, owns, streakOf, tidyName, type Slot } from './coins.ts'
import { afterAnswer, withCounts } from './quests.ts'
import type { Lang } from './types'

export type Card = { box: number; due: string }
export type Exam = { date: string; topics: Record<string, { right: number; total: number }> }
export type Progress = {
  lang: Lang
  /** Only read, for people who chose dark before src/look.ts kept the colours for each device. */
  theme: 'light' | 'dark'
  sound: boolean
  last: string
  lessons: Record<string, string>
  /** Finished parts of lessons, such as `lists/2`, and when. */
  parts: Record<string, string>
  solved: Record<string, string>
  code: Record<string, string>
  quiz: Record<string, Card>
  days: string[]
  /** Lesson the start quiz suggested. Earlier lessons stay open but are not pushed. */
  startAt: string
  /** Daily challenge results by date: was the answer right? */
  daily: Record<string, boolean>
  exams: Exam[]
  /** The name friends see. Empty until the learner picks one. */
  name: string
  /** What Doge has on, by place: head, face or scarf. */
  wear: Record<string, string>
  /** Coins found in every opened chest, by what earned it, such as `lesson:lists`. */
  chests: Record<string, number>
  /** Everything bought. Clothes are filed under their own name, so two devices cannot pay twice. */
  buys: Record<string, { item: string; price: number; date: string }>
  /** Missed days that a streak freeze covered. */
  frozen: Record<string, boolean>
  /** How often something was done, for quests and collar tags: `DATE:run`, `ever:duels`. */
  counts: Record<string, number>
}

/** The app's first name. Changing it would lose everyone's progress. */
const KEY = 'dryrun:v1'
export const empty = (): Progress => ({
  lang: 'en', theme: 'light', sound: true,
  last: '', lessons: {}, parts: {}, solved: {}, code: {}, quiz: {}, days: [],
  startAt: '', daily: {}, exams: [],
  name: '', wear: {}, chests: {}, buys: {}, frozen: {}, counts: {},
})

const isMap = (v: unknown, ok: (x: any) => boolean) =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(ok)
const isText = (x: unknown) => typeof x === 'string'
const isCount = (x: unknown) => Number.isInteger(x) && (x as number) >= 0

/** Accepts saved or imported data only if every part has the right shape. */
export function parseProgress(text: string): Progress | null {
  try {
    const { sync: _, ...saved } = JSON.parse(text)
    const p = { ...empty(), ...saved }
    const ok = ['en', 'hi'].includes(p.lang) && ['light', 'dark'].includes(p.theme) && typeof p.sound === 'boolean' && isText(p.last)
      && isMap(p.lessons, isText) && isMap(p.parts, isText) && isMap(p.solved, isText) && isMap(p.code, isText)
      && isMap(p.quiz, (c) => Number.isInteger(c?.box) && isText(c?.due))
      && Array.isArray(p.days) && p.days.every(isText)
      && isText(p.startAt) && isMap(p.daily, (x) => typeof x === 'boolean')
      && Array.isArray(p.exams) && p.exams.every((e: any) => isText(e?.date) && isMap(e.topics, (t) => Number.isInteger(t?.right) && Number.isInteger(t?.total)))
      && isText(p.name) && isMap(p.wear, isText) && isMap(p.chests, isCount) && isMap(p.counts, isCount) && isMap(p.frozen, (x) => typeof x === 'boolean')
      && isMap(p.buys, (b) => isText(b?.item) && isCount(b?.price) && isText(b?.date))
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
/** Today counts as learned. Freezes go first, or today would hide the gap they should cover. */
const studied = () => ({ days: state.days.includes(day()) ? state.days : [...state.days, day()], frozen: coverMissedDays(state, day()) })
export const streak = (p: Progress) => streakOf(p, day())
/** Uses a freeze as soon as the app is opened after a missed day. */
export function applyFreezes() {
  const frozen = coverMissedDays(state, day())
  if (frozen !== state.frozen) update({ frozen })
}

/** Opens chests and gives the coins that were inside. */
export function openChests(keys: string[]) {
  const found = keys.filter((k) => !(k in state.chests)).map((k) => [k, coinsIn(k)] as const)
  if (found.length) update({ chests: { ...state.chests, ...Object.fromEntries(found) } })
  return found.reduce((n, [, c]) => n + c, 0)
}
/** A code fills one chest, filed under the code's id. Gives false if it was used before, on this or another device. */
export function redeem({ id, coins }: { id: string; coins: number }) {
  const key = `code:${id}`
  if (key in state.chests) return false
  update({ chests: { ...state.chests, [key]: coins } })
  return true
}
export function buyFreeze() {
  if (coins(state) < FREEZE_PRICE || freezes(state) >= MAX_FREEZES) return false
  update({ buys: { ...state.buys, [`${FREEZE}:${Date.now()}`]: { item: FREEZE, price: FREEZE_PRICE, date: day() } } })
  return true
}
export function buyItem(id: string) {
  const item = ITEMS.find((x) => x.id === id)
  if (!item || owns(state, id) || coins(state) < item.price) return false
  update({ buys: { ...state.buys, [id]: { item: id, price: item.price, date: day() } }, wear: { ...state.wear, [item.slot]: id } })
  return true
}
export function putOn(slot: Slot, id: string) {
  const { [slot]: _, ...rest } = state.wear
  update({ wear: id ? { ...rest, [slot]: id } : rest })
}
export const setName = (name: string) => update({ name: tidyName(name) })

/** Something done today that a quest may ask for. */
export function count(kind: 'run' | 'watch') {
  const key = `${day()}:${kind}`
  update({ counts: withCounts(state.counts, day(), { [key]: (state.counts[key] ?? 0) + 1 }) })
}
export const countAnswer = (right: boolean) => update({ counts: afterAnswer(state.counts, day(), right) })
export const winDuel = () => update({ counts: { ...state.counts, 'ever:duels': (state.counts['ever:duels'] ?? 0) + 1 } })

export const setCode = (key: string, code: string) => update({ code: { ...state.code, [key]: code } })
export function clearCode(key: string) {
  const { [key]: _, ...code } = state.code
  update({ code })
}
export const markSolved = (key: string) => update({ solved: { ...state.solved, [key]: state.solved[key] ?? day() }, ...studied() })
export const finishLesson = (id: string) => update({ lessons: { ...state.lessons, [id]: state.lessons[id] ?? day() }, ...studied() })
export const finishPart = (id: string, n: number) => { const key = `${id}/${n}`; update({ parts: { ...state.parts, [key]: state.parts[key] ?? day() }, ...studied() }) }

export const saveDaily = (date: string, right: boolean) => update({ daily: { ...state.daily, [date]: state.daily[date] ?? right }, ...studied() })
export const saveExam = (exam: Exam) => update({ exams: [...state.exams, exam].slice(-50), ...studied() })

const GAPS = [1, 3, 7, 16, 35]
/** Leitner boxes: a right answer waits longer each time, a wrong one comes back tomorrow. */
export function answerQuiz(key: string, right: boolean) {
  const box = right ? Math.min((state.quiz[key]?.box ?? 0) + 1, GAPS.length - 1) : 0
  update({ quiz: { ...state.quiz, [key]: { box, due: day(GAPS[box]) } }, ...studied() })
}

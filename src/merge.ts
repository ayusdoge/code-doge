import type { Card, Exam, Progress } from './store'

/** Equal content, whatever order the keys are in. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const x = Object.entries(a), y = b as Record<string, unknown>
  return x.length === Object.keys(b).length && x.every(([k, v]) => Object.hasOwn(y, k) && same(v, y[k]))
}

/** Only one side changed: take that side. Both changed: let `both` decide. */
const pick = <T>(base: T, here: T, there: T, both: (here: T, there: T) => T) =>
  same(here, base) ? there : same(there, base) || same(here, there) ? here : both(here, there)

function mergeMap<T>(base: Record<string, T>, here: Record<string, T>, there: Record<string, T>, both: (here: T, there: T, key: string) => T) {
  const out: [string, T][] = []
  for (const k of new Set([...Object.keys(there), ...Object.keys(here)])) {
    // Changed on one side and removed on the other: keep the work.
    const v = pick<T | undefined>(base[k], here[k], there[k], (h, t) => (h === undefined ? t : t === undefined ? h : both(h, t, k)))
    if (v !== undefined) out.push([k, v])
  }
  return Object.fromEntries(out)
}

const asMap = (list: string[]) => Object.fromEntries(list.map((x) => [x, true]))
const earlier = (a: string, b: string) => (a < b ? a : b)

/** Joins the progress on this device with the copy in the account.
    `base` is what both held the last time they matched. It shows which side changed something,
    so "Start over" on one device is not undone by the other. For a first sign-in, `base` is empty progress and nothing is removed. */
export function mergeProgress(base: Progress, here: Progress, there: Progress): Progress {
  const one = <K extends 'lang' | 'theme' | 'sound' | 'last' | 'startAt' | 'name' | 'wear'>(k: K) => pick(base[k], here[k], there[k], (h) => h)
  const has = (list: Exam[], e: Exam) => list.some((x) => same(x, e))
  const exams = [
    ...there.exams.filter((e) => has(here.exams, e) || !has(base.exams, e)),
    ...here.exams.filter((e) => !has(there.exams, e) && !has(base.exams, e)),
  ]
  return {
    ...there, ...here,
    lang: one('lang'), theme: one('theme'), sound: one('sound'), last: one('last'), startAt: one('startAt'),
    lessons: mergeMap(base.lessons, here.lessons, there.lessons, earlier),
    parts: mergeMap(base.parts, here.parts, there.parts, earlier),
    solved: mergeMap(base.solved, here.solved, there.solved, earlier),
    // Two versions of one program: a solved one wins, otherwise the one on this screen.
    code: mergeMap(base.code, here.code, there.code, (h, t, k) => (there.solved[k] && !here.solved[k] ? t : h)),
    // The sooner date only means revising once more than needed.
    quiz: mergeMap<Card>(base.quiz, here.quiz, there.quiz, (h, t) => (h.due <= t.due ? h : t)),
    days: Object.keys(mergeMap(asMap(base.days), asMap(here.days), asMap(there.days), (h) => h)).sort(),
    // The first answer of the day is the one that counts.
    daily: mergeMap(base.daily, here.daily, there.daily, (_, t) => t),
    name: one('name'), wear: one('wear'),
    chests: mergeMap(base.chests, here.chests, there.chests, (h, t) => Math.max(h, t)),
    counts: mergeMap(base.counts, here.counts, there.counts, (h, t) => Math.max(h, t)),
    // The same thing bought on both devices is paid for once.
    buys: mergeMap(base.buys, here.buys, there.buys, (_, t) => t),
    frozen: mergeMap(base.frozen, here.frozen, there.frozen, (h) => h),
    exams: exams.sort((a, b) => a.date.localeCompare(b.date)).slice(-50),
  }
}

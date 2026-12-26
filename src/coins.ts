import { ALL_COINS, QUEST_COINS, questChests } from './quests.ts'
import type { Progress } from './store'

/** Doge coins, chests, the shop and streak freezes. Nothing here touches the browser, so the tests can run it.
    Coins are never stored as a number. They are what the opened chests held, minus what was bought.
    Two devices can then join their progress without losing or doubling coins. */

const DAY = 86_400_000
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)

export type Slot = 'head' | 'face' | 'scarf'
export type Item = { id: string; slot: Slot; name: string; price: number }
export const ITEMS: Item[] = [
  { id: 'scarf-leaf', slot: 'scarf', name: 'Leaf bandana', price: 60 },
  { id: 'scarf-night', slot: 'scarf', name: 'Midnight bandana', price: 60 },
  { id: 'party', slot: 'head', name: 'Party hat', price: 80 },
  { id: 'glasses', slot: 'face', name: 'Study glasses', price: 90 },
  { id: 'shades', slot: 'face', name: 'Much cool shades', price: 120 },
  { id: 'scarf-gold', slot: 'scarf', name: 'Gold bandana', price: 150 },
  { id: 'headphones', slot: 'head', name: 'Headphones', price: 180 },
  { id: 'graduate', slot: 'head', name: 'Graduation cap', price: 250 },
  { id: 'crown', slot: 'head', name: 'Crown', price: 400 },
  { id: 'helmet', slot: 'head', name: 'Moon helmet', price: 600 },
]
export const FREEZE = 'freeze', FREEZE_PRICE = 100, MAX_FREEZES = 2

/** The same chest holds the same coins on every device: 15 to 35 for a lesson, and one in eight is a lucky 60. */
export function coinsIn(key: string) {
  if (key.startsWith('stage:')) return 100
  if (key.startsWith('daily:')) return 10
  if (key.startsWith('quest:')) return QUEST_COINS
  if (key.startsWith('quests:')) return ALL_COINS
  let n = 2166136261
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0
  n = (n ^ (n >>> 15)) >>> 0
  return n % 8 === 0 ? 60 : 15 + ((n >>> 3) % 21)
}

type Stages = { id: string; lessons: { id: string }[] }[]
/** Chests that were earned and not opened yet. Lessons finished before chests existed count too.
    With `today`, finished quests are looked at as well. */
export function unopened(p: Progress, stages: Stages, today?: string) {
  const earned = [
    ...stages.flatMap((s) => s.lessons).filter((l) => p.lessons[l.id]).map((l) => `lesson:${l.id}`),
    ...stages.filter((s) => s.lessons.length && s.lessons.every((l) => p.lessons[l.id])).map((s) => `stage:${s.id}`),
    ...Object.keys(p.daily).map((d) => `daily:${d}`),
    ...(today ? questChests(p, today, stages) : []),
  ]
  return earned.filter((k) => !(k in p.chests))
}

const total = (list: number[]) => list.reduce((a, b) => a + b, 0)
/** Never below zero: two offline devices could each spend the same coins. */
export const coins = (p: Progress) => Math.max(0, total(Object.values(p.chests)) - total(Object.values(p.buys).map((b) => b.price)))
export const owns = (p: Progress, id: string) => id in p.buys

/** Freezes that are left, oldest first, as the dates they were bought.
    A day counts as used only if it was really missed: another device may have learned on it. */
function freezeDates(p: Progress) {
  const used = Object.keys(p.frozen).filter((d) => !p.days.includes(d)).length
  return Object.values(p.buys).filter((b) => b.item === FREEZE).map((b) => b.date).sort().slice(used)
}
export const freezes = (p: Progress) => freezeDates(p).length

/** Uses freezes for the days missed since the last one that counts. All of them or none, so a lost streak does not also eat freezes. */
export function coverMissedDays(p: Progress, today: string): Progress['frozen'] {
  const last = [...p.days, ...Object.keys(p.frozen)].filter((d) => d <= today).sort().at(-1)
  if (!last) return p.frozen
  const missed = Array.from({ length: Math.min(MAX_FREEZES + 1, Math.max(0, daysBetween(last, today) - 1)) }, (_, i) => addDays(last, i + 1))
  const have = freezeDates(p)
  // A freeze cannot save a day that was over before it was bought.
  if (!missed.length || !missed.every((d, i) => have[i] !== undefined && have[i] <= d)) return p.frozen
  return { ...p.frozen, ...Object.fromEntries(missed.map((d) => [d, true])) }
}

/** Days learned in a row. A frozen day keeps the streak alive without adding to it, and today can still be done. */
export function streakOf(p: Pick<Progress, 'days' | 'frozen'>, today: string) {
  const learned = new Set(p.days)
  let n = 0
  for (let d = learned.has(today) ? today : addDays(today, -1); learned.has(d) || p.frozen[d]; d = addDays(d, -1)) if (learned.has(d)) n++
  return n
}

const monday = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7))
export const LESSON_POINTS = 20, SOLVE_POINTS = 10, PART_POINTS = 5
const pointsSince = (p: Progress, from: string) => {
  const since = (dates: Record<string, string>) => Object.values(dates).filter((d) => d >= from).length
  return since(p.lessons) * LESSON_POINTS + since(p.solved) * SOLVE_POINTS + since(p.parts) * PART_POINTS
}
export const points = (p: Progress) => pointsSince(p, '')

/** What friends can see, and nothing else. firestore.rules refuses any other field. */
export type Card = {
  name: string; wear: Record<string, string>; xp: number; streak: number
  /** The last day that keeps the streak alive, and the freezes that could still cover days after it. */
  until: string; freezes: number
  lessons: number; last: string; since: string
  week: string; weekXp: number; days: string[]
}
export function cardOf(p: Progress, name: string, today: string): Card {
  const from = addDays(today, -6), week = monday(today)
  return {
    name, wear: p.wear, xp: points(p), streak: streakOf(p, today),
    until: [...p.days, ...Object.keys(p.frozen)].sort().at(-1) ?? '', freezes: freezes(p),
    lessons: Object.keys(p.lessons).length,
    last: Object.entries(p.lessons).sort((a, b) => a[1].localeCompare(b[1])).at(-1)?.[0] ?? '', since: [...p.days].sort()[0] ?? '',
    week, weekXp: pointsSince(p, week), days: p.days.filter((d) => d >= from && d <= today).sort(),
  }
}
/** A card is as old as the friend's last visit, so parts of it can have run out since. */
export const streakNow = (c: Card, today: string) => (c.until && daysBetween(c.until, today) - 1 <= c.freezes ? c.streak : 0)
export const weekXpNow = (c: Card, today: string) => (c.week === monday(today) ? c.weekXp : 0)

export const NAME_MAX = 24
/** Characters nobody can see, or that turn the text around them backwards. Someone could use them to pass for another person. */
const HIDDEN = /[\0-\x08\x0e-\x1f\x7f-\x9f\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g
/** Cut by whole characters, so an emoji is never left in halves. */
export const tidyName = (name: string) => [...name.replace(HIDDEN, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim()

/** A friend's card comes from their browser, so every part is checked again before it reaches the page. */
export function readCard(data: Record<string, unknown>): Card {
  const text = (v: unknown, most: number) => (typeof v === 'string' ? v.slice(0, most) : '')
  const count = (v: unknown, most = 10_000_000) => (Number.isInteger(v) ? Math.min(most, Math.max(0, v as number)) : 0)
  const wear = data.wear && typeof data.wear === 'object' ? Object.entries(data.wear).filter(([, v]) => typeof v === 'string') : []
  return {
    name: tidyName(text(data.name, 100)) || 'A friend', wear: Object.fromEntries(wear), xp: count(data.xp), streak: count(data.streak),
    until: text(data.until, 10), freezes: count(data.freezes, MAX_FREEZES), lessons: count(data.lessons), last: text(data.last, 80), since: text(data.since, 10),
    week: text(data.week, 10), weekXp: count(data.weekXp), days: Array.isArray(data.days) ? data.days.slice(0, 7).map((d) => text(d, 10)) : [],
  }
}

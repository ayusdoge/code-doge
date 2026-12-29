import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, cardOf, coins, coinsIn, coverMissedDays, freezes, ITEMS, streakNow, streakOf, tidyName, unopened } from '../src/coins.ts'
import { CODES, findCode, hashCode } from '../src/codes.ts'
import { dogeOf } from '../src/components/dogeDrawing.ts'
import { mergeProgress, same } from '../src/merge.ts'

let saved = null
globalThis.localStorage = { getItem: () => saved, setItem: (_, v) => { saved = v } }
globalThis.addEventListener ??= () => {}
const store = await import('../src/store.ts')
const { empty, parseProgress } = store
const make = (change) => ({ ...empty(), ...change })
const freeze = (date) => ({ item: 'freeze', price: 100, date })
const T = '2026-12-20', d = (n) => addDays(T, n)

test('a chest always holds the same coins, within the promised range', () => {
  const all = Array.from({ length: 400 }, (_, i) => coinsIn(`lesson:lesson-${i}`))
  assert.ok(all.every((n) => n === 60 || (n >= 15 && n <= 35)))
  const lucky = all.filter((n) => n === 60).length
  assert.ok(lucky > 25 && lucky < 80, `${lucky} lucky chests of 400`)
  assert.equal(coinsIn('lesson:a'), coinsIn('lesson:a'))
})

test('finished lessons, whole stages and daily puzzles each earn one chest', () => {
  const stages = [{ id: 's', lessons: [{ id: 'a' }, { id: 'b' }] }, { id: 't', lessons: [{ id: 'c' }] }]
  const p = make({ lessons: { a: T, b: T }, daily: { [T]: false }, chests: { 'lesson:a': 20 } })
  assert.deepEqual(unopened(p, stages), ['lesson:b', 'stage:s', `daily:${T}`])
})

test('a freeze keeps the streak over a missed day, once', () => {
  const p = make({ days: [d(-3), d(-2)], buys: { 'freeze:1': freeze(d(-2)) } })
  assert.equal(streakOf(p, T), 0)
  const after = { ...p, frozen: coverMissedDays(p, T) }
  assert.deepEqual(after.frozen, { [d(-1)]: true })
  assert.equal(streakOf(after, T), 2, 'the frozen day does not add to the streak')
  assert.equal(freezes(after), 0)
  assert.equal(coverMissedDays(after, T), after.frozen, 'asking again changes nothing')
  assert.equal(streakOf({ ...after, days: [...after.days, T] }, T), 3)
})

test('freezes are not wasted, and cannot be bought after the fact', () => {
  const one = make({ days: [d(-3)], buys: { 'freeze:1': freeze(d(-3)) } })
  assert.equal(coverMissedDays(one, T), one.frozen, 'two missed days need two freezes')
  const two = make({ days: [d(-3)], buys: { 'freeze:1': freeze(d(-3)), 'freeze:2': freeze(d(-3)) } })
  assert.deepEqual(Object.keys(coverMissedDays(two, T)), [d(-2), d(-1)])
  const late = make({ days: [d(-2)], buys: { 'freeze:1': freeze(T) } })
  assert.equal(coverMissedDays(late, T), late.frozen)
  assert.equal(coverMissedDays(make({ days: [d(-1)], buys: one.buys }), T) && freezes(make({ days: [d(-1)], buys: one.buys })), 1)
  assert.deepEqual(coverMissedDays(make({ buys: one.buys }), T), {}, 'nothing to save before the first day')
})

test('a freeze comes back when another device learned on that day', () => {
  const base = make({ days: [d(-2)], buys: { 'freeze:1': freeze(d(-2)) } })
  const phone = { ...base, frozen: coverMissedDays(base, T) }, laptop = { ...base, days: [d(-2), d(-1)] }
  const m = mergeProgress(base, phone, laptop)
  assert.equal(freezes(m), 1)
  assert.equal(streakOf(m, T), 2)
})

test('two devices join coins and shopping without losing or doubling', () => {
  const base = make({ chests: { 'lesson:a': 60, 'lesson:b': 60 } })
  const party = { item: 'party', price: 80, date: T }
  const here = make({ chests: { ...base.chests, 'lesson:c': 20 }, buys: { party }, wear: { head: 'party' }, name: 'Ayush' })
  const there = make({ chests: { ...base.chests, 'lesson:d': 30 }, buys: { party } })
  const m = mergeProgress(base, here, there)
  assert.equal(coins(m), 170 - 80)
  assert.deepEqual([m.wear, m.name], [{ head: 'party' }, 'Ayush'])
  assert.ok(same(mergeProgress(m, m, m), m))
  assert.ok(parseProgress(JSON.stringify(m)))
  const over = mergeProgress(empty(), make({ chests: { 'lesson:a': 60 }, buys: { x: { item: 'x', price: 60, date: T } } }), make({ chests: { 'lesson:a': 60 }, buys: { y: { item: 'y', price: 60, date: T } } }))
  assert.equal(coins(over), 0, 'never below zero')
})

test('progress from before coins still opens, and broken purchases are refused', () => {
  const { name, wear, chests, buys, frozen, ...old } = make({ lessons: { a: T } })
  assert.deepEqual(parseProgress(JSON.stringify(old)).chests, {})
  assert.equal(parseProgress(JSON.stringify(make({ chests: { a: -5 } }))), null)
  assert.equal(parseProgress(JSON.stringify(make({ buys: { a: 1 } }))), null)
})

test('the shop refuses what cannot be paid for or is already owned', () => {
  store.replace(make({}), null)
  assert.equal(store.buyItem('party'), false)
  assert.equal(store.buyFreeze(), false)
  store.replace(make({ chests: { x: 100, y: 100, z: 100, w: 180 } }), null)
  assert.equal(store.buyItem('party'), true)
  assert.equal(store.get().wear.head, 'party')
  assert.equal(store.buyItem('party'), false)
  assert.equal(store.buyItem('__proto__'), false)
  assert.equal(coins(store.get()), 400)
  store.replace({ ...store.get(), buys: { ...store.get().buys, 'freeze:1': freeze(store.day()), 'freeze:2': freeze(store.day()) } }, null)
  assert.equal(store.buyFreeze(), false, 'two is the most')
  const first = store.openChests(['lesson:a', 'lesson:a2'])
  assert.ok(first >= 30)
  assert.equal(store.openChests(['lesson:a']), 0, 'a chest opens once')
})

test('learning after a missed day uses the freeze first', () => {
  const y = store.day(-1), before = store.day(-2)
  store.replace(make({ days: [before], buys: { 'freeze:1': freeze(before) } }), null)
  store.finishLesson('a')
  assert.deepEqual(store.get().frozen, { [y]: true })
  assert.equal(store.streak(store.get()), 2)
})

test('a friend card holds only what friends may see, and its streak runs out', () => {
  const p = make({ days: [d(-1), T], lessons: { a: d(-1), b: T }, solved: { x: T }, code: { x: 'secret' }, quiz: { q: { box: 1, due: T } } })
  const c = cardOf(p, 'Ayush', T)
  assert.deepEqual(Object.keys(c).sort(), ['days', 'freezes', 'last', 'lessons', 'name', 'since', 'streak', 'until', 'wear', 'week', 'weekXp', 'xp'])
  assert.deepEqual([c.xp, c.streak, c.last, c.weekXp], [50, 2, 'b', 50])
  assert.deepEqual([streakNow(c, T), streakNow(c, d(1)), streakNow(c, d(2))], [2, 2, 0])
  assert.equal(streakNow({ ...c, freezes: 1 }, d(2)), 2)
})

test('names are tidied without breaking an emoji', () => {
  assert.equal(tidyName('  Ayush   R  '), 'Ayush R')
  assert.equal([...tidyName('🐕'.repeat(30))].length, 24)
})

test('every item in the shop is drawn, and an unknown one draws nothing', () => {
  for (const i of ITEMS) assert.notEqual(dogeOf('happy', { [i.slot]: i.id }), dogeOf('happy'), i.id)
  assert.equal(dogeOf('happy', { head: '<script>', face: 'constructor', scarf: 'x' }), dogeOf('happy'))
})

test('a redeem code is found however it is typed, and pays each person once', async () => {
  const list = [{ id: 'try', coins: 1000, hash: await hashCode('DOGE-TEST-CODE') }]
  assert.equal((await findCode(' doge test-code ', list))?.id, 'try')
  assert.equal(await findCode('DOGE-TEST-CODF', list), undefined)
  assert.equal(await findCode(' - ', list), undefined)
  store.replace(make({}), null)
  assert.equal(store.redeem(list[0]), true)
  assert.equal(store.redeem(list[0]), false)
  assert.equal(coins(store.get()), 1000)
  assert.ok(parseProgress(JSON.stringify(store.get())))
  assert.equal(coins(mergeProgress(empty(), store.get(), store.get())), 1000, 'used on two devices, paid once')
})

test('the list of codes is sound', () => {
  assert.equal(new Set(CODES.map((c) => c.id)).size, CODES.length)
  for (const c of CODES) assert.ok(Number.isInteger(c.coins) && c.coins > 0 && /^[0-9a-f]{64}$/.test(c.hash), c.id)
})

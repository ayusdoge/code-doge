import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

globalThis.localStorage ??= { getItem: () => null, setItem: () => {} }
globalThis.addEventListener ??= () => {}
const store = await import('../src/store.ts')
const { badges, bestStreak, has } = await import('../src/badges.ts')
const { decodeDuel, encodeDuel, winner } = await import('../src/challenge.ts')
const { addDays, coinsIn, unopened } = await import('../src/coins.ts')
const { mergeProgress } = await import('../src/merge.ts')
const { afterAnswer, questsOn, withCounts } = await import('../src/quests.ts')

const T = '2026-12-26', Y = '2026-12-25'
const stages = [{ id: 's', lessons: [{ id: 'a' }, { id: 'b' }] }]
const make = (p = {}) => ({ ...store.empty(), ...p })
const everything = (d) => make({ lessons: { a: d, b: d }, solved: { x: d }, daily: { [d]: false }, counts: { [`${d}:right`]: 9, [`${d}:best`]: 4, [`${d}:run`]: 3, [`${d}:watch`]: 1 } })

test('there are three different quests every day, and all can be done', () => {
  const seen = new Set()
  for (let i = 0; i < 60; i++) {
    const date = addDays(T, i), quests = questsOn(everything(date), date, stages)
    assert.equal(new Set(quests.map((q) => q.id)).size, 3)
    assert.ok(quests.every((q) => q.now === q.target), date)
    assert.ok(questsOn(make(), date, stages).every((q) => q.now === 0))
    quests.forEach((q) => seen.add(q.id))
  }
  assert.equal(seen.size, 7, 'every kind has its turn')
})

test('nobody is asked for a lesson when none are left', () => {
  const p = make({ lessons: { a: Y, b: Y } })
  for (let i = 0; i < 6; i++) assert.ok(!questsOn(p, addDays(T, i), stages).some((q) => q.id === 'lesson'))
})

test('finished quests give chests today and tomorrow, and each opens once', () => {
  const keys = (p, today) => unopened(p, [], today).filter((k) => k.startsWith('quest'))
  const p = everything(T), found = keys(p, T)
  assert.equal(found.length, 4)
  assert.equal(found.reduce((n, k) => n + coinsIn(k), 0), 50)
  assert.deepEqual(keys(p, addDays(T, 1)), found)
  assert.deepEqual(keys(p, addDays(T, 2)), [])
  assert.deepEqual(keys({ ...p, chests: Object.fromEntries(found.map((k) => [k, 10])) }, T), [])
})

test('answers are counted, a wrong one ends the run, and old days are dropped', () => {
  let c = { '2026-12-01:right': 5, 'ever:duels': 2, [`${Y}:run`]: 1 }
  for (const right of [true, true, false, true]) c = afterAnswer(c, T, right)
  assert.deepEqual(c, { 'ever:duels': 2, [`${Y}:run`]: 1, [`${T}:right`]: 3, [`${T}:now`]: 1, [`${T}:best`]: 2 })
  assert.deepEqual(withCounts({}, T, { [`${T}:run`]: 1 }), { [`${T}:run`]: 1 })
})

test('counts survive saving and joining two devices, and bad ones are refused', () => {
  const p = make({ counts: { [`${T}:run`]: 2 } })
  assert.deepEqual(store.parseProgress(JSON.stringify(p)).counts, p.counts)
  assert.equal(store.parseProgress(JSON.stringify({ ...p, counts: { x: -1 } })), null)
  const { counts, ...old } = p
  assert.deepEqual(store.parseProgress(JSON.stringify(old)).counts, {})
  const there = make({ counts: { [`${T}:run`]: 3, [`${T}:watch`]: 1 } })
  assert.deepEqual(mergeProgress(make(), p, there).counts, { [`${T}:run`]: 3, [`${T}:watch`]: 1 })
})

test('collar tags stay when a streak ends', () => {
  const run = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i))
  assert.equal(bestStreak({ days: [], frozen: {} }), 0)
  assert.equal(bestStreak({ days: [...run('2026-01-01', 7), T], frozen: {} }), 7)
  assert.equal(bestStreak({ days: [...run('2026-01-01', 3), ...run('2026-01-05', 4)], frozen: { '2026-01-04': true } }), 7)
  const won = badges(make({ days: run('2026-01-01', 7), lessons: { a: T, b: T }, solved: { 'bug/1': T } }), stages).filter(has).map((b) => b.id)
  assert.deepEqual(won, ['first', 'half', 'every', 'stage', 'days3', 'days7'])
  assert.equal(badges(make(), stages).filter(has).length, 0)
  assert.equal(new Set(badges(make(), stages).map((b) => b.id)).size, 16)
})

const duel = { keys: ['a#0', 'b#1', 'c#2', 'd-e#3', 'f_g#10'], from: { name: 'आयुष 🐕', right: 4, seconds: 48 } }
test('a challenge survives its link', () => {
  assert.deepEqual(decodeDuel(encodeDuel(duel)), duel)
  const back = { ...duel, reply: { name: 'Riya', right: 5, seconds: 60 } }
  assert.deepEqual(decodeDuel(encodeDuel(back)), back)
  assert.match(encodeDuel(back), /^[\w-]+$/)
})
test('a broken or made-up challenge is refused', () => {
  const bad = (change) => assert.throws(() => decodeDuel(encodeDuel({ ...duel, ...change })))
  bad({ keys: duel.keys.slice(1) })
  bad({ keys: ['a#0', 'a#0', 'b#1', 'c#1', 'd#1'] })
  bad({ keys: ['../x#0', 'b#1', 'c#2', 'd#3', 'e#0'] })
  bad({ from: { name: 'x', right: 6, seconds: 1 } })
  bad({ from: { name: 'x', right: 1.5, seconds: 1 } })
  bad({ from: { name: 'x', right: 1, seconds: -1 } })
  bad({ from: { name: 5, right: 1, seconds: 1 } })
  for (const text of ['', '1', '2abc', '1%%%', '1' + 'a'.repeat(3000)]) assert.throws(() => decodeDuel(text))
  assert.equal(decodeDuel(encodeDuel({ ...duel, from: { name: 'x'.repeat(99), right: 1, seconds: 1 } })).from.name.length, 24)
})
test('more right answers win, then the faster one', () => {
  const s = (right, seconds) => ({ name: '', right, seconds })
  assert.equal(winner(s(5, 90), s(4, 10)), 'a')
  assert.equal(winner(s(4, 90), s(4, 10)), 'b')
  assert.equal(winner(s(4, 10), s(4, 10)), 'both')
})
test('every lesson address fits in a challenge link', () => {
  for (const s of JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url)))) for (const l of s.lessons) assert.match(l.id, /^[\w-]{1,60}$/)
})

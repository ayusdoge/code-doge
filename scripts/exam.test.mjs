import { test } from 'node:test'
import assert from 'node:assert/strict'
import { curriculum, exists, read } from './content.mjs'
import { buildExam, chooseLessons, clock, inWords, keepsOrder, lastScore, PER_LESSON, score, shuffleOptions, SIZES, sizesFor, sum, warnAt, weakSpots } from '../src/exam.ts'

// Small seeded generator, so a failure can be repeated.
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}
const lessons = new Map()
const stages = curriculum.map((s) => ({ ...s, lessons: s.lessons.filter((l) => exists(`${s.id}/${l}`)).map((id) => {
  const l = { ...read(`${s.id}/${id}.yaml`), id, stage: s.id }
  lessons.set(id, l)
  return l
}) }))
const ids = stages.map((s) => s.id)
const make = (topics, count, rand, seen) => buildExam(chooseLessons(stages, topics, count, rand).map((id) => lessons.get(id)), count, rand, seen)
const spread = (list) => {
  const n = new Map()
  for (const x of list) n.set(x, (n.get(x) ?? 0) + 1)
  return Math.max(...n.values()) - Math.min(...n.values())
}

test('exam: every lesson has enough questions, so an offered length is always reached', () => {
  for (const l of lessons.values()) assert.ok(l.quiz.length >= PER_LESSON, l.id)
  for (let seed = 0; seed < 60; seed++) {
    const rand = seeded(seed)
    const topics = ids.filter(() => rand() < 0.3)
    if (!topics.length) topics.push(ids[seed % ids.length])
    for (const count of sizesFor(stages, topics)) assert.equal(make(topics, count, rand).length, count, `${topics} ${count}`)
  }
  for (const id of ids) assert.ok(sizesFor(stages, [id]).includes(10), id)
  assert.deepEqual(sizesFor(stages, []), [])
  assert.deepEqual(sizesFor(stages, ids), SIZES)
})

test('exam: questions do not repeat and are spread over topics and lessons', () => {
  for (let seed = 0; seed < 60; seed++) {
    const rand = seeded(seed)
    const three = [0, 4, 9].map((i) => ids[(i + seed) % ids.length])
    const qs = make(three, 20, rand)
    assert.equal(new Set(qs.map((q) => q.key)).size, 20)
    assert.equal(new Set(qs.map((q) => q.topic)).size, 3)
    assert.ok(spread(qs.map((q) => q.topic)) <= 1)
    for (const t of three) assert.ok(spread(qs.filter((q) => q.topic === t).map((q) => q.lesson)) <= 1)
    assert.equal(new Set(make(ids, 10, rand).map((q) => q.topic)).size, 10)
  }
})

test('exam: shuffling keeps the right answer', () => {
  let moved = 0
  const rand = seeded(1)
  for (const l of lessons.values()) for (const quiz of l.quiz) {
    const s = shuffleOptions(quiz, rand)
    assert.equal(s.options[s.answer], quiz.options[quiz.answer])
    assert.deepEqual([...s.options].sort(), [...quiz.options].sort())
    if (s.answer !== quiz.answer) moved++
  }
  assert.ok(moved > 100)
})

test('exam: options that depend on order stay put', () => {
  const quiz = { q: 'Which?', options: ['A', 'B', 'C'], answer: 0, why: 'A is right.' }
  assert.ok(!keepsOrder(quiz))
  for (const o of ['All of the above', 'None of them', 'Both of these', 'None of the above.']) assert.ok(keepsOrder({ ...quiz, options: ['A', 'B', o] }), o)
  assert.ok(keepsOrder({ ...quiz, why: 'The third option gives a list.' }))
  assert.ok(keepsOrder({ ...quiz, why: 'The first two options are too slow.' }))
  // Any real explanation that names an option by its place must be caught.
  for (const l of lessons.values()) for (const q of l.quiz)
    if (/\b(first|second|third|fourth|last) (option|answer|choice)/i.test(q.why)) assert.ok(keepsOrder(q), `${l.id}: ${q.why}`)
})

test('exam: weak spot practice prefers questions not just seen', () => {
  for (const id of ids) {
    const rand = seeded(7)
    const seen = make([id], 10, rand).map((q) => q.key)
    const pool = chooseLessons(stages, [id], 10, rand).map((x) => lessons.get(x))
    const fresh = pool.flatMap((l) => l.quiz.map((_, i) => `${l.id}#${i}`)).filter((k) => !seen.includes(k)).length
    const next = buildExam(pool, 10, rand, seen)
    assert.equal(next.length, 10)
    assert.equal(next.filter((q) => !seen.includes(q.key)).length, Math.min(10, fresh), id)
  }
})

test('exam: scores and weak spots', () => {
  const q = (topic, lesson, n) => ({ key: `${lesson}#${n}`, topic, lesson, title: lesson, quiz: { q: '', options: ['x', 'y'], answer: 0, why: '' } })
  const qs = [q('a', 'a1', 0), q('a', 'a2', 0), q('b', 'b1', 0), q('b', 'b1', 1), q('c', 'c1', 0)]
  const answers = [0, 1, null, 1, 0]
  assert.deepEqual(score(qs, answers), { a: { right: 1, total: 2 }, b: { right: 0, total: 2 }, c: { right: 1, total: 1 } })
  assert.deepEqual(sum(score(qs, answers)), { right: 2, total: 5 })
  assert.deepEqual(weakSpots(qs, answers), [
    { topic: 'b', right: 0, total: 2, lessons: [{ id: 'b1', title: 'b1' }] },
    { topic: 'a', right: 1, total: 2, lessons: [{ id: 'a2', title: 'a2' }] },
  ])
  const past = [{ date: '', topics: { a: { right: 1, total: 3 } } }, { date: '', topics: { b: { right: 2, total: 3 } } }]
  assert.deepEqual(lastScore(past, 'a'), { right: 1, total: 3 })
  assert.equal(lastScore(past, 'c'), undefined)
})

test('exam: time', () => {
  assert.equal(clock(450_000), '7:30')
  assert.equal(clock(999), '0:01')
  assert.equal(clock(-5), '0:00')
  assert.equal(inWords(450_000), '7 minutes 30 seconds')
  assert.equal(inWords(60_000), '1 minute')
  assert.equal(warnAt(450_000), 60_000)
  assert.equal(warnAt(900_000), 300_000)
})

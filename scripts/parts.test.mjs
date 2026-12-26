import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeProgress } from '../src/merge.ts'
import { openPart, partsOf, phasesOf } from '../src/parts.ts'
import { splitIdeas } from '../src/reading.ts'
import { paths, read } from './content.mjs'

globalThis.localStorage ??= { getItem: () => null, setItem() {} }
globalThis.addEventListener ??= () => {}
const { empty, get, finishPart, parseProgress } = await import('../src/store.ts')
const { points } = await import('../src/coins.ts')
const T = '2026-12-20'

test('the parts of a lesson hold everything in it exactly once, and none is empty', () => {
  for (const path of paths) {
    const l = read(`${path}.yaml`), parts = partsOf(l)
    const holds = (kind, size) => assert.deepEqual(parts.flatMap((p) => p[kind]).sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i), `${path}: ${kind}`)
    holds('ideas', splitIdeas(l.en).length); holds('examples', l.examples.length); holds('mistakes', l.mistakes.length); holds('quiz', l.quiz.length); holds('exercises', l.exercises.length)
    assert.ok(parts.length >= 3 && parts.every((p) => p.title && phasesOf(p).length), path)
  }
})

test('parts are short: none over 12 minutes, and nine in ten at most 7', () => {
  const minutes = paths.flatMap((path) => partsOf(read(`${path}.yaml`)).map((p) => p.minutes))
  assert.ok(Math.max(...minutes) <= 12)
  assert.ok(minutes.filter((m) => m <= 7).length / minutes.length > 0.9)
})

test('a lesson goes on at the first part that is not done', () => {
  const p = (parts, lessons = {}) => ({ parts, lessons })
  assert.equal(openPart(p({}), 'a', 4), 1)
  assert.equal(openPart(p({ 'a/1': T, 'a/3': T, 'b/2': T }), 'a', 4), 2)
  assert.equal(openPart(p({ 'a/1': T, 'a/2': T }), 'a', 2), 2)
  assert.equal(openPart(p({ 'a/1': T }, { a: T }), 'a', 4), 1)
})

test('a finished part earns XP once, counts as a day learned, and is joined between devices', () => {
  finishPart('a', 1); finishPart('a', 1)
  assert.equal(points(get()), 5)
  assert.equal(get().days.length, 1)
  assert.deepEqual(mergeProgress(empty(), { ...empty(), parts: { 'a/1': T } }, { ...empty(), parts: { 'a/1': '2026-12-19', 'a/2': T } }).parts, { 'a/1': '2026-12-19', 'a/2': T })
  assert.deepEqual(parseProgress(JSON.stringify({ lessons: { a: T } })).parts, {}, 'progress from before there were parts')
  assert.equal(parseProgress('{"parts":{"a/1":3}}'), null)
})

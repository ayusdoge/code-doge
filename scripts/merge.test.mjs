import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeProgress, same } from '../src/merge.ts'

globalThis.localStorage ??= { getItem: () => null, setItem() {} }
globalThis.addEventListener ??= () => {}
const { empty, parseProgress } = await import('../src/store.ts')
const make = (change) => ({ ...empty(), ...change })
const exam = (date, right) => ({ date, topics: { lists: { right, total: 5 } } })

test('a first sign-in keeps everything from both places', () => {
  const here = make({ lessons: { a: '2026-12-02', b: '2026-12-03' }, solved: { x: '2026-12-02' }, code: { x: 'here' }, days: ['2026-12-02', '2026-12-03'], exams: [exam('2026-12-03', 2)], daily: { '2026-12-03': true } })
  const there = make({ theme: 'dark', lang: 'hi', last: 'c', lessons: { a: '2026-12-01', c: '2026-12-01' }, code: { y: 'there' }, days: ['2026-12-01', '2026-12-02'], exams: [exam('2026-12-01', 4)], daily: { '2026-12-03': false } })
  const m = mergeProgress(empty(), here, there)
  assert.deepEqual(m.lessons, { a: '2026-12-01', b: '2026-12-03', c: '2026-12-01' })
  assert.deepEqual(m.solved, { x: '2026-12-02' })
  assert.deepEqual(m.code, { x: 'here', y: 'there' })
  assert.deepEqual(m.days, ['2026-12-01', '2026-12-02', '2026-12-03'])
  assert.deepEqual(m.exams, [exam('2026-12-01', 4), exam('2026-12-03', 2)])
  assert.deepEqual([m.theme, m.lang, m.last], ['dark', 'hi', 'c'])
  assert.equal(m.daily['2026-12-03'], false, 'the answer already in the account counts')
  assert.ok(parseProgress(JSON.stringify(m)))
})

test('Start over on one device is not undone by the other', () => {
  const base = make({ code: { x: 'old', y: 'old' } })
  assert.deepEqual(mergeProgress(base, make({ code: { y: 'old' } }), base).code, { y: 'old' })
  assert.deepEqual(mergeProgress(base, base, make({ code: { y: 'old' } })).code, { y: 'old' })
  assert.deepEqual(mergeProgress(base, make({ code: { y: 'old' } }), make({ code: { x: 'new', y: 'old' } })).code, { x: 'new', y: 'old' }, 'new work beats a removal')
})

test('when both devices changed one program, the solved one wins', () => {
  const here = make({ code: { x: 'here' } }), there = make({ code: { x: 'there' } })
  assert.equal(mergeProgress(empty(), here, there).code.x, 'here')
  assert.equal(mergeProgress(empty(), here, { ...there, solved: { x: '2026-12-01' } }).code.x, 'there')
  assert.equal(mergeProgress(empty(), { ...here, solved: { x: '2026-12-01' } }, there).code.x, 'here')
})

test('settings follow the side that changed them', () => {
  const base = make({ theme: 'dark', sound: false })
  const m = mergeProgress(base, make({ theme: 'light', sound: false }), make({ theme: 'dark', sound: true }))
  assert.deepEqual([m.theme, m.sound], ['light', true])
})

test('saving again changes nothing, and at most 50 exams are kept', () => {
  const p = make({ lessons: { a: '2026-12-01' }, quiz: { q: { box: 1, due: '2026-12-05' } }, exams: [exam('2026-12-01', 1), exam('2026-12-01', 1)] })
  assert.ok(same(mergeProgress(p, p, p), p))
  const many = (from) => Array.from({ length: 40 }, (_, i) => exam(`2026-${from}-${String(i % 28 + 1).padStart(2, '0')}`, i % 5))
  const m = mergeProgress(empty(), make({ exams: many('11') }), make({ exams: many('12') }))
  assert.equal(m.exams.length, 50)
  assert.equal(m.exams.at(-1).date, '2026-12-28')
  assert.ok(same(mergeProgress(m, m, m), m))
})

test('fields from a newer version are kept', () => {
  assert.equal(mergeProgress(empty(), empty(), make({ later: 1 })).later, 1)
})

test('a backup or an account copy never carries the link to an account', () => {
  assert.equal('sync' in parseProgress(JSON.stringify({ ...empty(), sync: { uid: 'u', base: empty() } })), false)
})

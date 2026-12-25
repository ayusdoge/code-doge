import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { addDays, appLink, dailyStreak, lastWeek, puzzleIndex, shareText, showDate } from '../src/daily.ts'
import { read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const puzzles = read('daily.yaml')
const tidy = (s) => s.trim().split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).join('\n')

test('60 puzzles with valid shapes', () => {
  assert.equal(puzzles.length, 60)
  assert.equal(new Set(puzzles.map((p) => p.id)).size, 60)
  assert.equal(new Set(puzzles.map((p) => p.code)).size, 60)
  for (const p of puzzles) {
    assert.match(p.id, /^[a-z]+(-[a-z]+)*$/)
    assert.deepEqual(Object.keys(p), ['id', 'title', 'question', 'code', 'options', 'answer', 'why'])
    for (const k of ['title', 'question', 'code', 'why']) assert.ok(typeof p[k] === 'string' && p[k].trim(), `${p.id}: ${k}`)
    assert.ok(p.options.length === 4 && p.options.every((o) => typeof o === 'string' && o.trim()), `${p.id}: options must be 4 texts`)
    assert.ok(Number.isInteger(p.answer) && p.answer >= 0 && p.answer < 4, p.id)
    const lines = p.code.trim().split('\n').length
    assert.ok(lines >= 3 && lines <= 13, `${p.id}: ${lines} lines`)
  }
  const spots = [0, 1, 2, 3].map((n) => puzzles.filter((p) => p.answer === n).length)
  assert.ok(Math.min(...spots) >= 10, `right answers sit at ${spots}`)
})

test('the marked option, and no other, is what Python prints', async () => {
  const h = await loadHarness()
  for (const p of puzzles) {
    const r = h.run(p.code)
    assert.equal(r.error, null, p.id)
    assert.equal(p.question, 'What does this program print?', p.id)
    const same = p.options.flatMap((o, i) => (tidy(o) === tidy(r.output) ? [i] : []))
    assert.deepEqual(same, [p.answer], `${p.id} printed ${JSON.stringify(r.output)}`)
    const t = h.trace(p.code)
    assert.ok(!t.error && t.steps.at(-1).event === 'end', `${p.id}: trace`)
  }
})

test('all puzzles are used once before any repeats, across new year and leap days', () => {
  for (const start of ['2026-12-01', '2028-02-10', '2027-03-01']) {
    const seen = Array.from({ length: 60 }, (_, i) => puzzleIndex(addDays(start, i), 60))
    assert.equal(new Set(seen).size, 60)
    assert.equal(puzzleIndex(addDays(start, 60), 60), seen[0])
    assert.equal(seen[1], (seen[0] + 1) % 60)
  }
})

test('same date, same puzzle in every time zone, also when clocks change', async () => {
  globalThis.localStorage = { getItem: () => null, setItem() {} }
  globalThis.addEventListener ??= () => {}
  const { day, get, saveDaily } = await import('../src/store.ts')
  const before = process.env.TZ
  // Clocks change on these dates in New York, London, Lord Howe and Santiago (where midnight itself is skipped).
  const dates = ['2026-03-08', '2026-03-29', '2026-04-04', '2026-04-05', '2026-09-06', '2026-10-04', '2026-10-25', '2026-11-01', '2026-12-31']
  try {
    for (const TZ of ['UTC', 'Asia/Kolkata', 'America/New_York', 'Europe/London', 'Australia/Lord_Howe', 'America/Santiago', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
      process.env.TZ = TZ
      for (const date of dates) {
        const [y, m, d] = date.split('-').map(Number)
        for (const [hour, minute] of [[1, 5], [12, 0], [23, 55]]) {
          mock.timers.enable({ apis: ['Date'], now: new Date(y, m - 1, d, hour, minute) })
          assert.equal(day(), date, `${TZ} ${date} ${hour}:${minute}`)
          assert.equal(day(-1), addDays(date, -1), `${TZ} ${date}: yesterday`)
          mock.timers.reset()
        }
        assert.equal(puzzleIndex(date, 60), Date.UTC(y, m - 1, d) / 864e5 % 60)
        assert.ok(showDate(date).startsWith(`${d} `), `${TZ} ${showDate(date)}`)
      }
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
  saveDaily('2026-12-23', false)
  saveDaily('2026-12-23', true)
  assert.equal(get().daily['2026-12-23'], false, 'only the first answer of a day counts')
})

test('last 7 days and streak', () => {
  const daily = { '2026-12-28': true, '2026-12-30': false, '2026-12-31': true, '2027-01-01': false }
  assert.deepEqual(lastWeek(daily, '2027-01-02').map((d) => [d.date, d.right]), [
    ['2026-12-27', undefined], ['2026-12-28', true], ['2026-12-29', undefined], ['2026-12-30', false], ['2026-12-31', true], ['2027-01-01', false], ['2027-01-02', undefined]])
  assert.equal(dailyStreak(daily, '2027-01-01'), 3)
  assert.equal(dailyStreak(daily, '2027-01-02'), 3, 'today is not over yet')
  assert.equal(dailyStreak(daily, '2027-01-03'), 0)
  assert.equal(dailyStreak({}, '2027-01-03'), 0)
})

test('shared text has a link only on a real host', () => {
  const link = (url) => appLink(new URL(url))
  for (const u of ['http://localhost:5317', 'http://127.0.0.1:4173', 'http://[::1]:5317', 'http://192.168.1.4:5317', 'http://my-mac.local:5317', 'http://app.localhost', 'http://my-mac:80']) assert.equal(link(u), '', u)
  assert.equal(link('https://dryrun.example.com/x#/play'), 'https://dryrun.example.com/#/daily')
  assert.equal(shareText('2026-12-24', true, 1, ''), 'Code Doge daily challenge, 24 December 2026\nI got it right. 1 day in a row.')
  assert.equal(shareText('2026-12-24', false, 4, 'https://a.app/#/daily'), 'Code Doge daily challenge, 24 December 2026\nI missed this one. 4 days in a row.\nTry it: https://a.app/#/daily')
})

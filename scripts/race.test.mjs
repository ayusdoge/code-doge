import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHarness } from './harness.mjs'
import { frameAt, frames, growth, outcome, searchData, sortData, touched, winner } from '../src/race.ts'
import { ALGOS, PRESETS, program, shownCode, SORTS } from '../src/races.ts'
const h = await loadHarness()

const record = (id, data, withEvents) => {
  const r = h.run(program(id, data, withEvents))
  assert.equal(r.error, null, `${id}: ${r.error?.trace}`)
  return JSON.parse(r.output)
}
const sorted = (list) => [...list].sort((a, b) => a - b)
const counted = (events) => events.filter((e) => e[0] === 'c' || e[0] === 'w').length
const KINDS = ['shuffled', 'nearly', 'reversed', 'repeats']
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('every sort sorts every kind of data, and replaying its events gives the same list', () => {
  for (const id of SORTS) for (const kind of KINDS) for (const n of [8, 16, 32, 64]) {
    const data = sortData(kind, n, random), where = `${id} ${kind} ${n}`
    const quiet = record(id, data, false)
    assert.deepEqual(quiet.list, sorted(data.list), where)
    if (n === 64) continue // the app only asks for the count at this size
    const r = record(id, data), all = frames(data.list, r.events), end = all.at(-1)
    assert.equal(r.ops, quiet.ops, where)
    assert.equal(counted(r.events), r.ops, where)
    assert.equal(all.length, r.ops + 1, where)
    assert.deepEqual(end.list, r.list, where)
    assert.ok(end.final.every(Boolean), `${where}: every item ends final`)
    // An item called final must never move again.
    all.forEach((f, k) => f.final.forEach((done, i) => done && assert.equal(f.list[i], r.list[i], `${where}: place ${i} final too early at ${k}`)))
    all.slice(1).forEach((f) => assert.ok(touched(f).length > 0, `${where}: nothing to highlight`))
  }
})

test('the recorder counts what a hand count gives', () => {
  const run = (id, list) => { const { events } = record(id, { list }); return [events.filter((e) => e[0] === 'c').length, events.filter((e) => e[0] === 'w').length] }
  assert.deepEqual(run('bubble', [1, 2, 3, 4]), [3, 0])
  assert.deepEqual(run('bubble', [4, 3, 2, 1]), [6, 12])
  assert.deepEqual(run('selection', [4, 3, 2, 1]), [6, 6])
  assert.deepEqual(run('insertion', [1, 2, 3, 4]), [3, 3])
  assert.deepEqual(run('insertion', [3, 2, 1]), [3, 5])
  assert.deepEqual(run('merge', [1, 2, 3, 4]), [4, 16]) // two rounds, each copies 4 out and writes 4 back
  assert.deepEqual(run('quick', [2, 1]), [1, 6]) // three swaps: park the pivot, keep the small item, place the pivot
})

test('data is the kind it says it is', () => {
  for (const n of [8, 16, 32, 64]) {
    for (const kind of KINDS) assert.equal(sortData(kind, n, random).list.length, n)
    assert.equal(sortData('nearly', n, random).list.filter((v, i) => v !== i + 1).length, n / 4)
    assert.deepEqual(sortData('reversed', n).list, sorted(sortData('shuffled', n).list).reverse())
    assert.equal(new Set(sortData('repeats', n, random).list).size, 4)
  }
})

test('searches find the right position or report missing', () => {
  for (const id of ['linear', 'binary']) for (const kind of ['start', 'end', 'missing']) for (const n of [8, 16, 32, 64]) {
    const data = searchData(kind, n, random), r = record(id, data)
    assert.deepEqual(data.list, sorted(data.list))
    assert.equal(data.list.includes(data.target), kind !== 'missing')
    assert.equal(r.found, data.list.indexOf(data.target), `${id} ${kind} ${n}`)
    assert.equal(counted(r.events), r.ops)
    const end = frames(data.list, r.events).at(-1)
    assert.equal(end.final.indexOf(true), r.found)
    assert.equal(end.lo > end.hi, kind === 'missing')
    if (id === 'linear') assert.equal(r.ops, kind === 'missing' ? n : r.found + 1)
  }
})

test('the race is not rigged: who wins depends on the data', () => {
  const ops = (id, data) => record(id, data, false).ops
  for (const n of [8, 16, 32]) {
    const nearly = sortData('nearly', n, random)
    assert.ok(ops('insertion', nearly) < ops('merge', nearly))
    const near = searchData('start', n, random), far = searchData('end', n, random)
    assert.ok(ops('linear', near) <= ops('binary', near))
    if (n > 8) assert.ok(ops('linear', far) > ops('binary', far))
  }
  const big = sortData('shuffled', 32, random)
  assert.ok(ops('merge', big) < ops('bubble', big))
})

test('lanes of different lengths: the shorter one waits on its last frame', () => {
  const data = sortData('nearly', 8, random)
  const [a, b] = ['insertion', 'merge'].map((id) => frames(data.list, record(id, data).events))
  assert.ok(a.length < b.length)
  const end = b.length - 1
  assert.equal(frameAt(a, end), a.at(-1))
  assert.equal(frameAt(b, end), b.at(-1))
  assert.deepEqual(frameAt(a, end).list, frameAt(b, end).list)
  assert.equal(frameAt(a, 0).mark, null)
})

test('result sentences use the measured counts', () => {
  assert.equal(winner(3, 3), null)
  assert.match(outcome(['A', 'B'], [5, 5]), /tie.*5 operations/)
  assert.equal(outcome(['A', 'B'], [200, 50]), 'B needed 50 operations and a needed 200, which is 150 more.')
  assert.match(outcome(['A', 'B'], [95, 100]), /^It was close: A/)
  const g = growth(['A', 'B'], [50, 60], [200, 120], 16)
  assert.match(g, /32 numbers.*A went from 50 to 200, about 4 times the work\. B went from 60 to 120, about 2 times the work\. At that size b wins\./)
  assert.match(growth(['A', 'B'], [50, 60], [50, 61], 8), /50 to 50, the same amount of work\. B went from 60 to 61, about the same amount of work\. At that size a still wins/)
})

test('the code learners read is the code that ran, without recorder lines', () => {
  assert.ok(PRESETS.flat().every((id) => ALGOS[id]))
  for (const id of Object.keys(ALGOS)) {
    const code = shownCode(id)
    assert.doesNotMatch(code, /mark_final|still_looking/)
    const data = ALGOS[id].kind === 'sort' ? sortData('shuffled', 16, random) : searchData('end', 16, random)
    const r = h.run(`${code}\nnums = ${JSON.stringify(data.list)}\ntarget = ${data.target ?? 0}\nfound = ${ALGOS[id].call}\nprint([nums, found])`.replace('print([nums, found])', 'import json\nprint(json.dumps([nums, found]))'))
    assert.equal(r.error, null, id)
    const [list, found] = JSON.parse(r.output)
    assert.deepEqual(list, sorted(data.list))
    if (data.target) assert.equal(found, data.list.indexOf(data.target))
  }
})

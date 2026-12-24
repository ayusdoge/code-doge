import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const bugs = read('bugs.yaml')
const h = await loadHarness()

/** Lines added or removed, whichever is more. */
function changedLines(a, b) {
  const x = a.trimEnd().split('\n'), y = b.trimEnd().split('\n')
  const same = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      same[i][j] = x[i] === y[j] ? 1 + same[i + 1][j + 1] : Math.max(same[i + 1][j], same[i][j + 1])
  return Math.max(x.length, y.length) - same[0][0]
}

test('30 bugs, from easy to hard, with unique ids and all topics', () => {
  assert.deepEqual(bugs.map((b) => b.level), [...Array(12).fill('easy'), ...Array(12).fill('medium'), ...Array(6).fill('hard')])
  assert.equal(new Set(bugs.map((b) => b.id)).size, 30)
  assert.deepEqual([...new Set(bugs.map((b) => b.topic))].sort(), [
    'Conditions', 'Dictionaries', 'Functions', 'Linked lists', 'Lists', 'Loops', 'Printing and input',
    'Recursion', 'Searching', 'Sorting', 'Stacks and queues', 'Strings', 'Trees'])
})

test('at most 2 bugs are syntax errors, and those are easy', () => {
  const broken = bugs.filter((b) => ['SyntaxError', 'IndentationError', 'TabError'].includes(h.run(b.starter, b.tests[0].stdin).error?.type))
  assert.ok(broken.length <= 2 && broken.every((b) => b.level === 'easy'), broken.map((b) => b.id).join())
})

for (const b of bugs) test(b.id, () => {
  assert.match(b.id, /^[a-z]+(-[a-z]+)*$/)
  for (const key of ['title', 'topic', 'prompt', 'symptom', 'starter', 'solution', 'explanation'])
    assert.ok(typeof b[key] === 'string' && b[key].trim(), key)
  assert.ok(b.support === undefined || typeof b.support === 'string', 'support')
  assert.ok(b.hints.length >= 2 && b.hints.length <= 3 && b.hints.every((x) => typeof x === 'string'), '2 or 3 text hints')
  assert.ok(b.tests.length >= 4 && b.tests.length <= 8, '4 to 8 tests')
  for (const t of b.tests) {
    assert.ok(['call,expect', 'stdin,stdout'].includes(Object.keys(t).join()), JSON.stringify(t))
    assert.ok(Object.values(t).every((v) => typeof v === 'string'), JSON.stringify(t))
  }
  const changed = changedLines(b.starter, b.solution)
  assert.ok(changed >= 1 && changed <= 3, `the fix changes ${changed} lines`)

  // Trace first: it stops an endless loop, and check does not. It also proves "Watch this test" can finish.
  for (const code of [b.starter, b.solution]) for (const t of b.tests)
    assert.notEqual(h.trace(t.call ? `${code}\nresult = ${t.call}\n` : code, t.stdin, b.support).error?.type, 'Stopped', JSON.stringify(t))

  const fixed = h.check(b.solution, b.support, b.tests)
  assert.deepEqual(fixed.filter((r) => !r.ok), [], 'the solution passes every test')
  assert.ok(h.check(b.starter, b.support, b.tests).some((r) => !r.ok), 'the starter fails a test')
})

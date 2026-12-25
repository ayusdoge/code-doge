import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoCode, demoSteps, newMarks } from '../src/demo.ts'
import { loadHarness } from './harness.mjs'

const h = await loadHarness()

test('the front page shows exactly what Python does', () => {
  for (const marks of [[62, 78, 55, 91, 70], [40, 50, 60, 70, 80], [80, 90, 10, 20, 30], ...Array.from({ length: 10 }, () => newMarks())]) {
    const mine = demoSteps(marks), { steps, error, output } = h.trace(demoCode(marks))
    assert.equal(error, null)
    const lines = steps.filter((s) => s.event === 'line')
    assert.deepEqual(mine.map((s) => s.line), lines.map((s) => s.line))
    mine.forEach((s, i) => {
      // The harness shows memory before a line runs, so look one step later.
      const vars = Object.fromEntries(steps[i + 1].frames[0].vars.map(([k, v]) => [k, v[1]]))
      for (const name of ['m', 'top']) assert.equal(s[name] === undefined ? undefined : String(s[name]), vars[name], `${marks} step ${i + 1}: ${name}`)
    })
    assert.equal(output.trim(), String(mine.at(-1).top))
  }
})

test('new marks never start with the highest', () => {
  for (let i = 0; i < 500; i++) {
    const marks = newMarks()
    assert.equal(new Set(marks).size, 5)
    assert.notEqual(marks[0], Math.max(...marks))
  }
})

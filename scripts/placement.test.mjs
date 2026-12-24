import { test } from 'node:test'
import assert from 'node:assert/strict'
import { curriculum, read } from './content.mjs'
import { loadHarness } from './harness.mjs'
import { nextStep, pickLesson } from '../src/placement.ts'

const questions = read('placement.yaml')
const TOTAL = 10

/** Answers with `knows(stage, how many asked so far)` until the quiz ends. Stages count from 0. */
function take(knows) {
  const answers = []
  for (;;) {
    const step = nextStep(TOTAL, answers)
    if (step.done) return { known: step.known, asked: answers.length }
    assert.ok(step.n < 3 && step.stage < TOTAL)
    answers.push(knows(step.stage, answers.length))
  }
}

test('someone who knows stages 1 to k starts at the next one', () => {
  for (let k = 0; k <= TOTAL; k++) {
    const { known, asked } = take((s) => s < k)
    assert.equal(known, k)
    assert.ok(k ? asked >= 5 && asked <= 12 : asked === 2, `${k} stages took ${asked} questions`)
  }
})
test('one slip or one lucky guess never changes the result', () => {
  for (let k = 0; k <= TOTAL; k++) for (let odd = 0; odd < 15; odd++)
    assert.equal(take((s, i) => (s < k) !== (i === odd)).known, k)
})
test('no set of answers takes more than 15 questions', () => {
  const longest = (answers) => nextStep(TOTAL, answers).done ? answers.length : Math.max(longest([...answers, true]), longest([...answers, false]))
  assert.equal(longest([]), 15)
})
test('random guessers nearly always land near the start', () => {
  // Exact chances, not samples: each guess is right 1 time in 4.
  const chance = Array(TOTAL + 1).fill(0)
  const walk = (answers, p) => {
    const step = nextStep(TOTAL, answers)
    if (step.done) { chance[step.known] += p; return }
    walk([...answers, true], p / 4); walk([...answers, false], p * 3 / 4)
  }
  walk([], 1)
  assert.ok(chance[0] > 0.8, `at the beginning: ${chance[0]}`)
  assert.ok(chance[0] + chance[1] + chance[2] > 0.93, `in the first three stages: ${chance.slice(0, 3)}`)
  assert.ok(chance.slice(6).reduce((a, b) => a + b) < 0.03, `past stage 6: ${chance.slice(6)}`)
})
test('pickLesson skips finished lessons', () => {
  const stages = [['a', 'b'], ['c', 'd'], ['e']].map((ids, i) => ({ id: `s${i}`, lessons: ids.map((id) => ({ id })) }))
  const pick = (from, ...done) => pickLesson(stages, from, Object.fromEntries(done.map((d) => [d, 'x'])))?.lesson.id
  assert.equal(pick(1), 'c')
  assert.equal(pick(1, 'c'), 'd')
  assert.equal(pick(1, 'c', 'd'), 'e')
  assert.equal(pick(1, 'c', 'd', 'e'), 'a')
  assert.equal(pick(0, 'a', 'b', 'c', 'd', 'e'), undefined)
})
test('three well formed questions for each of the first ten stages', () => {
  assert.deepEqual(questions.map((q) => q.stage), curriculum.slice(0, TOTAL).flatMap((s) => [s.id, s.id, s.id]))
  const used = [0, 0, 0, 0]
  for (const q of questions) {
    assert.equal(q.options.length, 4, q.q)
    assert.equal(new Set(q.options).size, 4, q.q)
    assert.ok(q.options[q.answer] !== undefined && q.why && q.code, q.q)
    assert.ok(q.prints || q.gives || !/print/.test(q.q), `needs a check: ${q.q}`)
    used[q.answer]++
  }
  assert.ok(Math.max(...used) - Math.min(...used) <= 2, `answer positions: ${used}`)
})
test('real Python agrees with every answer', async () => {
  const h = await loadHarness()
  const plain = (o) => String(o).replace(/^`|`$/g, '')
  for (const q of questions) {
    const label = `${q.stage}: ${q.code}`
    if (q.prints) {
      const { output, error } = h.run(q.code)
      assert.equal(error, null, label)
      assert.deepEqual(q.options.map((o) => plain(o) === output.trim()), q.options.map((_, i) => i === q.answer), `${label}\n${output}`)
    } else if (q.gives) {
      assert.ok(q.code.includes('____'), label)
      q.options.forEach((o, i) => {
        const { output, error } = h.run(q.code.replace('____', plain(o)))
        assert.equal(!error && output.trim() === q.gives, i === q.answer, `${label}\nwith ${o}: ${error?.type ?? output}`)
      })
    }
  }
})

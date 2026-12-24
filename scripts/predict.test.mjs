import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildQuestions, meaning } from '../src/predict.ts'
import { exists, paths, read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const h = await loadHarness()

/** Checks every question against the trace itself, then returns them in order. */
function ask(code, stdin = '', where = code) {
  const { steps, error } = h.trace(code, stdin)
  const lines = code.split('\n')
  const map = buildQuestions(steps, code)
  assert.deepEqual([...buildQuestions(steps, code)], [...map], `${where}: the order must be stable`)
  for (const [i, q] of map) {
    const at = `${where}, step ${i + 1}: ${q.ask} ${JSON.stringify(q.options)}`
    const next = steps[i + 1], frame = next.frames.at(-1), right = q.options[q.answer]
    assert.ok(q.options.length === 3 || q.options.length === 4, at)
    assert.equal(new Set(q.kind === 'line' ? q.options : q.options.map(meaning)).size, q.options.length, at)
    // The call the question is about must be the call that the next step shows.
    const now = steps[i], waiting = now.event === 'return' ? now.frames.at(-2) : now.frames.at(-1)
    assert.deepEqual([waiting.name, now.frames.length - (now.event === 'return' ? 1 : 0)], [frame.name, next.frames.length], at)
    assert.equal(waiting.line, q.line, at)
    if (q.kind === 'line') {
      assert.equal(next.event, 'line', at)
      assert.ok(right.startsWith(`Line ${next.line}: `), at)
      for (const o of q.options) {
        const [, n, text] = /^Line (\d+): (.*)$/.exec(o)
        assert.ok(lines[n - 1].trim().startsWith(text), at)
      }
    } else if (q.kind === 'return') {
      assert.equal(next.event, 'return', at)
      assert.deepEqual(next.ret, ['p', right], at)
      assert.equal(frame.name, q.name, at)
    } else {
      assert.deepEqual(frame.vars.find(([k]) => k === q.name)[1], ['p', right], at)
      assert.notDeepEqual(waiting.vars.find(([k]) => k === q.name)?.[1], ['p', right], at)
    }
  }
  return { steps, error, qs: [...map].map(([i, q]) => ({ i, ...q, right: q.options[q.answer] })) }
}
const brief = (qs) => qs.map((q) => `${q.kind} ${q.line} ${q.kind === 'line' ? q.right.split(':')[0].slice(5) : q.right}`)

test('assignments: asks what a line works out, not what it spells out', () => {
  const { qs } = ask('a = 5\nb = a * 2\nc = "x"  # note\nb = b - 1\nd = a > b\ne = None\nf = 0.1 + 0.2')
  assert.deepEqual(brief(qs), ['value 2 10', 'value 4 9', 'value 5 False'])
  assert.ok(qs[1].options.includes('10'), 'the old value is a choice')
})

test('choices never mean the same thing', () => {
  assert.equal(meaning('5'), meaning('5.0'))
  assert.equal(meaning('True'), meaning('1'))
  assert.notEqual(meaning("'5'"), meaning('5'))
  ask('a = 5\nb = a / 1\nc = a == 5\nd = str(a)\ne = int(d) - 5\nf = -0.5\ng = f + 0.0 * a + 1')
})

test('for loop: first value, then the way out', () => {
  const { qs } = ask('total = 0\nfor i in range(3):\n    total += i + 1\nprint(total)')
  assert.deepEqual(brief(qs).slice(0, 2), ['value 2 0', 'value 3 1'])
  assert.equal(brief(qs).at(-1), 'line 2 4')
})

test('while loop and if with else', () => {
  const { qs } = ask('n = 3\nwhile n > 0:\n    if n == 2:\n        print("two")\n    else:\n        print("other")\n    n -= 1\nprint("done")')
  const got = brief(qs)
  for (const want of ['line 2 3', 'line 2 8', 'line 3 4', 'line 3 6']) assert.ok(got.includes(want), want)
  assert.ok(qs.every((q) => !q.options.some((o) => /: else/.test(o))))
})

test('long loops do not repeat the same question on each pass', () => {
  const { steps, qs } = ask('t = 0\nfor i in range(300):\n    t += i * 2\nprint(t)')
  assert.ok(steps.length > 600 && qs.length < 20, String(qs.length))
})

test('calls: the return value, then what the waiting line does with it', () => {
  const { qs } = ask('def double(n):\n    return n * 2\n\nx = double(4) + 1\ny = double(3)\n')
  assert.deepEqual(brief(qs).slice(0, 2), ['return 2 8', 'value 4 9'])
  assert.ok(!brief(qs).includes('value 5 6'), 'y only repeats the value that is already on screen')
})

test('recursion, also deeper than the harness shows', () => {
  const fact = 'def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\nprint(fact(DEEP))'
  const { qs } = ask(fact.replace('DEEP', '4'))
  assert.ok(brief(qs).includes('return 4 2'), brief(qs).join())
  assert.ok(!qs.some((q) => q.line === 3 && q.kind === 'return'), 'return 1 is spelled out')
  const deep = ask(fact.replace('DEEP', '40'))
  assert.ok(deep.qs.every((q) => deep.steps[q.i].frames.length < 24))
})

test('lists: only simple values are asked about', () => {
  const { qs } = ask('nums = [4, 7, 9]\nnums.append(1)\nfirst = nums[0]\nnums = nums[::-1]\nbig = max(nums)')
  assert.deepEqual(brief(qs), ['value 3 4', 'value 5 9'])
})

test('a crash is never presented as a return value or a next line', () => {
  const { error, qs } = ask('def bad(n):\n    return 10 // n\n\nx = 1 + 1\nprint(bad(0))')
  assert.equal(error.type, 'ZeroDivisionError')
  assert.deepEqual(brief(qs), ['value 4 2'])
  assert.deepEqual(brief(ask('try:\n    if 1 // 0:\n        print(1)\nexcept ZeroDivisionError:\n    print(2)').qs), [])
})

test('typed and random values, generators and lambdas are left alone', () => {
  assert.deepEqual(ask('import random\nage = int(input())\nr = random.randint(1, 9)', '12').qs, [])
  const { qs } = ask('def total(nums):\n    return sum(n * n for n in nums)\n\nprint(total([1, 2]))\nprint(sorted([3, 1], key=lambda n: -n))')
  assert.ok(qs.every((q) => q.name !== 'genexpr' && q.name !== 'lambda'))
})

test('statements over several lines, and code inside strings', () => {
  const { qs } = ask('note = """\nif this:\n# not code\n"""\nif (1 < 2 and\n        note):\n    x = sum([\n        1,\n        2,\n    ])\nprint(x)')
  assert.ok(qs.every((q) => q.kind !== 'line'), brief(qs).join())
})

test('a run cut at the step limit', () => {
  const { steps, error, qs } = ask('n = 0\nwhile n >= 0:\n    n += 3')
  assert.equal(error.type, 'Stopped')
  assert.equal(steps.length, 1200)
  assert.ok(qs.length > 2 && qs.at(-1).i < 1199)
})

test('every example in every lesson', () => {
  let count = 0
  for (const path of paths.filter(exists))
    for (const ex of read(`${path}.yaml`).examples) count += ask(ex.code, ex.stdin ?? '', `${path} "${ex.title}"`).qs.length
  assert.ok(count > 500, String(count))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHarness } from './harness.mjs'
const h = await loadHarness()

test('run: output, input echo, errors with line', () => {
  assert.equal(h.run('print("hi", input("Name? "))', 'Asha').output, 'Name? Asha\nhi Asha\n')
  const e = h.run('x = 1\nprint(y)').error
  assert.deepEqual([e.type, e.line], ['NameError', 2])
  assert.equal(h.run('if True\n  pass').error.line, 1)
  assert.equal(h.run('input()').error.type, 'EOFError')
})
test('run: endless printing is stopped even inside except Exception', () => {
  assert.equal(h.run('while True:\n  try: print("x"*100)\n  except Exception: pass').error.type, 'Stopped')
})
test('run: deep recursion becomes an error and the harness survives', () => {
  assert.equal(h.run('def f(): return f()\nf()').error.type, 'RecursionError')
  assert.equal(h.run('print(1)').output, '1\n')
})
test('check: calls, stdout, floats, isolation, wrong types', () => {
  const r = h.check('seen=[]\ndef f(x):\n  seen.append(x)\n  return len(seen)', '', [{ call: 'f(1)', expect: '1' }, { call: 'f(2)', expect: '1' }])
  assert.deepEqual(r.map((x) => x.ok), [true, true])
  assert.ok(h.check('print("a ")\nprint(input("q"))', '', [{ stdin: 'b', stdout: 'a\nb\n' }])[0].ok)
  assert.ok(h.check('def f(): return 0.1+0.2', '', [{ call: 'f()', expect: '0.3' }])[0].ok)
  assert.ok(!h.check('def f(): pass', '', [{ call: 'f()', expect: '0.3' }])[0].ok)
  assert.equal(h.check('def f(): return 1/0', '', [{ call: 'f()', expect: '1' }])[0].error.type, 'ZeroDivisionError')
})
test('trace: steps, frames, heap, linked objects, provided code hidden', () => {
  const t = h.trace('n = Node(1)\nn.next = Node(2)\ndef f(a):\n  b = a + 1\n  return b\nx = f(1)', '', 'class Node:\n  def __init__(self, v): self.val=v; self.next=None')
  assert.equal(t.error, null)
  const end = t.steps.at(-1)
  assert.deepEqual(end.frames[0].vars.map((v) => v[0]), ['n', 'x'])
  assert.equal(Object.keys(end.heap).length, 2)
  assert.ok(t.steps.some((s) => s.event === 'return' && s.ret[1] === '2' && s.frames.length === 2))
})
test('trace: endless loop stops at the step limit, self-reference is safe', () => {
  const t = h.trace('a=[]\na.append(a)\nwhile True:\n  a = a')
  assert.equal(t.steps.length, 1200)
  assert.equal(t.error.type, 'Stopped')
})
test('split_assert', () => {
  assert.deepEqual(h.splitAssert('assert f(1) == [2]'), { call: 'f(1)', expect: '[2]' })
  assert.deepEqual(h.splitAssert('assert not f(1)'), { call: 'not f(1)', expect: 'True' })
})

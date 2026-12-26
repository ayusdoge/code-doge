import assert from 'node:assert/strict'
import test from 'node:test'
import { closest, diagnose } from '../src/python/errors.ts'
import { membersOf, nextWords } from '../src/python/words.ts'
import { loadHarness } from './harness.mjs'

const py = await loadHarness()
/** The mistake, a piece of the help it must get, and the corrected line when there is one. */
const CASES = [
  ['pritn("hi")', /Did you mean print/, 'print("hi")'],
  ['total = 5\nprint(totl)', /Did you mean total/, 'print(total)'],
  ['x = true', /True, with a capital/, 'x = True'],
  ['print(hello_there_friend)', /put it in quotes/],
  ['print(math.pi)', /brought in first/, 'import math'],
  ['q = deque()', /brought in first/, 'from collections import deque'],
  ['n = 1\ndef f():\n    n += 1\nf()', /before it gets a value/],
  ['print "hi"', /round brackets/, 'print("hi")'],
  ['for i in range(3)\n    print(i)', /colon at the end/, 'for i in range(3):'],
  ['x = 3\nif x > 2\n    print(x)', /colon at the end/, 'if x > 2:'],
  ['print("hi"', /never closed/, 'print("hi")'],
  ['x = (1 + 2))', /no matching opening/],
  ['print("hi)', /never ends/, 'print("hi")'],
  ['x = 3\nif x = 3:\n    print(x)', /use two: ==/, 'if x == 3:'],
  ['5 = x', /name goes on the left/],
  ['return 5', /only works inside a function/],
  ['break', /only works inside a loop/],
  ['1player = 3', /cannot start with a number/],
  ['x = 07', /cannot start with 0/],
  ['print(“hi”)', /does not know the character/, 'print("hi")'],
  ['x = [1 2]', /comma/],
  ['x = 1\nif x > 2:\n    pass\nelse if x > 1:\n    pass', /elif/, 'elif x > 1:'],
  ['x = 1\nx++', /no \+\+/, 'x += 1'],
  ['x = 1\nif x > 0 && x < 3:\n    pass', /and and or/, 'if x > 0 and x < 3:'],
  ['class = 3', /keeps for itself/],
  ['whlie True:\n    break', /Did you mean while/, 'while True:'],
  ['for i in range(3):\nprint(i)', /4 spaces to the right/, '    print(i)'],
  ['x = 1\n    y = 2', /extra spaces/],
  ['if True:\n        x = 1\n    y = 2', /match no block/],
  ['age = 5\nprint("Age: " + age)', /str\(\)/, 'print("Age: " + str(age))'],
  ['print(5 + "a")', /str\(\)/],
  ['print("5" < 3)', /comparing text with a whole number/],
  ['print("5" - 3)', /does not work between/],
  ['def f():\n    pass\nprint(f() + 1)', /without return gives None/],
  ['list = [1]\nx = list("ab")', /variable called list/],
  ['nums = [1, 2]\nprint(nums(0))', /square brackets/],
  ['nums = [2, 1].sort()\nprint(nums[0])', /value is None/],
  ['for i in 5:\n    print(i)', /range\(\)/, 'for i in range(5):'],
  ['x = 5\nprint(x[0])', /has no items/],
  ['nums = [1, 2]\nprint(nums[len(nums) / 2])', /Use \/\/ instead/],
  ['s = "cat"\ns[0] = "b"', /cannot be changed letter by letter/],
  ['def f(a, b):\n    return a\nf(1)', /needs 1 more value /],
  ['def f(a):\n    return a\nf(1, 2)', /got 2 values but takes 1/],
  ['def f():\n    return 1\nf(3)', /got 1 values? but takes 0|a value but takes none/],
  ['x = {[1]: 2}', /cannot be a dictionary key/],
  ['print(len(5))', /len\(str\(number\)\)/],
  ['int("abc")', /got 'abc'/],
  ['int("3.5")', /float\(\)/],
  ['int("")', /empty text/],
  ['float("x")', /only read numbers/],
  ['a, b = [1, 2, 3]', /has 2 names/],
  ['a, b = [1]', /has 2 names, but the right side has 1/],
  ['[1].index(4)', /not in the list/],
  ['[1].remove(4)', /not in the list/],
  ['max([])', /at least one item/],
  ['[].pop()', /nothing left/],
  ['nums = [1, 2]\nprint(nums[len(nums)])', /one too far/, 'print(nums[len(nums) - 1])'],
  ['nums = [1, 2]\nfor i in range(2):\n    print(nums[i + 1])', /one place ahead/],
  ['nums = []\nnums[0] = 1', /\.append\(\)/],
  ['d = {"a": 1}\nd["b"]', /no key 'b'/],
  ['nums = []\nnums.push(1)', /append/, 'nums.append(1)'],
  ['nums = [1]\nprint(nums.length)', /len\(\.\.\.\)/, 'print(len(nums))'],
  ['s = "a"\ns.uper()', /Did you mean \.upper/, 's.upper()'],
  ['x = None\nx.next', /value is None/],
  ['1 / 0', /zero/],
  ['import numpy', /not available here/],
]

test('real Python mistakes get help that fits them', () => {
  const wrong = []
  for (const [code, want, fix] of CASES) {
    const { error } = py.run(code)
    const en = diagnose(error, code, 'en'), hi = diagnose(error, code, 'hi')
    if (!want.test(en?.text ?? '') || en.fix !== fix && fix !== undefined || fix === undefined && en.fix !== undefined || !hi?.text || hi.text === en.text) wrong.push({ code, said: error.type + ': ' + error.message, ...en })
  }
  assert.deepEqual(wrong, [])
})

test('every one-line fix removes that error', () => {
  for (const [code, , fix] of CASES) {
    if (!fix || fix.startsWith('import') || fix.startsWith('from')) continue
    const { error } = py.run(code), lines = code.split('\n'), old = lines[error.line - 1]
    lines[error.line - 1] = fix.startsWith(' ') ? fix : /^\s*/.exec(old)[0] + fix
    assert.equal(py.run(lines.join('\n')).error, null, code)
  }
})

test('did you mean stays quiet when nothing is close', () => {
  assert.equal(closest('elephant', ['print', 'total']), undefined)
  assert.equal(closest('Total', ['total']), 'total')
  assert.equal(closest('x', ['if', 'in']), undefined)
})

test('the editor knows what a name holds', () => {
  const names = (n, code) => membersOf(n, code).map(([w]) => w)
  assert.ok(names('nums', 'nums = [1]').includes('append') && !names('nums', 'nums = [1]').includes('upper'))
  assert.ok(names('s', 's = input("?")').includes('upper'))
  assert.ok(names('d', 'd = {"a": 1}').includes('items'))
  assert.ok(names('d', 'd = {}').includes('get'))
  assert.ok(names('seen', 'seen = set()').includes('add'))
  assert.ok(names('math', '').includes('sqrt'))
  assert.ok(names('mystery', '').includes('append') && names('mystery', '').includes('upper'))
})

test('the grey text follows from the code above', () => {
  assert.equal(nextWords('for ', 'nums = [1, 2]\n'), 'item in nums:')
  assert.equal(nextWords('for i in range(', 'nums = [1, 2]\n'), 'len(nums)):')
  assert.equal(nextWords('for ', ''), 'i in range(10):')
  assert.equal(nextWords('if x > 3', 'x = 5\n'), ':')
  assert.equal(nextWords('print(to', 'print(total)\n'), 'tal)')
  assert.equal(nextWords('# for ', ''), '')
  assert.equal(nextWords('', 'a = 1\n'), '')
  assert.equal(nextWords('for i', ''), '')
})

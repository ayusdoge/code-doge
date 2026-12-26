import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mix, place, tilesFor } from '../src/tiles.ts'
import { paths, read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const h = await loadHarness()

test('tiles in the right order pass the tests, and the first mix shown is not that order', () => {
  let count = 0
  for (const path of paths) for (const e of read(`${path}.yaml`).exercises) {
    const lines = tilesFor(e)
    if (!lines) continue
    count++
    assert.ok(h.check(lines.join('\n'), e.support, e.tests).every((r) => r.ok), `${path} ${e.id}`)
    const order = mix(lines)
    assert.deepEqual([...order].sort((a, b) => a - b), lines.map((_, i) => i), `${path} ${e.id}`)
    assert.notEqual(order.map((i) => lines[i]).join('\n'), lines.join('\n'), `${path} ${e.id}`)
  }
  assert.ok(count > 40, `only ${count} exercises can be built from tiles`)
  console.log(`${count} exercises can be built from tiles`)
})

test('dropping a tile moves it, trades places or takes it out', () => {
  const p = [0, 1, 2, 3]
  assert.deepEqual(place(p, 0, { on: 3 }), [3, 1, 2, 0])
  assert.deepEqual(place(p, 0, { at: 2 }), [1, 0, 2, 3])
  assert.deepEqual(place(p, 0, { at: 4 }), [1, 2, 3, 0])
  assert.deepEqual(place(p, 3, { at: 0 }), [3, 0, 1, 2])
  assert.deepEqual(place(p, 1, 'out'), [0, 2, 3])
  // An unused tile: it takes the place of another, or goes in between.
  assert.deepEqual(place(p, 7, { on: 1 }), [0, 7, 2, 3])
  assert.deepEqual(place(p, 7, { at: 1 }), [0, 7, 1, 2, 3])
  assert.deepEqual(place([], 7, { at: 0 }), [7])
})

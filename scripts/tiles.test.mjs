import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mix, tilesFor } from '../src/tiles.ts'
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

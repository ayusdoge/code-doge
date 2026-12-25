import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitCode, splitIdeas } from '../src/reading.ts'
import { paths, read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const h = await loadHarness()
/** Lessons that show an error on purpose. */
const ON_PURPOSE = new Set(['03-functions-and-collections/errors-and-debugging'])

test('every program offered in the lesson text runs and shows something', () => {
  let count = 0
  for (const path of paths) {
    const lesson = read(`${path}.yaml`)
    for (const lang of ['en', 'hi'])
      for (const part of splitIdeas(lesson[lang]).flatMap(splitCode).filter((p) => p.run)) {
        const r = h.run(part.text)
        count++
        assert.ok(r.output || r.error, `${path} ${lang}: shows nothing\n${part.text}`)
        if (!ON_PURPOSE.has(path)) assert.equal(r.error, null, `${path} ${lang}: ${r.error?.trace}\n${part.text}`)
      }
  }
  assert.ok(count > 50, `only ${count} programs found`)
})

test('splitting loses no text, and both languages have the same number of ideas', () => {
  for (const path of paths) {
    const { en, hi } = read(`${path}.yaml`)
    assert.equal(splitIdeas(en).length, splitIdeas(hi).length, path)
    for (const text of [en, hi]) {
      const joined = splitIdeas(text).flatMap(splitCode).map((p) => p.text).join('')
      const plain = (s) => s.replace(/```python|```/g, '').replace(/\s/g, '')
      assert.equal(plain(joined), plain(text), path)
    }
  }
})

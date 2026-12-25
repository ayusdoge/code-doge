import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import test from 'node:test'
import { LINES, soundFile } from '../src/words.ts'

test('every line Doge says has a small recording', () => {
  for (const name of [...LINES.map(soundFile), 'bonk-effect', 'bark', 'crunch']) {
    const { size } = statSync(new URL(`../public/sounds/${name}.mp3`, import.meta.url))
    assert.ok(size > 1000 && size < 80_000, `${name}.mp3 is ${size} bytes`)
  }
})

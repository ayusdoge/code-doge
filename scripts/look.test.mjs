import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { isDark, lookFrom } from '../src/look.ts'

const script = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script>(.*?)<\/script>/s)[1]
/** Runs the small script of index.html in a made-up browser. */
function firstPaint(store, deviceDark) {
  const root = { dataset: {} }, bar = { content: '#7fd3ff' }
  runInNewContext(script, {
    matchMedia: () => ({ matches: deviceDark }),
    localStorage: { getItem: (k) => { if (!store) throw new Error('blocked'); return store[k] ?? null } },
    document: { documentElement: root, querySelector: () => bar },
  })
  assert.equal(bar.content, root.dataset.theme === 'dark' ? '#1c4a78' : '#7fd3ff')
  return root.dataset.theme === 'dark'
}

test('colours follow the device until someone chooses', () => {
  assert.equal(lookFrom(null, 'light'), 'auto')
  assert.equal(lookFrom(null, 'dark'), 'dark')
  assert.equal(lookFrom('light', 'dark'), 'light')
  assert.equal(lookFrom('purple', 'light'), 'auto')
})

test('the loading screen and the app choose the same colours', () => {
  for (const device of [true, false]) {
    for (const saved of [null, 'auto', 'light', 'dark', 'purple']) for (const before of ['light', 'dark'])
      assert.equal(firstPaint({ 'code-doge:colours': saved, 'dryrun:v1': JSON.stringify({ theme: before }) }, device), isDark(lookFrom(saved, before), device), `${device} ${saved} ${before}`)
    assert.equal(firstPaint({}, device), device, 'a first visit')
    assert.equal(firstPaint({ 'dryrun:v1': '{broken' }, device), device, 'broken storage')
    assert.equal(firstPaint(null, device), device, 'blocked storage')
  }
})

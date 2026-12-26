import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { readCard, tidyName } from '../src/coins.ts'
import { pageName } from '../src/visits.ts'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const policy = JSON.parse(read('vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value
const scripts = policy.split('; ').find((part) => part.startsWith('script-src'))

test('the safety header allows the one script inside index.html, and no other', () => {
  const inside = [...read('index.html').matchAll(/<script>(.*?)<\/script>/gs)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
  assert.equal(inside.length, 1)
  assert.deepEqual(scripts.match(/'sha256-[^']+'/g), inside, 'index.html changed, so put the new hash in vercel.json')
  assert.doesNotMatch(scripts, /'unsafe-inline'|'unsafe-eval'|\*|data:/)
})

test('words from a program are never turned into HTML', () => {
  for (const file of ['CodeRunner', 'Guess', 'Visualizer']) assert.doesNotMatch(read(`src/components/${file}.tsx`), /<Inline|<Markdown|dangerouslySetInnerHTML/, `${file} shows text from strangers, so it needs Said`)
  const said = read('src/components/Markdown.tsx').split('export const Said')[1]
  assert.ok(said && !said.includes('dangerouslySetInnerHTML'))
})

test("a friend's card that is broken on purpose still gives a safe card", () => {
  const card = readCard({ name: { a: 1 }, wear: { head: 5, face: 'glasses' }, xp: 'lots', streak: -4, days: [{}, 'x'.repeat(500)], freezes: 99, last: [] })
  assert.deepEqual(card, { name: 'A friend', wear: { face: 'glasses' }, xp: 0, streak: 0, until: '', freezes: 2, lessons: 0, last: '', since: '', week: '', weekXp: 0, days: ['', 'xxxxxxxxxx'] })
  assert.equal(readCard({ wear: null, days: 'no' }).days.length, 0)
})

test('a name cannot hide letters or turn text around, and emoji stay whole', () => {
  assert.equal(tidyName('As\u200bha\u202e gnp\u0007'), 'Asha gnp')
  assert.equal(tidyName('👩‍💻 Asha'), '👩‍💻 Asha')
  assert.equal(tidyName('आशा'), 'आशा')
})

test('counting visits never sends what is inside a link', () => {
  for (const [hash, sent] of [['', '/'], ['#/', '/'], ['#/play', '/play'], ['#/lesson/lists', '/lesson/lists'], ['#/lesson/lists/quiz', '/lesson/lists'],
    ['#/shared/1q1ZKVrJSSl', '/shared'], ['#/add/TMYAAAAA', '/add'], ['#/friend/someone', '/friend'], ['#/challenge/1abc', '/challenge'], ['#/lesson/My Name', '/'], ['#/secret/x', '/']]) assert.equal(pageName(hash), sent)
})

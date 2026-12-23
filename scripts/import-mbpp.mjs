// Turns data/sanitized-mbpp.json into content/practice.json, keeping only problems
// whose own solution passes in Pyodide. Run: node scripts/import-mbpp.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { loadHarness } from './harness.mjs'

const TOPICS = [
  ['Matrices', /matrix|matrices|2d|list of lists|sublist|nested list/i],
  ['Dictionaries', /dictionar|\bdict\b|frequenc/i],
  ['Sorting and searching', /\bsort|search|largest|smallest|maximum|minimum|kth/i],
  ['Strings', /string|character|word|vowel|substring|text/i],
  ['Tuples and sets', /tuple|\bset\b/i],
  ['Lists', /list|array|element/i],
  ['Geometry', /area|volume|perimeter|radius|triangle|cube|sphere|cone|cylinder|circle|angle/i],
  ['Numbers', /./],
]

const h = await loadHarness()
const raw = JSON.parse(readFileSync('data/sanitized-mbpp.json', 'utf8'))
const kept = [], dropped = []
for (const p of raw) {
  const support = p.test_imports.join('\n')
  const tests = p.test_list.map(h.splitAssert)
  const code = p.code.replace(/\r/g, '').replace(/\t/g, '    ').trim() + '\n'
  const name = tests.map((t) => t.call.match(new RegExp(`\\b(${[...code.matchAll(/^def (\w+)/gm)].map((m) => m[1]).join('|')})\\(`))?.[1]).find(Boolean)
  const header = name && code.match(new RegExp(`^def ${name}\\s*\\([^\\n]*?\\)\\s*:`, 'm'))?.[0]
  if (!header || !h.check(code, support, tests).every((r) => r.ok)) { dropped.push(p.task_id); continue }
  const starter = `${header}\n    pass\n`
  if (h.check(starter, support, tests).every((r) => r.ok)) { dropped.push(p.task_id); continue }
  const lines = code.trim().split('\n').length
  kept.push({
    id: `mbpp-${p.task_id}`, prompt: p.prompt.trim(), topic: TOPICS.find(([, re]) => re.test(p.prompt))[0],
    size: lines <= 3 ? 'short' : lines <= 8 ? 'medium' : 'long', support, starter, tests, solution: code,
  })
}
writeFileSync('content/practice.json', JSON.stringify(kept, null, 1) + '\n')
console.log(`kept ${kept.length}, dropped ${dropped.length}: ${dropped.join(', ')}`)

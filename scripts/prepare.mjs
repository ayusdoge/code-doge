// Turns content/ into JSON the app can fetch, draws the icon from Doge, and copies Pyodide so it is served from our own site.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { headOf } from '../src/components/dogeDrawing.ts'
import { partsOf } from '../src/parts.ts'
import { curriculum, exists, read } from './content.mjs'

mkdirSync('public/content/lessons', { recursive: true })
mkdirSync('public/pyodide', { recursive: true })
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 -14 172 160">${headOf('happy')}</svg>\n`)

const stages = curriculum.map((s) => ({
  ...s,
  lessons: s.lessons.filter((id) => exists(`${s.id}/${id}`)).map((id) => {
    const lesson = { id, stage: s.id, ...read(`${s.id}/${id}.yaml`) }
    writeFileSync(`public/content/lessons/${id}.json`, JSON.stringify(lesson))
    return { id, title: lesson.title, summary: lesson.summary, minutes: lesson.minutes, exercises: lesson.exercises.map((e) => e.id), parts: partsOf(lesson).map(({ title, minutes }) => ({ title, minutes })) }
  }),
}))
writeFileSync('public/content/index.json', JSON.stringify(stages))
// Remove deleted lessons last, so a running dev server never finds the folder empty.
const kept = new Set(stages.flatMap((s) => s.lessons.map((l) => `${l.id}.json`)))
for (const f of readdirSync('public/content/lessons')) if (!kept.has(f)) rmSync(`public/content/lessons/${f}`)
for (const name of ['bugs', 'daily', 'placement']) writeFileSync(`public/content/${name}.json`, JSON.stringify(read(`${name}.yaml`)))
cpSync('content/practice.json', 'public/content/practice.json')
for (const f of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'])
  cpSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`)
console.log(`${stages.flatMap((s) => s.lessons).length} lessons prepared`)

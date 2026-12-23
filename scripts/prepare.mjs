// Turns content/ into JSON the app can fetch, and copies Pyodide so it is served from our own site.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { curriculum, exists, read } from './content.mjs'

rmSync('public/content', { recursive: true, force: true })
mkdirSync('public/content/lessons', { recursive: true })
mkdirSync('public/pyodide', { recursive: true })

const stages = curriculum.map((s) => ({
  ...s,
  lessons: s.lessons.filter((id) => exists(`${s.id}/${id}`)).map((id) => {
    const lesson = { id, stage: s.id, ...read(`${s.id}/${id}.yaml`) }
    writeFileSync(`public/content/lessons/${id}.json`, JSON.stringify(lesson))
    return { id, title: lesson.title, summary: lesson.summary, minutes: lesson.minutes, exercises: lesson.exercises.map((e) => e.id) }
  }),
}))
writeFileSync('public/content/index.json', JSON.stringify(stages))
cpSync('content/practice.json', 'public/content/practice.json')
for (const f of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'])
  cpSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`)
console.log(`${stages.flatMap((s) => s.lessons).length} lessons prepared`)

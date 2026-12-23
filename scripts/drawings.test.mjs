// Draws every step of every lesson example, so a lesson can never crash the visualizer.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { exists, paths, read } from './content.mjs'
import { loadHarness } from './harness.mjs'

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
after(() => vite.close())
const { Picture } = await vite.ssrLoadModule('/src/components/drawings.tsx')
const h = await loadHarness()

for (const stage of new Set(paths.map((p) => p.split('/')[0])))
  test(`drawings: ${stage}`, () => {
    for (const path of paths.filter((p) => p.startsWith(stage) && exists(p)))
      for (const ex of read(`${path}.yaml`).examples) {
        const { steps } = h.trace(ex.code, ex.stdin ?? '')
        let last = ''
        steps.forEach((step, i) => {
          last = renderToStaticMarkup(createElement(Picture, { step, prev: steps[i - 1], code: ex.code, viz: ex.viz }))
          assert.ok(!/NaN|undefined|Infinity/.test(last), `${path} "${ex.title}" step ${i + 1}`)
        })
        for (const [name, hint] of Object.entries(ex.viz ?? {}))
          if (hint.as === 'graph') assert.ok(steps.some((step, i) => renderToStaticMarkup(createElement(Picture, { step, prev: steps[i - 1], code: ex.code, viz: ex.viz })).includes('class="graph"')), `${path} "${ex.title}": ${name} is not drawn as a graph`)
      }
  })

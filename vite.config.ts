import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { dogeOf } from './src/components/dogeDrawing.ts'

/** Chat apps and social sites only show a preview picture when its address is complete.
    Vercel names the live address during a build. For another host, set SITE_URL yourself. */
const site = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
const fullPreviewAddress: Plugin = {
  name: 'full-preview-address',
  transformIndexHtml: (html) => (site ? html.replace('content="/preview.png"', `content="${new URL('/preview.png', site)}"`) : html),
}

/** The loading screen shows the same Doge as the app. */
const dogeOnLoadingScreen: Plugin = {
  name: 'doge-on-loading-screen',
  transformIndexHtml: (html) => html.replace('<!--doge-->', `<svg viewBox="0 -14 206 236" aria-hidden="true">${dogeOf('happy')}</svg>`),
}

/** After a build: the worker that keeps the app working offline, and the list of files for "Save for offline". */
let out = 'dist'
const offline: Plugin = {
  name: 'offline',
  apply: 'build',
  configResolved: (config) => { out = resolve(config.root, config.build.outDir) },
  closeBundle: () => {
    const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name))
      .map((path) => [`/${relative(out, path).split(sep).join('/')}`, statSync(path).size] as [string, number])
      // The preview picture and the like are for other sites. Fonts for other alphabets load only where they are needed.
      .filter(([url]) => /^\/(assets|content|sounds|pyodide)\/|^\/(icon|manifest)/.test(url) && !/\.map$|-(vietnamese|devanagari)-/.test(url))
    const built = files.map(([url]) => url).filter((url) => url.startsWith('/assets/'))
    const { version } = JSON.parse(readFileSync(resolve('node_modules/pyodide/package.json'), 'utf8'))
    const app = 'doge-1', python = `python-${version}`
    const worker = readFileSync(resolve('src/sw.js'), 'utf8').replace('__APP__', app).replace('__PYTHON__', python)
      .replace('__SHELL__', JSON.stringify(['/', ...built.filter((url) => /\.(js|css)$/.test(url))])).replace('__BUILT__', JSON.stringify(built))
    writeFileSync(join(out, 'sw.js'), worker)
    writeFileSync(join(out, 'offline.json'), JSON.stringify({ app, python, files: [['/', statSync(join(out, 'index.html')).size], ...files] }))
  },
}

/** `npm run preview` answers with the same safety headers as the live site, so a page that breaks one of them breaks here first. */
const headers = Object.fromEntries((JSON.parse(readFileSync(resolve('vercel.json'), 'utf8')).headers[0].headers as { key: string; value: string }[]).map(({ key, value }) => [key, value]))

export default defineConfig({
  preview: { headers },
  plugins: [react(), fullPreviewAddress, dogeOnLoadingScreen, offline],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['pyodide'] },
})

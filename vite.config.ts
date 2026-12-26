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

export default defineConfig({
  plugins: [react(), fullPreviewAddress, dogeOnLoadingScreen],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['pyodide'] },
})

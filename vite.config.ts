import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Chat apps and social sites only show a preview picture when its address is complete.
    Vercel names the live address during a build. For another host, set SITE_URL yourself. */
const site = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
const fullPreviewAddress: Plugin = {
  name: 'full-preview-address',
  transformIndexHtml: (html) => (site ? html.replace('content="/preview.png"', `content="${new URL('/preview.png', site)}"`) : html),
}

export default defineConfig({
  plugins: [react(), fullPreviewAddress],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['pyodide'] },
})

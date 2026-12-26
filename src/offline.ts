import { useSyncExternalStore } from 'react'

/** Installing the app, and keeping all lessons on the device. src/sw.js answers from what is kept when there is no internet. */
type State = { files: 'unknown' | 'none' | 'saving' | 'saved' | 'failed'; part: number; canInstall: boolean; added: boolean; size: number }
let state: State = { files: 'unknown', part: 0, canInstall: false, added: false, size: 0 }
const listeners = new Set<() => void>()
const set = (change: Partial<State>) => { state = { ...state, ...change }; listeners.forEach((f) => f()) }
export const useOffline = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)

/** The service worker exists only in the built app. While developing it would show old files. */
export const offlineOn = import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window
export const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const onApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

type Asking = Event & { prompt: () => Promise<unknown> }
let asking: Asking | null = null
if (offlineOn) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); asking = e as Asking; set({ canInstall: true }) })
  addEventListener('appinstalled', () => { asking = null; set({ canInstall: false, added: true }) })
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
export async function install() {
  const ask = asking
  asking = null
  set({ canInstall: false })
  await ask?.prompt()
}

/** Written by the build: every file the app needs, with its size and the cache it belongs in. */
type List = { files: [url: string, bytes: number][]; app: string; python: string }
const readList = async (): Promise<List> => {
  const r = await fetch('/offline.json')
  if (!r.ok) throw new Error('No list')
  return r.json()
}
const cacheOf = (l: List, url: string) => caches.open(url.startsWith('/pyodide/') ? l.python : l.app)
async function missing(l: List) {
  const kept = await Promise.all(l.files.map(async ([url]) => !!await (await cacheOf(l, url)).match(url, { ignoreVary: true })))
  return l.files.filter((_, i) => !kept[i])
}

export async function lookOffline() {
  if (!offlineOn || state.files === 'saving') return
  try {
    const l = await readList(), left = await missing(l)
    set({ files: left.length ? 'none' : 'saved', size: left.reduce((n, [, b]) => n + b, 0) })
  } catch { set({ files: state.files === 'saved' ? 'saved' : 'none' }) }
}
export async function saveOffline() {
  set({ files: 'saving', part: 0 })
  try {
    // Ask the browser not to clear it when space runs low. It may say no, and the files are kept anyway.
    navigator.storage?.persist?.().catch(() => {})
    const l = await readList(), left = await missing(l), all = left.reduce((n, [, b]) => n + b, 0) || 1
    let done = 0
    const next = async (): Promise<void> => {
      const file = left.pop()
      if (!file) return
      await (await cacheOf(l, file[0])).add(new Request(file[0], { cache: 'no-cache' }))
      done += file[1]
      set({ part: done / all })
      return next()
    }
    await Promise.all([next(), next(), next(), next()])
    set({ files: 'saved', part: 1 })
  } catch { set({ files: 'failed' }) }
}

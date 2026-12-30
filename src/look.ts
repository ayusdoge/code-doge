import { useSyncExternalStore } from 'react'

/** `auto` follows the phone or computer. The choice belongs to this device: a phone can be dark while a laptop is light. */
export type Look = 'auto' | 'light' | 'dark'
const KEY = 'code-doge:colours'
const LOOKS: unknown[] = ['auto', 'light', 'dark']

/** Before this setting existed, light was simply how the app started, so only a saved dark was surely a choice.
    The small script in index.html does the same, before anything is drawn. */
export const lookFrom = (saved: string | null, before: 'light' | 'dark'): Look =>
  LOOKS.includes(saved) ? saved as Look : before === 'dark' ? 'dark' : 'auto'
export const isDark = (look: Look, deviceDark: boolean) => look === 'dark' || (look === 'auto' && deviceDark)

const device = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
let saved = read()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())
device?.addEventListener('change', tell)
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) { saved = e.newValue; tell() } })

export function setLook(look: Look) {
  saved = look
  try { localStorage.setItem(KEY, look) } catch { /* It then lasts until the page is closed. */ }
  tell()
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
/** The setting, and whether the page is dark now. */
export function useLook(before: 'light' | 'dark') {
  const look = lookFrom(useSyncExternalStore(subscribe, () => saved), before)
  return { look, dark: isDark(look, useSyncExternalStore(subscribe, () => !!device?.matches)) }
}

/** Colours the page, and the bar that the phone draws around it. */
export function paint(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1c4a78' : '#7fd3ff')
}

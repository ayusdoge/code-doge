import { useSyncExternalStore } from 'react'
import type { Cloud, User } from './cloud'
import { cardOf, tidyName, type Card } from './coins'
import { mergeProgress, same } from './merge'
import { day, empty, get, getLink, parseProgress, replace, subscribe } from './store'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID,
}
/** False until the Firebase details are in .env. The app then works as before, without a sign-in button. */
export const accountsOn = Object.values(config).every(Boolean)

export type Account = {
  /** `waiting` means Firebase is still loading, or has not said yet who is signed in. */
  is: 'waiting' | 'out' | 'in'
  name: string; email: string
  save: 'saving' | 'saved' | 'failed'
  message: string
}
let account: Account = { is: 'waiting', name: '', email: '', save: 'saving', message: '' }
const listeners = new Set<() => void>()
const set = (change: Partial<Account>) => { account = { ...account, ...change }; listeners.forEach((f) => f()) }
export const useAccount = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => account)
/** The name others see: the one the learner chose, or their first name from Google. */
export const shownName = (chosen: string, google = account.name) => chosen || tidyName(google.split(' ')[0] ?? '') || 'Learner'
/** Known at once from this browser, before Firebase has loaded. */
export const useSignedIn = () => useSyncExternalStore(subscribe, () => !!getLink())

const REASONS: Record<string, string> = {
  'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/user-cancelled': '',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.',
  'auth/network-request-failed': 'We could not reach Google. Check your internet and try again.',
  'auth/user-mismatch': 'That is a different Google account. Choose the one you are signed in with.',
  'auth/unauthorized-domain': 'Sign-in is not switched on for this web address yet.',
  'auth/operation-not-allowed': 'Google sign-in is not switched on yet.',
  'auth/configuration-not-found': 'Google sign-in is not switched on yet.',
  'too-big': 'You have more saved code than an account can hold. Use Start over on a few old exercises. Everything is still saved in this browser.',
  unreadable: 'The copy in your account was saved by a newer version of Code Doge. Reload this page to get it.',
}
const codeOf = (e: unknown) => (e as { code?: string })?.code ?? ''
const explain = (e: unknown, otherwise: string) => REASONS[codeOf(e)] ?? otherwise

let cloud: Promise<Cloud> | null = null
/** Loads Firebase once. A failed download can be tried again. */
export function start() {
  if (!accountsOn) return Promise.reject(new Error('Accounts are off'))
  return (cloud ??= import('./cloud').then(({ connect }) => {
    const c = connect(config)
    c.watch((user) => {
      if (!user) return set({ is: 'out', name: '', email: '', save: 'saving' })
      show(user)
      sync(true)
    })
    return c
  }).catch((e) => { cloud = null; set({ is: 'out', message: 'We could not reach the sign-in service. Check your internet and reload the page.' }); throw e }))
}
const show = (user: User) => set({ is: 'in', name: user.displayName ?? '', email: user.email ?? '', message: '' })

/** One at a time, across every open tab. */
let queue: Promise<unknown> = Promise.resolve()
function alone<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(() => (navigator.locks ? navigator.locks.request('code-doge-account', job) : job())) as Promise<T>
  queue = next.catch(() => {})
  return next
}

/** The friend code, and the card that was last saved with it. */
let shared: { uid: string; code: string; card: Card } | null = null
/** One at a time, so a page and a save do not both write the same card. */
let sharing: Promise<unknown> = Promise.resolve()
/** Brings the card friends see up to date. Progress is safe without it, so a failure here never says "not saved". */
export function shareCard(renew = false) {
  const next = sharing.then(() => shareNow(renew))
  sharing = next.catch(() => {})
  return next
}
async function shareNow(renew: boolean) {
  const c = await start(), user = c.user()
  if (!user) throw new Error('Not signed in')
  const card = cardOf(get(), shownName(get().name, user.displayName ?? ''), day())
  if (renew || shared?.uid !== user.uid || !same(shared.card, card)) shared = { uid: user.uid, card, code: await c.publish(user.uid, card, renew) }
  return shared.code
}

let lastSync = 0
/** Brings this browser and the account to the same progress. `first` also joins progress made before signing in. */
export const sync = (first = false) => alone(() => syncNow(first))
async function syncNow(first = false): Promise<boolean> {
  const c = await start().catch(() => null), user = c?.user()
  if (!c || !user) return false
  const link = getLink(), mine = link?.uid === user.uid
  // No link means nobody has joined this progress to an account, or another tab has just signed out.
  if (!first && !mine) return false
  set({ save: 'saving' })
  // Progress linked to someone else belongs to them and must not end up in this account.
  const here = link && !mine ? empty() : get()
  const base = mine ? link!.base : empty()
  let merged = here, gone = false
  try {
    await c.save(user.uid, (saved) => {
      gone = saved === null && mine
      if (gone) return null
      const there = saved === null ? empty() : parseProgress(saved)
      if (!there) throw Object.assign(new Error('Unreadable'), { code: 'unreadable' })
      merged = mergeProgress(base, here, there)
      return saved !== null && same(merged, there) ? null : JSON.stringify(merged)
    })
    if (gone) {
      replace(get(), null)
      await c.signOut()
      set({ message: 'This account was deleted on another device. Your progress is still in this browser.' })
      return false
    }
    if (c.user()?.uid !== user.uid) return false
    // The learner may have carried on while this was saving.
    replace(link && !mine ? merged : mergeProgress(here, get(), merged), { uid: user.uid, base: merged })
    lastSync = Date.now()
    set({ save: 'saved', message: '' })
    shareCard().catch((e) => console.warn('The profile card was not saved:', e))
    return true
  } catch (e) {
    console.warn('Progress was not saved to the account:', e)
    set({ save: 'failed', message: explain(e, navigator.onLine ? 'We could not reach your account. We will keep trying. Everything is still saved in this browser.' : 'You are offline. Everything is saved in this browser, and will go to your account when you are back online.') })
    return false
  }
}

export async function signIn() {
  set({ message: '' })
  try {
    show(await (await start()).signIn())
  } catch (e) {
    set({ message: explain(e, 'Signing in did not work. Please try again.') })
  }
}

/** Takes the progress out of this browser too, because it may be a shared computer. Returns false, and does nothing, if some of it is not in the account yet. */
export const leave = (evenIfUnsaved = false) => alone(async () => {
  if (!(await syncNow()) && !evenIfUnsaved) return false
  const { lang, theme, sound } = get()
  await (await start()).signOut()
  replace({ ...empty(), lang, theme, sound }, null)
  set({ message: '' })
  return true
})

export const deleteAccount = () => alone(async () => {
  set({ message: '' })
  try {
    const c = await start(), user = c.user()
    if (!user) return false
    await c.remove(user)
    shared = null
    replace(get(), null)
    set({ message: 'Your account and its saved copy are deleted. Your progress is still in this browser.' })
    return true
  } catch (e) {
    set({ message: explain(e, 'Deleting did not work. Please try again.') })
    return false
  }
})

/** Saves about 20 seconds after a change, so typing code does not use up the free daily limit. */
const WAIT = 20_000
export function keepInSync() {
  if (!accountsOn) return
  let timer = 0
  const unsaved = () => { const l = getLink(); return !!l && !same(get(), l.base) }
  const later = () => {
    if (!getLink()) return
    start().catch(() => {})
    timer ||= window.setTimeout(async () => {
      timer = 0
      if (unsaved() && !(await sync())) later()
    }, account.save === 'failed' ? WAIT * 3 : WAIT)
  }
  subscribe(later)
  later()
  addEventListener('online', () => { if (getLink()) sync() })
  document.addEventListener('visibilitychange', () => {
    if (getLink() && (document.hidden ? unsaved() : Date.now() - lastSync > 60_000)) sync()
  })
}

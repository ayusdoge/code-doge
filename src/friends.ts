import { useSyncExternalStore } from 'react'
import { shareCard, shownName, start } from './account'
import type { Card } from './coins'
import { get, getLink, subscribe } from './store'

/** Everything about friends that is on the screen. It is read again when a page about friends opens, not all the time, to stay inside the free limit. */
export type Friend = { uid: string; name: string; card: Card | null }
export type Friends = {
  is: 'waiting' | 'ready' | 'failed'
  code: string
  friends: Friend[]
  /** People who asked you. */
  asking: Friend[]
  /** People you asked. */
  asked: Friend[]
  message: string
}
export const MAX_FRIENDS = 50
const nothing = (): Friends => ({ is: 'waiting', code: '', friends: [], asking: [], asked: [], message: '' })
let state = nothing(), owner = '', readAt = 0
const listeners = new Set<() => void>()
const set = (change: Partial<Friends>) => { state = { ...state, ...change }; listeners.forEach((f) => f()) }
export const useFriends = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)
// Signing out, or in as someone else, clears the last person's friends from the screen.
subscribe(() => { if (owner && getLink()?.uid !== owner) { owner = ''; readAt = 0; set(nothing()) } })

const codeOf = (e: unknown) => (e as { code?: string })?.code ?? ''
const explain = (e: unknown) => codeOf(e) === 'permission-denied' ? 'That did not work. Friends may not be switched on yet, or this person has changed their code.'
  : navigator.onLine ? 'We could not reach your friends. Try again in a moment.' : 'You are offline. Friends need the internet.'

async function who() {
  const c = await start()
  await c.ready()
  const uid = c.user()?.uid
  if (!uid || getLink()?.uid !== uid) throw new Error('Not signed in')
  return { c, uid }
}

/** Reads the list and each friend's card. Within a minute the last answer is used again. */
export async function loadFriends(now = false) {
  if (!now && Date.now() - readAt < 60_000) return
  readAt = Date.now()
  try {
    const { c, uid } = await who()
    owner = uid
    const code = await shareCard()
    const pairs = await c.pairs(uid)
    const other = (users: string[]) => users.find((u) => u !== uid)!
    const waiting = pairs.filter((p) => p.state === 'asked')
    const friends = await Promise.all(pairs.filter((p) => p.state === 'friends').slice(0, MAX_FRIENDS).map(async (p) => {
      const id = other(p.users), card = await c.card(id).catch(() => null)
      return { uid: id, name: card?.name ?? (p.from === uid ? p.toName : p.fromName), card }
    }))
    if (owner !== uid) return
    set({
      is: 'ready', code, friends, message: '',
      asking: waiting.filter((p) => p.from !== uid).map((p) => ({ uid: other(p.users), name: p.fromName, card: null })),
      asked: waiting.filter((p) => p.from === uid).map((p) => ({ uid: other(p.users), name: p.toName, card: null })),
    })
  } catch (e) {
    readAt = 0
    set({ is: state.is === 'ready' ? 'ready' : 'failed', message: explain(e) })
  }
}

/** Runs one change, then reads the list again. Gives false if it did not work. */
async function change(job: (c: Awaited<ReturnType<typeof start>>, uid: string) => Promise<unknown>) {
  try {
    const { c, uid } = await who()
    await job(c, uid)
    await loadFriends(true)
    return true
  } catch (e) {
    set({ message: explain(e) })
    return false
  }
}
export const accept = (friend: string) => change((c, uid) => c.accept(uid, friend))
export const part = (friend: string) => change((c, uid) => c.part(uid, friend))
export const newCode = () => change(() => shareCard(true))

/** A code as it was typed, or a whole link that was pasted. */
export const readCode = (text: string) => (text.trim().split('/').at(-1) ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
export type Found = { is: 'person'; uid: string; name: string; code: string } | { is: 'nobody' | 'you' | 'already' | 'failed'; message: string }
export async function findPerson(typed: string): Promise<Found> {
  const code = readCode(typed)
  if (!/^[A-Z2-9]{8}$/.test(code)) return { is: 'nobody', message: 'A friend code has 8 letters and numbers. Check it and try again.' }
  try {
    const { c, uid } = await who()
    const person = await c.whose(code)
    if (!person) return { is: 'nobody', message: 'Nobody has this code. Your friend may have changed it, so ask them for the new one.' }
    if (person.uid === uid) return { is: 'you', message: 'That is your own code. Send it to a friend instead.' }
    if (state.friends.some((f) => f.uid === person.uid)) return { is: 'already', message: `You and ${person.name} are already friends.` }
    return { is: 'person', ...person, code }
  } catch (e) {
    return { is: 'failed', message: explain(e) }
  }
}
/** Gives what happened: `friends` at once if they had already asked, otherwise `asked`. */
export async function ask(person: { uid: string; name: string; code: string }) {
  let result: 'asked' | 'friends' | '' = ''
  await change(async (c, uid) => { result = await c.ask(uid, shownName(get().name), person, person.code) })
  return result
}

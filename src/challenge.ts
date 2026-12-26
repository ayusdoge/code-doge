import { tidyName } from './coins.ts'

/** A challenge travels inside its link, so it needs no server and no account. */
export type Score = { name: string; right: number; seconds: number }
export type Duel = { keys: string[]; from: Score; reply?: Score }
export const ROUNDS = 5
const VERSION = '1', MAX_LINK = 2000, MAX_SECONDS = 3600

const pack = ({ name, right, seconds }: Score) => [name, right, seconds]
export function encodeDuel({ keys, from, reply }: Duel) {
  const bytes = new TextEncoder().encode(JSON.stringify([keys, pack(from), ...(reply ? [pack(reply)] : [])]))
  return VERSION + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function score(v: unknown): Score {
  if (!Array.isArray(v) || v.length !== 3) throw new Error('Wrong shape')
  const [name, right, seconds] = v
  const ok = typeof name === 'string' && Number.isInteger(right) && right >= 0 && right <= ROUNDS && Number.isInteger(seconds) && seconds >= 0 && seconds <= MAX_SECONDS
  if (!ok) throw new Error('Wrong shape')
  return { name: tidyName(name) || 'A friend', right, seconds }
}
/** Links come from strangers, so every part is checked. Throws if anything is off. */
export function decodeDuel(payload: string): Duel {
  if (payload.length > MAX_LINK || payload[0] !== VERSION || !/^[\w-]+$/.test(payload)) throw new Error('Not a challenge')
  const bytes = Uint8Array.from(atob(payload.slice(1).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!Array.isArray(data) || data.length < 2 || data.length > 3) throw new Error('Wrong shape')
  const [keys, from, reply] = data
  if (!Array.isArray(keys) || keys.length !== ROUNDS || new Set(keys).size !== ROUNDS || !keys.every((k) => typeof k === 'string' && /^[\w-]{1,60}#\d{1,2}$/.test(k))) throw new Error('Wrong shape')
  return { keys, from: score(from), ...(reply !== undefined && { reply: score(reply) }) }
}

/** More right answers win. With the same number, the faster one does. */
export const winner = (a: Score, b: Score): 'a' | 'b' | 'both' =>
  a.right !== b.right ? (a.right > b.right ? 'a' : 'b') : a.seconds !== b.seconds ? (a.seconds < b.seconds ? 'a' : 'b') : 'both'
export const inTime = (s: number) => (s < 60 ? `${s} ${s === 1 ? 'second' : 'seconds'}` : `${Math.floor(s / 60)} min ${s % 60} s`)
export const asSeconds = (ms: number) => Math.min(MAX_SECONDS, Math.max(1, Math.round(ms / 1000)))

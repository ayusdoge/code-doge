/** Codes that give Doge coins. This file is public, so it holds only a slow hash of each code, never the code itself.
    `npm run code -- 1000 friends` makes a new code and prints the line to add here. Taking a line out ends that code.
    Each person can use a code once. The id is what their progress remembers, so never use one twice. */
export type Code = { id: string; coins: number; hash: string }
export const CODES: Code[] = [
  { id: 'friends', coins: 1000, hash: '903eec47dacccf5f36b09c9c6db8ece670655f7275a713330a527c3848d79e69' },
]

const ROUNDS = 300_000
/** Small letters, spaces and dashes make no difference. */
export const plainCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '')

export async function hashCode(typed: string) {
  const text = new TextEncoder(), key = await crypto.subtle.importKey('raw', text.encode(plainCode(typed)), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('code-doge'), iterations: ROUNDS }, key, 256)
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('')
}
export async function findCode(typed: string, list = CODES) {
  if (!plainCode(typed)) return undefined
  const hash = await hashCode(typed)
  return list.find((c) => c.hash === hash)
}

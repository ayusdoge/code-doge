import type { Viz } from './types'

export type Shared = { code: string; stdin: string; viz?: Viz }

/** First character of every payload. Change it when the format changes, so old links are not misread. */
const VERSION = '1'
export const MAX_URL = 8000
/** Deflate can shrink text a thousand times, so the unpacked size needs its own limit. */
export const MAX_BYTES = 200_000

const isName = (v: unknown) => typeof v === 'string' && v.length <= 100
const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const HINTS = new Map<string, (v: unknown) => boolean>([
  ['as', (v) => ['bars', 'array', 'graph', 'heap', 'grid'].includes(v as string)],
  ['pointers', (v) => Array.isArray(v) && v.length <= 20 && v.every(isName)],
  ['current', isName], ['visited', isName], ['row', isName], ['col', isName],
  ['base', (v) => v === 0 || v === 1],
])
const isViz = (v: unknown): v is Viz => isMap(v) && Object.keys(v).length <= 50
  && Object.entries(v).every(([name, hint]) => isName(name) && isMap(hint) && Object.entries(hint).every(([k, x]) => HINTS.get(k)?.(x)))

/** Reads a stream to the end, but gives up as soon as it holds more than MAX_BYTES. */
async function readAll(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader(), parts: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return new Uint8Array(await new Blob(parts).arrayBuffer())
    size += value.length
    if (size > MAX_BYTES) {
      reader.cancel().catch(() => {})
      throw new Error('Too much text in the link')
    }
    parts.push(new Uint8Array(value))
  }
}

/** The full link, or null when the code is too long for one. `page` is the app's address without a hash. */
export async function shareLink({ code, stdin, viz }: Shared, page: string): Promise<string | null> {
  const text = new Blob([JSON.stringify({ c: code, s: stdin || undefined, v: viz })])
  if (text.size > MAX_BYTES) return null
  const packed = new Uint8Array(await new Response(text.stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
  const base64 = btoa(Array.from(packed, (b) => String.fromCharCode(b)).join(''))
  const url = `${page}#/shared/${VERSION}${base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
  return url.length > MAX_URL ? null : url
}

/** Links come from strangers, so every size and type is checked. Throws if anything is off. */
export async function decode(payload: string): Promise<Shared> {
  if (payload.length > MAX_URL || payload[0] !== VERSION || !/^[\w-]+$/.test(payload)) throw new Error('Not a Code Doge link')
  const bytes = Uint8Array.from(atob(payload.slice(1).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const text = await readAll(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(text))
  if (!isMap(data)) throw new Error('Wrong shape')
  const { c: code, s: stdin = '', v: viz } = data
  if (typeof code !== 'string' || typeof stdin !== 'string' || !(viz === undefined || isViz(viz))) throw new Error('Wrong shape')
  return { code, stdin, viz }
}

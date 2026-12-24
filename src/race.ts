export type Data = { list: number[]; target?: number }
export type SortKind = 'shuffled' | 'nearly' | 'reversed' | 'repeats'
export type SearchKind = 'start' | 'end' | 'missing'

/** Places from 0 are in the main list, places from its length are in the spare copy, -1 is not in a list. */
export type Event =
  | ['c', number, number, number, number]
  | ['w', number, number]
  | ['f', ...number[]]
  | ['r', number, number]
export type Recording = { ops: number; list: number[]; found: number | null; events: Event[] }
export type Mark = Extract<Event, ['c' | 'w', ...any]>
/** What a lane looks like after `n` counted operations, for frame number n. */
export type Frame = { list: number[]; spare: (number | null)[]; final: boolean[]; lo: number; hi: number; mark: Mark | null }

export function sortData(kind: SortKind, n: number, random = Math.random): Data {
  const list = Array.from({ length: n }, (_, i) => i + 1)
  const swap = (i: number, j: number) => { [list[i], list[j]] = [list[j], list[i]] }
  if (kind === 'reversed') return { list: list.reverse() }
  if (kind === 'nearly') {
    for (let k = 0; k < n / 8; k++) { const i = k * 8 + Math.floor(random() * 7); swap(i, i + 1) }
    return { list }
  }
  for (let i = n - 1; i > 0; i--) swap(i, Math.floor(random() * (i + 1)))
  return { list: kind === 'repeats' ? list.map((v) => Math.ceil((v * 4) / n) * (n / 4)) : list }
}

export function searchData(kind: SearchKind, n: number, random = Math.random): Data {
  // No item is a multiple of 3, so a multiple of 3 is always missing.
  const list = Array.from({ length: n }, (_, i) => 3 * i + 1 + Math.floor(random() * 2))
  const near = Math.floor(n / 8)
  return { list, target: kind === 'start' ? list[near] : kind === 'end' ? list[n - 1 - near] : 3 * (1 + Math.floor(random() * (n - 1))) }
}

export function frames(start: number[], events: Event[]): Frame[] {
  const n = start.length
  let now: Frame = { list: start, spare: Array(n).fill(null), final: Array(n).fill(false), lo: 0, hi: n - 1, mark: null }
  const all = [now]
  for (const e of events) {
    if (e[0] === 'f') {
      const places = e.slice(1)
      now = { ...now, final: now.final.map((f, i) => f || places.includes(i)) }
    } else if (e[0] === 'r') now = { ...now, lo: e[1], hi: e[2] }
    else if (e[0] === 'c') now = { ...now, mark: e }
    else {
      const [, place, value] = e
      // A copy that does not carry on from the last one is a new spare list.
      const fresh = place >= n && !(now.mark?.[0] === 'w' && now.mark[1] >= n)
      now = {
        ...now, mark: e,
        list: place < n ? now.list.with(place, value) : now.list,
        spare: place < n ? now.spare : (fresh ? Array(n).fill(null) : now.spare).with(place - n, value),
      }
    }
    // Marking and narrowing are free, so they belong to the operation before them.
    if (e[0] === 'f' || e[0] === 'r') all[all.length - 1] = now
    else all.push(now)
  }
  return all
}

/** The faster lane waits on its last frame while the other one works. */
export const frameAt = (all: Frame[], op: number) => all[Math.min(op, all.length - 1)]

/** The places an operation touches. An item whose place was already overwritten is held aside, so it has none. */
export function touched({ mark, list, spare }: Frame): number[] {
  if (!mark) return []
  if (mark[0] === 'w') return [mark[1]]
  const holds = (place: number, value: number) => place >= 0 && (place < list.length ? list[place] : spare[place - list.length]) === value
  return [...(holds(mark[1], mark[2]) ? [mark[1]] : []), ...(holds(mark[3], mark[4]) ? [mark[3]] : [])]
}

export function describe({ mark, list }: Frame): string {
  if (!mark) return 'Ready.'
  if (mark[0] === 'c') return `Compares ${mark[2]} with ${mark[4]}.`
  return mark[1] < list.length ? `Writes ${mark[2]} at position ${mark[1]}.` : `Copies ${mark[2]} to the spare list.`
}

/** 0 or 1 for the lane with fewer operations, null for a tie. */
export const winner = (a: number, b: number) => (a === b ? null : a < b ? 0 : 1)

const plural = (n: number) => `${n} ${n === 1 ? 'operation' : 'operations'}`

export function outcome(names: string[], ops: number[]): string {
  const w = winner(ops[0], ops[1])
  if (w === null) return `It is a tie. Both needed ${plural(ops[0])}.`
  const more = ops[1 - w] - ops[w]
  const close = more <= ops[1 - w] / 10 ? 'It was close: ' : ''
  return `${close}${names[w]} needed ${plural(ops[w])} and ${names[1 - w].toLowerCase()} needed ${ops[1 - w]}, which is ${more} more.`
}

const times = (from: number, to: number) => {
  if (from === to) return 'the same amount of work'
  const r = to / from
  if (Math.abs(r - 1) < 0.05) return 'about the same amount of work'
  return r < 1 ? 'less work this time' : `about ${r.toFixed(1).replace('.0', '')} times the work`
}

/** Built only from counts measured on a list of `size` and on another one twice as long. */
export function growth(names: string[], ops: number[], bigger: number[], size: number): string {
  const lane = (i: number) => `${names[i]} went from ${ops[i]} to ${bigger[i]}, ${times(ops[i], bigger[i])}.`
  const w = winner(bigger[0], bigger[1])
  const then = w === null ? 'At that size they tie.' : `At that size ${names[w].toLowerCase()} ${w === winner(ops[0], ops[1]) ? 'still wins' : 'wins'}.`
  return `We also ran both on ${size * 2} numbers of the same kind. ${lane(0)} ${lane(1)} ${then}`
}

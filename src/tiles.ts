import type { Problem } from './types'

/** The lines of a solution as tiles, or null when there are too few to arrange or too many to fit on a phone. */
export function tilesFor(p: Problem): string[] | null {
  const lines = p.solution.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() && !l.trim().startsWith('#'))
  // Text over several lines breaks if its lines are moved, or if a blank one is left out.
  if (/"""|'''/.test(p.solution)) return null
  return lines.length >= 3 && lines.length <= 8 && lines.every((l) => l.length <= 44) ? lines : null
}

/** Mixed up, and never in the finished order. The same problem always gives the same mix. */
export function mix(lines: string[]): number[] {
  const order = lines.map((_, i) => i)
  let seed = lines.join('\n').split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]]
  }
  return order.map((i) => lines[i]).join('\n') === lines.join('\n') ? order.reverse() : order
}

/** Where a dragged tile would land: on another tile, between two lines, or back with the unused ones. */
export type Drop = { on: number } | { at: number } | 'out'
/** The program after tile `id` is dropped. On another tile they trade places; an unused tile sends that one back. */
export function place(used: number[], id: number, drop: Drop): number[] {
  const from = used.indexOf(id)
  if (drop === 'out') return used.filter((x) => x !== id)
  if ('on' in drop) return used.map((x) => (x === drop.on ? id : x === id ? drop.on : x))
  const rest = used.filter((x) => x !== id), at = from >= 0 && from < drop.at ? drop.at - 1 : drop.at
  return [...rest.slice(0, at), id, ...rest.slice(at)]
}

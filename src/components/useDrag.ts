import { useLayoutEffect, useRef, useState, type PointerEvent as Press, type RefObject } from 'react'
import type { Drop } from '../tiles'

type Box = { left: number; top: number; right: number; bottom: number }
/** Measured on the page and not on the screen, so it stays right while the page scrolls. */
const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect()
  return { left: r.left + scrollX, top: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY }
}
const inside = (b: Box, x: number, y: number, more = 0) => x > b.left - more && x < b.right + more && y > b.top - more && y < b.bottom + more
const same = (a: Drop | null, b: Drop | null) => JSON.stringify(a) === JSON.stringify(b)
/** The top and bottom of a line mean "between the lines". Its middle means "trade places". */
const EDGE = 0.28
/** A finger has to rest this long, so that swiping over the tiles still scrolls the page. */
const HOLD = 180

/** Dragging code tiles with a mouse, a finger or a pen. `drop` is where the tile would land now, for drawing. */
export function useDrag({ used, off, program, tray, onDrop }: {
  used: number[]; off: boolean; program: RefObject<HTMLElement | null>; tray: RefObject<HTMLElement | null>
  onDrop: (id: number, drop: Drop) => void
}) {
  const tiles = useRef(new Map<number, HTMLElement>())
  const [dragging, setDragging] = useState<number | null>(null)
  const [drop, setDrop] = useState<Drop | null>(null)
  /** The click that follows a drag must not also count as a tap. */
  const dragged = useRef(false)
  const end = useRef<(() => void) | null>(null)

  // Tiles glide from where they were to where they are now.
  const before = useRef(new Map<number, Box>())
  useLayoutEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const [id, el] of tiles.current) {
      const was = before.current.get(id), now = boxOf(el)
      if (was && !calm && (was.left !== now.left || was.top !== now.top))
        el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    }
    before.current = new Map()
  }, [used])
  const remember = () => { if (!before.current.size) before.current = new Map([...tiles.current].map(([id, el]) => [id, boxOf(el)])) }
  useLayoutEffect(() => () => end.current?.(), [])

  function press(e: Press<HTMLElement>, id: number) {
    if (off || e.button !== 0 || end.current) return
    dragged.current = false
    const tile = e.currentTarget, finger = e.pointerType !== 'mouse', { pointerId } = e
    const start = { x: e.clientX + scrollX, y: e.clientY + scrollY }
    let x = e.clientX, y = e.clientY, on = false, frame = 0, now: Drop | null = null
    let rows: { id: number; box: Box }[] = [], list: Box, rest: Box | null

    const find = (px: number, py: number): Drop | null => {
      if (inside(list, px, py, 12)) {
        const row = rows.find((r) => py >= r.box.top && py <= r.box.bottom), edge = row ? (row.box.bottom - row.box.top) * EDGE : 0
        if (row && py > row.box.top + edge && py < row.box.bottom - edge) return row.id === id ? null : { on: row.id }
        const at = rows.filter((r) => (r.box.top + r.box.bottom) / 2 < py).length, from = used.indexOf(id)
        return from >= 0 && (at === from || at === from + 1) ? null : { at }
      }
      return used.includes(id) && rest && inside(rest, px, py, 12) ? 'out' : null
    }
    const draw = () => {
      // Near the top or bottom of the screen the page follows along.
      const pull = y < 70 ? y - 70 : y > innerHeight - 70 ? y - innerHeight + 70 : 0
      if (pull) scrollBy({ top: pull / 5, behavior: 'instant' })
      tile.style.transform = `translate(${x + scrollX - start.x}px, ${y + scrollY - start.y}px) scale(1.04)`
      const next = find(x + scrollX, y + scrollY)
      if (!same(now, next)) setDrop(now = next)
      frame = requestAnimationFrame(draw)
    }
    const lift = () => {
      on = dragged.current = true
      // Buttons ease into place, which would make the tile lag behind the pointer.
      tile.style.transition = 'none'
      // Someone quick can grab a tile while others still glide, and those would be measured in the wrong place.
      for (const el of tiles.current.values()) for (const a of el.getAnimations()) a.finish()
      list = boxOf(program.current!); rest = tray.current && boxOf(tray.current)
      rows = used.map((i) => ({ id: i, box: boxOf(tiles.current.get(i)!) }))
      setDragging(id)
      draw()
    }
    const hold = finger ? window.setTimeout(lift, HOLD) : 0
    const stop = (keep: boolean) => {
      clearTimeout(hold); cancelAnimationFrame(frame)
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel)
      removeEventListener('keydown', key); removeEventListener('touchmove', still)
      end.current = null
      if (!on) return
      setTimeout(() => { dragged.current = false; tile.style.transition = '' })
      remember()
      tile.style.transform = ''
      setDragging(null); setDrop(null)
      if (keep && now) return onDrop(id, now)
      // Nothing changed, so it glides back by itself.
      const was = before.current.get(id)!, home = boxOf(tile)
      before.current = new Map()
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) tile.animate([{ transform: `translate(${was.left - home.left}px, ${was.top - home.top}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' })
    }
    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointerId) return
      x = m.clientX; y = m.clientY
      if (on) return
      const far = Math.hypot(x + scrollX - start.x, y + scrollY - start.y)
      if (finger ? far > 10 : far > 5) finger ? stop(false) : lift()
    }
    const up = (m: PointerEvent) => { if (m.pointerId === pointerId) stop(true) }
    const cancel = (m: PointerEvent) => { if (m.pointerId === pointerId) stop(false) }
    const key = (k: KeyboardEvent) => { if (k.key === 'Escape') stop(false) }
    const still = (t: TouchEvent) => { if (on) t.preventDefault() }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    addEventListener('keydown', key); addEventListener('touchmove', still, { passive: false })
    end.current = () => stop(false)
  }

  /** Everything a tile needs. `tap` is what a plain click does. */
  const tile = (id: number, tap: () => void) => ({
    ref: (el: HTMLElement | null) => { if (el) tiles.current.set(id, el); else tiles.current.delete(id) },
    onPointerDown: (e: Press<HTMLElement>) => press(e, id),
    onClick: () => { if (!dragged.current) tap(); dragged.current = false },
    onContextMenu: (e: { preventDefault: () => void }) => { if (end.current) e.preventDefault() },
  })
  return { tile, dragging, drop, remember, focus: (id: number) => tiles.current.get(id)?.focus() }
}

import { useEffect, useState } from 'react'
import type { Bug, DailyPuzzle, Lesson, PlacementQuestion, PracticeItem, Stage } from './types'

const cache = new Map<string, Promise<unknown>>()
function load<T>(path: string): Promise<T> {
  let p = cache.get(path)
  if (!p) {
    p = fetch(`/content/${path}`).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return p as Promise<T>
}

const COLOURS = ['--sun', '--tomato', '--sky', '--leaf', '--mango', '--candy']
export const stageColour = (i: number) => `var(${COLOURS[i % COLOURS.length]})`

export const loadStages = () => load<Stage[]>('index.json')
export const loadLesson = (id: string) => load<Lesson>(`lessons/${id}.json`)
export const loadPractice = () => load<PracticeItem[]>('practice.json')
export const loadBugs = () => load<Bug[]>('bugs.json')
export const loadDaily = () => load<DailyPuzzle[]>('daily.json')
export const loadPlacement = () => load<PlacementQuestion[]>('placement.json')

export function useLoad<T>(get: () => Promise<T>, key: string) {
  const [s, set] = useState<{ key: string; data?: T; failed?: boolean }>({ key })
  useEffect(() => {
    let live = true
    get().then((data) => live && set({ key, data }), () => live && set({ key, failed: true }))
    return () => { live = false }
  }, [key])
  return s.key === key ? s : { key, data: undefined, failed: false }
}

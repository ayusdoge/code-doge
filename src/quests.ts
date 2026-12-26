import { addDays } from './coins.ts'
import type { Progress } from './store'

/** Three small quests a day, the same ones for everybody. Nothing here touches the browser, so the tests can run it.
    What was done is kept in `counts`, under `DATE:kind` for one day and `ever:kind` for good. */
type Lessons = { lessons: { id: string }[] }[]
export type Quest = { id: string; title: string; target: number; to: string; now: number }
type Kind = Omit<Quest, 'now'> & { count: (p: Progress, date: string) => number }

const on = (dates: Record<string, string>, date: string) => Object.values(dates).filter((d) => d === date).length
const counted = (kind: string) => (p: Progress, date: string) => p.counts[`${date}:${kind}`] ?? 0
const LESSON: Kind = { id: 'lesson', title: 'Finish a lesson', target: 1, to: '#/', count: (p, d) => on(p.lessons, d) }
const SOLVE: Kind = { id: 'solve', title: 'Solve a coding problem', target: 1, to: '#/practice', count: (p, d) => on(p.solved, d) }
const POOL: Kind[][] = [
  [LESSON, SOLVE, { id: 'daily', title: "Try today's puzzle", target: 1, to: '#/daily', count: (p, d) => (d in p.daily ? 1 : 0) }],
  [{ id: 'right', title: 'Get 8 answers right', target: 8, to: '#/revise', count: counted('right') }, { id: 'best', title: 'Get 4 right in a row', target: 4, to: '#/revise', count: counted('best') }],
  [{ id: 'watch', title: 'Watch a program move', target: 1, to: '#/play', count: counted('watch') }, { id: 'run', title: 'Run your code 3 times', target: 3, to: '#/play', count: counted('run') }],
]
export const QUEST_COINS = 10, ALL_COINS = 20

export function questsOn(p: Progress, date: string, stages: Lessons): Quest[] {
  const turn = Math.round(Date.parse(date) / 86_400_000)
  // Someone who had finished every lesson before this day cannot finish another.
  const none = stages.length > 0 && stages.every((s) => s.lessons.every((l) => p.lessons[l.id] < date))
  return POOL.map((kinds, i) => {
    const kind = kinds[Math.floor(turn / (i === 2 ? 2 : 1)) % kinds.length]
    const { count, ...q } = kind === LESSON && none ? SOLVE : kind
    return { ...q, now: Math.min(q.target, count(p, date)) }
  })
}

/** Chests for finished quests. Yesterday's stay for one more day, for whoever finished them late at night. */
export const questChests = (p: Progress, today: string, stages: Lessons) => [addDays(today, -1), today].flatMap((date) => {
  const done = questsOn(p, date, stages).filter((q) => q.now >= q.target)
  return [...done.map((q) => `quest:${date}:${q.id}`), ...(done.length === POOL.length ? [`quests:${date}`] : [])]
})

/** Sets counts, and drops days that no quest looks at any more. */
export const withCounts = (counts: Progress['counts'], today: string, change: Record<string, number>) => {
  const keep = [addDays(today, -1), today, 'ever']
  return Object.fromEntries(Object.entries({ ...counts, ...change }).filter(([k]) => keep.includes(k.split(':')[0])))
}
/** One more answer: the number right today, the run going on now, and the best run of the day. */
export function afterAnswer(counts: Progress['counts'], today: string, right: boolean) {
  const n = (kind: string) => counts[`${today}:${kind}`] ?? 0, run = right ? n('now') + 1 : 0
  return withCounts(counts, today, { [`${today}:right`]: n('right') + (right ? 1 : 0), [`${today}:now`]: run, [`${today}:best`]: Math.max(n('best'), run) })
}

import { addDays, FREEZE } from './coins.ts'
import type { Progress } from './store'

/** Tags for Doge's collar. They follow from the progress itself, so there is nothing to save or to lose. */
export type Badge = { id: string; name: string; how: string; tag: string; shape: 'round' | 'bone' | 'star'; now: number; target: number }
type Stages = { lessons: { id: string }[] }[]

/** The longest streak there ever was. A streak that ended does not take its tag away. */
export function bestStreak(p: Pick<Progress, 'days' | 'frozen'>) {
  const learned = new Set(p.days), kept = new Set([...p.days, ...Object.keys(p.frozen)])
  let best = 0
  for (const first of kept) {
    if (kept.has(addDays(first, -1))) continue
    let n = 0
    for (let d = first; kept.has(d); d = addDays(d, 1)) if (learned.has(d)) n++
    best = Math.max(best, n)
  }
  return best
}

export function badges(p: Progress, stages: Stages): Badge[] {
  const all = stages.flatMap((s) => s.lessons), lessons = all.filter((l) => p.lessons[l.id]).length
  const whole = stages.filter((s) => s.lessons.length && s.lessons.every((l) => p.lessons[l.id])).length
  const solved = Object.keys(p.solved).length, days = bestStreak(p), puzzles = Object.values(p.daily).filter(Boolean).length
  const clothes = Object.values(p.buys).filter((b) => b.item !== FREEZE).length
  const perfect = p.exams.filter((e) => { const t = Object.values(e.topics); return t.length > 0 && t.every((x) => x.right === x.total) }).length
  const list: [string, string, string, string, Badge['shape'], number, number][] = [
    ['first', 'Such start', 'Finish your first lesson', '1', 'round', lessons, 1],
    ['ten', 'Very student', 'Finish 10 lessons', '10', 'round', lessons, 10],
    ['half', 'Much wise', `Finish ${Math.ceil(all.length / 2)} lessons`, '½', 'round', lessons, Math.ceil(all.length / 2)],
    ['every', 'Top dog', 'Finish every lesson', 'A–Z', 'star', lessons, all.length],
    ['stage', 'One stage down', 'Finish a whole stage', 'I', 'bone', whole, 1],
    ['stages', 'Good climber', 'Finish 5 stages', 'V', 'bone', whole, 5],
    ['days3', 'Warm paws', 'Learn 3 days in a row', '3', 'bone', days, 3],
    ['days7', 'Week of wow', 'Learn 7 days in a row', '7', 'bone', days, 7],
    ['days30', 'Loyal friend', 'Learn 30 days in a row', '30', 'star', days, 30],
    ['solve10', 'Code digger', 'Solve 10 problems', '10', 'round', solved, 10],
    ['solve100', 'Deep digger', 'Solve 100 problems', '100', 'star', solved, 100],
    ['bugs', 'Bug sniffer', 'Fix 5 bugs', 'bug', 'round', Object.keys(p.solved).filter((k) => k.startsWith('bug/')).length, 5],
    ['puzzles', 'Daily brain', 'Get 5 daily puzzles right', '?', 'round', puzzles, 5],
    ['exam', 'Full marks', 'Get every answer right in an exam', '✓', 'star', perfect, 1],
    ['duel', 'Friendly bite', "Beat a friend's challenge", 'vs', 'bone', p.counts['ever:duels'] ?? 0, 1],
    ['dress', 'So fashion', 'Buy something for Doge to wear', '♥', 'round', clothes, 1],
  ]
  return list.map(([id, name, how, tag, shape, now, target]) => ({ id, name, how, tag, shape, now: Math.min(now, target), target }))
}
export const has = (b: Badge) => b.target > 0 && b.now >= b.target

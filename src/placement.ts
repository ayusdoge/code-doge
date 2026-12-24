import type { LessonInfo, Stage } from './types'

export type Step = { done: false; stage: number; n: number } | { done: true; known: number }

/**
 * The rule: a stage is settled by the best of three, so two right means known and two wrong means not known yet.
 * One slip or one lucky guess can therefore never settle it. We ask stage 1 first, and stop there if it is new.
 * After that we keep halving the gap between the last known stage and the first unknown one, at most 15 questions.
 * `answers` holds every answer so far in order. The result is the next question to ask, or how many stages are known.
 */
export function nextStep(total: number, answers: boolean[]): Step {
  let known = 0, unknown = total + 1, i = 0
  while (known + 1 < unknown) {
    const stage = known ? Math.ceil((known + unknown) / 2) : 1
    let right = 0, wrong = 0
    while (right < 2 && wrong < 2) {
      if (i === answers.length) return { done: false, stage: stage - 1, n: right + wrong }
      if (answers[i++]) right++; else wrong++
    }
    if (right === 2) known = stage; else unknown = stage
  }
  return { done: true, known }
}

/** The first unfinished lesson from that stage on. If all of those are finished, the first unfinished one anywhere. */
export function pickLesson(stages: Stage[], from: number, finished: Record<string, string>): { stage: Stage; lesson: LessonInfo } | undefined {
  const open = (list: Stage[]) => list.flatMap((stage) => stage.lessons.map((lesson) => ({ stage, lesson }))).find((x) => !finished[x.lesson.id])
  return open(stages.slice(from)) ?? open(stages)
}

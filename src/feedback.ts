import { address } from './online'
import { day } from './store'
import { pageName } from './visits'

/** The same limit is in database.rules.json. */
export const LONGEST = 1000
export type About = 'idea' | 'problem' | 'other'
export const feedbackOn = !!address

/** Leaves a message that only the people who run Code Doge can read. It holds no name or account. */
export async function sendFeedback(about: About, text: string) {
  const to = new URL(address!)
  to.pathname = '/feedback.json'
  const answer = await fetch(to, {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ about, text, page: pageName(location.hash), day: day(), at: { '.sv': 'timestamp' } }),
  })
  if (!answer.ok) throw new Error(`Feedback was refused: ${answer.status}`)
}

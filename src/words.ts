/** What Doge says. He talks like the meme, and the plain meaning always stands next to it. */
/** How he acts a line out. The movements are in components/Doge.css. */
export type Act = 'leap' | 'bow' | 'conduct' | 'tear' | 'bonk' | 'faint' | 'shake'
const RIGHT = ['Much correct.', 'Such logic.', 'Very code.', 'Wow. So right.', 'Many smart.']
const WRONG = ['Bonk.', 'Much oops.', 'Such trick question.', 'So close. Very almost.']
export const FINISHED = 'Wow. Much finish. Such treats.'
const ACTS: Record<string, Act> = {
  'Much correct.': 'leap', 'Such logic.': 'conduct', 'Very code.': 'bow', 'Wow. So right.': 'tear', 'Many smart.': 'leap',
  'Bonk.': 'bonk', 'Much oops.': 'shake', 'Such trick question.': 'faint', 'So close. Very almost.': 'shake', [FINISHED]: 'conduct',
}
export const actOf = (line: string): Act | undefined => ACTS[line]
/** Every line has a recording in public/sounds. */
export const LINES = [...RIGHT, ...WRONG, FINISHED]
/** "Bonk." becomes bonk, "Such logic." becomes such-logic. */
export const soundFile = (line: string) => line.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')

const from = (list: string[], key: string) => list[[...key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length]
/** The same question always gets the same words, so nothing changes while it is on the screen. */
export const praise = (key: string) => from(RIGHT, key)
export const bonk = (key: string) => from(WRONG, key)

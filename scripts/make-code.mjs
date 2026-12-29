// Makes a redeem code: npm run code -- 1000 friends
import { randomInt } from 'node:crypto'
import { CODES, hashCode } from '../src/codes.ts'

const [amount, id] = process.argv.slice(2), coins = Number(amount)
if (!Number.isInteger(coins) || coins < 1 || !/^[a-z0-9-]+$/.test(id ?? '') || CODES.some((c) => c.id === id)) {
  console.error('Give the coins and a new name in small letters, like this: npm run code -- 1000 friends')
  process.exit(1)
}
// No letters or digits that look alike.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const four = () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
const code = `DOGE-${four()}-${four()}`
console.log(`The code, to give to people. Do not save it in this project, which is public:\n\n  ${code}\n\nThe line to add to src/codes.ts:\n\n  { id: '${id}', coins: ${coins}, hash: '${await hashCode(code)}' },`)

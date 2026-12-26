// Dates are 'YYYY-MM-DD' text. Date.parse reads that as UTC, so clock changes and time zones cannot shift a day.
const DAY = 86_400_000
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10)

/** Position of the puzzle for a date. Everyone gets the same one, and all are used before any repeats. */
export const puzzleIndex = (date: string, count: number) => (Date.parse(date) / DAY) % count

export const showDate = (date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Date(date).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })

type Results = Record<string, boolean>
/** The 7 days ending today, oldest first. `right` is undefined on a day without an answer. */
export const lastWeek = (daily: Results, today: string) =>
  [-6, -5, -4, -3, -2, -1, 0].map((n) => ({ date: addDays(today, n), right: daily[addDays(today, n)] as boolean | undefined }))

/** Days in a row with an answer, right or wrong. A day that is not over yet does not break it. */
export function dailyStreak(daily: Results, today: string) {
  let n = 0
  for (let i = daily[today] === undefined ? -1 : 0; addDays(today, i) in daily; i--) n++
  return n
}
export const streakText = (n: number) => `${n} ${n === 1 ? 'day' : 'days'} in a row`

/** The address to share, or nothing when the app runs on this computer or a home network. */
export function appLink({ protocol, hostname, origin }: { protocol: string; hostname: string; origin: string }, page = 'daily') {
  const real = /^https?:$/.test(protocol) && /\.[a-z][a-z0-9-]+$/i.test(hostname) && !/\.(local|localhost|test|internal|lan|home)$/i.test(hostname)
  return real ? `${origin}/#/${page}` : ''
}

export const shareText = (date: string, right: boolean, streak: number, link: string) =>
  [`Code Doge daily challenge, ${showDate(date)}`, `${right ? 'I got it right.' : 'I missed this one.'} ${streakText(streak)}.`, link && `Try it: ${link}`].filter(Boolean).join('\n')

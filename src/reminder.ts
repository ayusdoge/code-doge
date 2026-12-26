/** The daily reminder lives in the learner's own calendar, so it needs no account and no server that knows them. */
export const TIMES = ['07:00', '08:00', '09:00', '12:00', '13:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00']
const TITLE = 'Learn with Code Doge', SITE = 'https://code-doge.vercel.app'
const TEXT = `One small lesson keeps your streak. Doge is waiting.\n${SITE}\n\nTo stop these reminders, delete this repeating event.`

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}00`
/** When it starts and ends. No time zone is written, so it rings at that time wherever the phone is. */
function span(day: string, time: string) {
  const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)), date = day.replaceAll('-', '')
  return [`${date}T${clock(start)}`, `${date}T${clock(start + 10)}`]
}

export const googleLink = (day: string, time: string) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: TITLE, details: TEXT, dates: span(day, time).join('/'), recur: 'RRULE:FREQ=DAILY' })}`
export const fileLink = (day: string, time: string) => `/api/reminder?day=${day}&time=${time.replace(':', '-')}`

/** The calendar file for a repeating event that rings on time. Null when the link was changed by hand. */
export function calendarFile(day: string, time: string) {
  if (!/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(day) || !TIMES.includes(time)) return null
  const [start, end] = span(day, time), text = TEXT.replaceAll('\n', '\\n').replaceAll(',', '\\,')
  // Lines in a calendar file may hold 75 characters. A longer one goes on after a space.
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Code Doge//Reminder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    // iPhones ignore a second event with the same id, so each start and time has its own.
    `UID:${start}@code-doge`, `DTSTAMP:${day.replaceAll('-', '')}T000000Z`, `DTSTART:${start}`, `DTEND:${end}`, 'RRULE:FREQ=DAILY',
    `SUMMARY:${TITLE}`, `DESCRIPTION:${text}`, `URL:${SITE}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${TITLE}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].map((line) => line.replace(/(.{70})(?=.)/g, '$1\r\n ')).join('\r\n')
}

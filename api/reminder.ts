import { calendarFile } from '../src/reminder.js'

/** iPhones open a calendar file only from a real address. This one is made from the link alone and nothing is stored. */
export function GET(request: Request) {
  const asked = new URL(request.url).searchParams
  const file = calendarFile(asked.get('day') ?? '', (asked.get('time') ?? '').replace('-', ':'))
  if (!file) return new Response('This reminder link is not complete. Open Code Doge and choose the time again.', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(file, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="code-doge.ics"', 'Cache-Control': 'public, max-age=86400' } })
}

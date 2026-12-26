import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calendarFile, googleLink, TIMES } from '../src/reminder.ts'

test('the calendar file repeats daily, rings on time and keeps its lines short', () => {
  for (const time of TIMES) {
    const file = calendarFile('2026-12-28', time), at = time.replace(':', '')
    assert.ok(file.includes(`DTSTART:20261228T${at}00\r\n`) && file.includes(`DTEND:20261228T${at.slice(0, 2)}1000\r\n`))
    assert.ok(file.includes('RRULE:FREQ=DAILY') && file.includes('TRIGGER:PT0M'))
    assert.ok(file.split('\r\n').every((line) => line.length <= 75) && !/[^\r]\n/.test(file))
    assert.ok(file.replaceAll('\r\n ', '').includes('delete this repeating event.'))
  }
})

test('a reminder link that was changed by hand gives no file', () => {
  for (const [day, time] of [['', ''], ['2026-13-01', '19:00'], ['2026-12-28', '19:01'], ['2026-12-28\r\nX:1', '19:00'], ['2026-12-28', '19:00\r\nATTENDEE:x']]) assert.equal(calendarFile(day, time), null)
})

test('the Google link carries the same time and repeats', () => {
  const q = new URL(googleLink('2026-12-28', '19:00')).searchParams
  assert.equal(q.get('dates'), '20261228T190000/20261228T191000')
  assert.equal(q.get('recur'), 'RRULE:FREQ=DAILY')
})

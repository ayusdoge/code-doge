import { useState } from 'react'
import { shownName } from '../account'
import { points } from '../coins'
import { appLink, lastWeek, showDate, streakText } from '../daily'
import { day, streak, useProgress } from '../store'
import { paw, Picture, SKY, write } from './Picture'

/** A picture of the streak, with the learner's own Doge on it. */
export function StreakCard() {
  const p = useProgress()
  const [open, setOpen] = useState(false)
  const n = streak(p), today = day(), name = shownName(p.name), xp = points(p)
  if (!n) return null
  const week = lastWeek(Object.fromEntries(p.days.map((d) => [d, true])), today), link = appLink(location, '')
  return (
    <section>
      <h2>Streak card</h2>
      {!open ? <><p>Turn your {streakText(n)} into a picture for your friends.</p><button onClick={() => setOpen(true)}>Make my streak card</button></> : (
        <Picture id={`${n} ${today} ${name} ${xp} ${JSON.stringify(p.wear)}`} wear={p.wear} file={`code-doge-streak-${n}.png`}
          label={`${name} learned Python ${streakText(n)} with Code Doge. ${xp} XP.`}
          text={[`I have learned Python ${streakText(n)} with Code Doge. Much streak.`, link].filter(Boolean).join('\n')}
          draw={(c, doge) => {
            c.fillStyle = SKY
            c.fillRect(0, 0, 1080, 1080)
            write(c, `${n}`, 80, 420, 420, 800, 560)
            write(c, n === 1 ? 'day of Python' : 'days of Python in a row', 90, 520, 72, 700, 900)
            write(c, name === 'Learner' ? `${xp} XP on Code Doge` : `${name}, ${xp} XP`, 90, 600, 50, 500, 560)
            week.forEach(({ date, right }, i) => {
              const x = 135 + (i % 4) * 118, y = 730 + Math.floor(i / 4) * 150
              c.fillStyle = right ? '#1f9d57' : '#b8e6fd'
              c.beginPath(); c.roundRect(x - 45, y - 45, 90, 90, 30); c.fill()
              if (right) paw(c, x, y, 1.5, '#fff')
              c.textAlign = 'center'
              write(c, showDate(date, { weekday: 'short' }), x, y + 78, 28, 500, 100)
              c.textAlign = 'left'
            })
            c.drawImage(doge, 600, 475, 440, 581)
            write(c, 'Code Doge', 90, 1030, 40, 700)
          }} />
      )}
    </section>
  )
}

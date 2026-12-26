import { useState } from 'react'
import { onApple } from '../offline'
import { fileLink, googleLink, TIMES } from '../reminder'
import { day } from '../store'
import './Remind.css'

/** The chosen time. It belongs to this device, because the calendar does. */
const KEY = 'code-doge:reminder'
const chosen = () => { try { const t = localStorage.getItem(KEY); return t && TIMES.includes(t) ? t : null } catch { return null } }
const words = (time: string) => new Date(`2026-01-01T${time}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()

/** Puts a daily reminder in the learner's calendar. `once` hides it from people who already have one. */
export function Remind({ once }: { once?: boolean }) {
  const [had] = useState(chosen)
  const [time, setTime] = useState(had ?? '19:00')
  const [added, setAdded] = useState(false)
  if (once && had) return null
  const add = () => { setAdded(true); try { localStorage.setItem(KEY, time) } catch { /* It only means that the page offers it again. */ } }
  const from = day(1)
  const google = <a key="google" className={onApple ? 'button' : 'button primary'} href={googleLink(from, time)} target="_blank" rel="noopener" onClick={add}>Add to Google Calendar</a>
  const file = <a key="file" className={onApple ? 'button primary' : 'button'} href={fileLink(from, time)} onClick={add}>{onApple ? 'Add to iPhone calendar' : 'Add to another calendar'}</a>
  return (
    <section className="remind">
      <h2>Daily reminder</h2>
      <p>Your calendar can remind you every day, starting tomorrow. Pick a time you are usually free. Google Calendar may alert you up to 30 minutes early.</p>
      <label>Remind me at<select value={time} onChange={(e) => { setTime(e.target.value); setAdded(false) }}>{TIMES.map((t) => <option key={t} value={t}>{words(t)}</option>)}</select></label>
      <div className="controls">{onApple ? [file, google] : [google, file]}</div>
      <p role="status">{added ? 'Now save the event in your calendar, and it is set. If nothing opened, press the button again.' : had && `Last time you picked ${words(had)}. If that event is in your calendar, delete it before you add a new time.`}</p>
    </section>
  )
}

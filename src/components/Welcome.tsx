import { useEffect, useRef, useState } from 'react'
import { accountsOn, sync, useAccount } from '../account'
import { points } from '../coins'
import { day, get, getLink, streak, useProgress } from '../store'
import { Doge } from './Doge'
import { GoogleButton, insideApp } from './GoogleButton'
import './Welcome.css'

/** When "Not now" was last pressed. It belongs to this browser, not to anyone's progress. */
const KEY = 'code-doge:asked', DAYS = 3
function askedLately() {
  try { return (localStorage.getItem(KEY) ?? '') > day(-DAYS) } catch { return false }
}
const remember = () => { try { localStorage.setItem(KEY, day()) } catch { /* It asks again next time. */ } }

/** Asks people who have finished a lesson, because only they have something to keep: as they leave the page after it, or when they
    come back to the first page later. A shared link or a lesson they opened themselves is never covered. */
export function Welcome() {
  const box = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const { is, name, save, message } = useAccount()
  const p = useProgress()
  useEffect(() => {
    if (!accountsOn || insideApp) return
    const due = () => !getLink() && !askedLately() && Object.keys(get().lessons).length > 0
    const ask = () => { if (/^(#\/?)?$/.test(location.hash) && due()) setOpen(true) }
    // The page it stood on is gone, so it goes too, unless this is the moment to ask. Opening the sign-in page is the answer already.
    const turn = (e: HashChangeEvent) => setOpen(/#\/lesson\/[^/]+\/done$/.test(e.oldURL) && !/#\/account/.test(e.newURL) && due())
    addEventListener('splash-gone', ask)
    addEventListener('hashchange', turn)
    return () => { removeEventListener('splash-gone', ask); removeEventListener('hashchange', turn) }
  }, [])
  useEffect(() => { if (!open) return
    box.current?.showModal()
    // Otherwise the browser picks the small link, because Google's button is still loading.
    box.current?.querySelector('h2')?.focus()
  }, [open])
  if (!open) return null
  const close = () => { remember(); setOpen(false) }
  const done = Object.keys(p.lessons).length, days = streak(p)
  return (
    <dialog ref={box} className="welcome" aria-labelledby="welcome" onClose={close}>
      <Doge mood={is === 'in' && save === 'saved' ? 'wow' : 'happy'} />
      {is !== 'in' ? <>
        <h2 id="welcome" tabIndex={-1}>Save your progress</h2>
        <p>Sign in to keep your lessons, XP, coins and streak. They will be there on any phone or laptop where you sign in.</p>
        {done > 0 && <p>Your {done} finished {done === 1 ? 'lesson comes' : 'lessons come'} with you.</p>}
        <GoogleButton />
        <button className="big" onClick={close}>Not now</button>
      </> : <>
        <h2 id="welcome">{name ? `Hi, ${name.split(' ')[0]}` : 'You are signed in'}</h2>
        <div role="status">
          {save === 'saving' && <p>Getting your progress</p>}
          {save === 'saved' && (done > 0
            ? <p>Your progress is here: {done} {done === 1 ? 'lesson' : 'lessons'}, {points(p)} XP and {days} {days === 1 ? 'day' : 'days'} in a row.</p>
            : <p>From now on, everything you finish is saved in your account.</p>)}
          {save === 'failed' && <p className="problem">{message}</p>}
        </div>
        {save === 'failed' && <button className="big" onClick={() => sync(true)}>Try again</button>}
        <button className="primary big" onClick={close}>{done > 0 ? 'Keep going' : 'Start learning'}</button>
      </>}
    </dialog>
  )
}

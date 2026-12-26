import { useEffect, useRef, useState, type ReactNode } from 'react'
import { accountsOn, useSignedIn } from '../account'
import { install, installed, onApple, useOffline } from '../offline'
import { DogeHead } from './Doge'
import { insideApp } from './GoogleButton'
import './AddHome.css'

const OPEN = 'open-add-home', KEY = 'code-doge:home-hidden'
const phone = onApple || /Android/.test(navigator.userAgent)
const chrome = /CriOS/.test(navigator.userAgent)

/** Whether this device can still put Code Doge on its home screen. A computer can when its browser offers it. */
export function useCanAdd() {
  const { canInstall, added } = useOffline()
  return !installed && !added && (canInstall || phone)
}

/** Android and computers ask by themselves. iPhones have no such question, so they get the steps. */
export function AddHomeButton({ className, children = 'Add to home screen' }: { className?: string; children?: ReactNode }) {
  const { canInstall } = useOffline()
  return <button className={className} onClick={() => { if (canInstall) install(); else dispatchEvent(new Event(OPEN)) }}>{children}</button>
}

/** The offer on the first page. Hiding it leaves the ones in the footer and on the profile. */
export function AddHomeCard() {
  const can = useCanAdd()
  const [hidden, setHidden] = useState(() => { try { return !!localStorage.getItem(KEY) } catch { return false } })
  if (!can || hidden) return null
  const hide = () => { setHidden(true); try { localStorage.setItem(KEY, '1') } catch { /* It is offered again next time. */ } }
  return (
    <section className="add-home-card">
      <DogeHead mood="happy" />
      <div>
        <h2>Keep Doge one tap away</h2>
        <p>Put Code Doge on your home screen and open it like an app.</p>
        <div className="controls"><AddHomeButton className="primary" /><button className="plain" onClick={hide}>Hide</button></div>
      </div>
    </section>
  )
}

const Share = () => <svg className="share-sign" viewBox="0 0 24 24" role="img" aria-label="a square with an arrow pointing up"><path d="M8 10H5.5v11h13V10H16M12 15V3m-4 4 4-4 4 4" /></svg>
const STEPS: ReactNode[] = !onApple ? ['Open your browser\'s menu. It is usually three dots.', <>Tap <b>Add to Home screen</b> or <b>Install app</b>.</>]
  : [chrome ? <>Tap Share <Share /> next to the address at the top.</> : <>Tap the three dots next to the address, then <b>Share</b> <Share />. On older iPhones, Share is at the bottom of the screen.</>,
    <>Tap <b>View More</b> if you see it, then scroll down to <b>Add to Home Screen</b>.</>, <>Tap <b>Add</b>.</>]

/** The steps for browsers that a page cannot ask. One box for the whole app. */
export function AddHome() {
  const box = useRef<HTMLDialogElement>(null)
  const signedIn = useSignedIn()
  useEffect(() => {
    const open = () => box.current?.showModal(), shut = () => box.current?.close()
    addEventListener(OPEN, open); addEventListener('hashchange', shut)
    return () => { removeEventListener(OPEN, open); removeEventListener('hashchange', shut) }
  }, [])
  return (
    <dialog ref={box} className="feedback add-home" aria-labelledby="add-home">
      <h2 id="add-home">Add to home screen</h2>
      {insideApp ? <p>This app cannot do it. Open code-doge.vercel.app in {onApple ? 'Safari or Chrome' : 'Chrome'} first, then come back to this button.</p> : <>
        <ol>{STEPS.map((step, i) => <li key={i}>{step}</li>)}</ol>
        {/* iPhones give an app on the home screen a storage of its own. */}
        {onApple && accountsOn && <p>{signedIn ? 'Sign in once more in the new app, and your progress appears there too.' : <>The new app starts without the progress in this browser. To take it with you, <a href="#/account">sign in here</a> first, then sign in there.</>}</p>}
      </>}
      <button className="primary big" onClick={() => box.current?.close()}>Got it</button>
    </dialog>
  )
}

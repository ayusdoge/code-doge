import { useEffect, useState } from 'react'
import { accountsOn, deleteAccount, leave, signIn, start, useAccount, useSignedIn } from '../account'
import { Doge } from '../components/Doge'
import { points, useProgress } from '../store'
import './Account.css'

/** Google does not allow signing in inside these apps' own browsers. */
const insideApp = /Instagram|FBAN|FBAV|LinkedInApp|Snapchat|; wv\)/.test(navigator.userAgent)

/** Google's own mark, in the colours its branding rules ask for. */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)

function SignedOut() {
  const { is, message } = useAccount()
  const p = useProgress()
  const wasIn = useSignedIn()
  const [busy, setBusy] = useState(false)
  const done = Object.keys(p.lessons).length
  const go = async () => { setBusy(true); await signIn(); setBusy(false) }
  return (
    <>
      <h1>{wasIn && is === 'out' ? 'You have been signed out' : 'Save your progress'}</h1>
      <p className="tip">Sign in and your lessons, treats and code follow you to any phone or laptop. It is free, and you can keep learning without it.</p>
      {done > 0 && <p>You have {done} finished {done === 1 ? 'lesson' : 'lessons'} and {points(p)} treats in this browser. They will come with you.</p>}
      {insideApp && <p className="problem">Google does not allow signing in inside this app. Open Code Doge in Chrome or Safari first.</p>}
      <button className="big google" disabled={busy || is === 'waiting'} onClick={go}><GoogleMark />{busy ? 'Waiting for Google' : 'Continue with Google'}</button>
      {message && <p className="problem" role="alert">{message}</p>}
      <p className="quiet">We get your name and email address from Google, never your password. <a href="#/privacy">What we save</a></p>
    </>
  )
}

function SignedIn() {
  const { name, email, save, message } = useAccount()
  const [ask, setAsk] = useState<'' | 'leave' | 'delete'>('')
  const [busy, setBusy] = useState(false)
  const run = async (job: () => Promise<boolean>, orAsk: '' | 'leave' = '') => {
    setBusy(true)
    const ok = await job().catch(() => false)
    setBusy(false); setAsk(ok ? '' : orAsk)
  }
  return (
    <>
      <div className="account-who"><Doge mood="happy" /><div><h1>{name ? `Hi, ${name.split(' ')[0]}` : 'Your account'}</h1><p>{email}</p></div></div>
      <p role="status">{save === 'saving' ? 'Saving your progress' : save === 'saved' ? 'Your progress is saved in your account. Sign in on another device to carry on there.' : ''}</p>
      {message && <p className="problem" role="alert">{message}</p>}
      {ask === 'leave' ? (
        <div className="problem" role="alert">
          <p>Some of your latest progress is not in your account yet. If you sign out now, it will be lost.</p>
          <div className="controls"><button onClick={() => setAsk('')}>Stay signed in</button><button className="danger" disabled={busy} onClick={() => run(() => leave(true))}>Sign out anyway</button></div>
        </div>
      ) : <><button disabled={busy} onClick={() => run(leave, 'leave')}>Sign out</button><p className="quiet">Signing out also clears your progress from this browser. It stays in your account.</p></>}
      <section>
        <h2>Delete your account</h2>
        <p>This deletes your sign-in and the saved copy of your progress for good. What is in this browser stays here.</p>
        {ask === 'delete'
          ? <div className="controls"><button onClick={() => setAsk('')}>Keep my account</button><button className="danger" disabled={busy} onClick={() => run(deleteAccount)}>Yes, delete it</button></div>
          : <button disabled={busy} onClick={() => setAsk('delete')}>Delete my account</button>}
      </section>
    </>
  )
}

export function Account() {
  const { is } = useAccount()
  // Loaded before the button is pressed, because browsers block a pop-up that opens late.
  useEffect(() => { if (accountsOn) start().catch(() => {}) }, [])
  return (
    <main className="page account">
      {!accountsOn ? <><h1>Accounts are not switched on</h1><p>Your progress is saved in this browser. <a href="#/revise">Download a backup</a> to move it.</p></>
        : is === 'in' ? <SignedIn /> : <SignedOut />}
    </main>
  )
}

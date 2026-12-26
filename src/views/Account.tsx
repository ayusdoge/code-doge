import { useEffect, useState } from 'react'
import { accountsOn, deleteAccount, leave, start, useAccount, useSignedIn } from '../account'
import { points } from '../coins'
import { Doge } from '../components/Doge'
import { GoogleButton } from '../components/GoogleButton'
import { MeNav } from '../components/Me'
import { useProgress } from '../store'
import './Account.css'

function SignedOut() {
  const { is } = useAccount()
  const p = useProgress()
  const wasIn = useSignedIn()
  const done = Object.keys(p.lessons).length
  return (
    <>
      <h1>{wasIn && is === 'out' ? 'You have been signed out' : 'Save your progress'}</h1>
      <p className="tip">Sign in and you can add friends, and your lessons, XP, coins and code follow you to any phone or laptop. It is free, and you can keep learning without it.</p>
      {done > 0 && <p>You have {done} finished {done === 1 ? 'lesson' : 'lessons'} and {points(p)} XP in this browser. They will come with you.</p>}
      <GoogleButton />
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
        <p>This deletes your sign-in and the saved copy of your progress for good, and removes you from your friends' lists. What is in this browser stays here.</p>
        {ask === 'delete'
          ? <div className="controls"><button onClick={() => setAsk('')}>Keep my account</button><button className="danger" disabled={busy} onClick={() => run(deleteAccount)}>Yes, delete it</button></div>
          : <button disabled={busy} onClick={() => setAsk('delete')}>Delete my account</button>}
      </section>
    </>
  )
}

export function Account() {
  const { is } = useAccount()
  useEffect(() => { if (accountsOn) start().catch(() => {}) }, [])
  return (
    <main className="page account">
      <MeNav at="account" />
      {!accountsOn ? <><h1>Accounts are not switched on</h1><p>Your progress is saved in this browser. <a href="#/revise">Download a backup</a> to move it.</p></>
        : is === 'in' ? <SignedIn /> : <SignedOut />}
    </main>
  )
}

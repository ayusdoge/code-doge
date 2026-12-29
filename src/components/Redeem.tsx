import { useState, type FormEvent } from 'react'
import { findCode } from '../codes'
import { play } from '../sound'
import { redeem } from '../store'
import { Coin } from './Coins'

/** Turns a code into coins. The code is checked in the browser, so it works offline and without an account. */
export function Redeem() {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [got, setGot] = useState(0)
  const [problem, setProblem] = useState('')
  const send = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setGot(0); setProblem('')
    try {
      const code = await findCode(typed)
      if (!code) setProblem('This code does not work. Check the letters and try again.')
      else if (!redeem(code)) setProblem('You have already used this code. Each code works once.')
      else { setGot(code.coins); setTyped(''); play('coins') }
    } catch {
      setProblem('Your browser could not check the code. Try again in a newer browser.')
    }
    setBusy(false)
  }
  return (
    <section>
      <h2>Redeem a code</h2>
      <form className="find" onSubmit={send}>
        <label>Your code<input value={typed} onChange={(e) => { setTyped(e.target.value); setProblem('') }} maxLength={40} autoCapitalize="characters" autoComplete="off" spellCheck={false} /></label>
        <button disabled={busy || !typed.trim()}>{busy ? 'Checking' : 'Redeem'}</button>
      </form>
      <div role="status">
        {got > 0 && <p className="redeemed"><Coin /><b>+{got}</b> Doge coins are yours.</p>}
        {problem && <p className="problem">{problem}</p>}
      </div>
    </section>
  )
}

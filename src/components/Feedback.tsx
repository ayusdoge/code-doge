import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LONGEST, sendFeedback, type About } from '../feedback'
import { Doge } from './Doge'
import './Feedback.css'

const KINDS: [About, string][] = [['idea', 'An idea'], ['problem', 'Something is broken'], ['other', 'Something else']]
const OPEN = 'open-feedback'
export const openFeedback = () => dispatchEvent(new Event(OPEN))

/** One box for the whole app. It opens over the page, so nobody loses their place in a lesson. */
export function Feedback() {
  const box = useRef<HTMLDialogElement>(null)
  const [about, setAbout] = useState<About>('idea')
  const [text, setText] = useState('')
  const [is, setIs] = useState<'writing' | 'sending' | 'sent' | 'failed'>('writing')
  useEffect(() => {
    const open = () => { setIs((now) => (now === 'sent' ? 'writing' : now)); box.current?.showModal() }
    const shut = () => box.current?.close()
    addEventListener(OPEN, open)
    addEventListener('hashchange', shut)
    return () => { removeEventListener(OPEN, open); removeEventListener('hashchange', shut) }
  }, [])
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (is === 'sending' || !text.trim()) return
    setIs('sending')
    try {
      await sendFeedback(about, text.trim())
      setText(''); setIs('sent')
    } catch { setIs('failed') }
  }
  return (
    <dialog ref={box} className="feedback" aria-labelledby="feedback">
      {is === 'sent' ? <div className="feedback-sent" role="status">
        <Doge mood="wow" />
        <h2 id="feedback">Much thanks</h2>
        <p>Your message was sent. It helps decide what to fix and build next.</p>
        <button className="primary big" autoFocus onClick={() => box.current?.close()}>Close</button>
      </div> : <form onSubmit={send}>
        <h2 id="feedback">Give feedback</h2>
        <fieldset>
          <legend>What is it about?</legend>
          {KINDS.map(([id, label]) => <label key={id}><input type="radio" name="about" checked={about === id} onChange={() => setAbout(id)} />{label}</label>)}
        </fieldset>
        <label className="feedback-text">Your message
          <textarea required rows={5} maxLength={LONGEST} value={text} onChange={(e) => setText(e.target.value)} placeholder={about === 'problem' ? 'What did you press, and what happened?' : undefined} />
        </label>
        {text.length > LONGEST - 200 && <p className="quiet">{LONGEST - text.length} characters left</p>}
        <p className="quiet">We see your message and which page you were on, but not who you are. We cannot reply, so leave out private details.</p>
        {is === 'failed' && <p className="problem" role="alert">{navigator.onLine ? 'Your message was not sent. Please try again in a minute.' : 'You are offline. Send it when you are back online.'} It is still here.</p>}
        <div className="controls">
          <button className="primary" disabled={is === 'sending' || !text.trim()}>{is === 'sending' ? 'Sending' : 'Send feedback'}</button>
          <button type="button" onClick={() => box.current?.close()}>Cancel</button>
        </div>
      </form>}
    </dialog>
  )
}

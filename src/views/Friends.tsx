import { useEffect, useState, type FormEvent } from 'react'
import { accountsOn, shownName, useAccount, useSignedIn } from '../account'
import { cardOf, streakNow, weekXpNow } from '../coins'
import { DogeHead } from '../components/Doge'
import { GoogleButton } from '../components/GoogleButton'
import { MeNav, Who } from '../components/Me'
import { appLink } from '../daily'
import { accept, ask, findPerson, loadFriends, MAX_FRIENDS, newCode, part, useFriends, type Found } from '../friends'
import { day, useProgress } from '../store'
import { Loading } from './Loading'

const inARow = (n: number) => `${n} ${n === 1 ? 'day' : 'days'} in a row`

/** Everyone by XP this week, with you among them. */
function ThisWeek() {
  const p = useProgress()
  const { name } = useAccount()
  const { friends } = useFriends()
  const today = day(), mine = cardOf(p, shownName(p.name, name), today)
  const rows = [
    { uid: '', name: mine.name, wear: mine.wear, xp: mine.weekXp, streak: mine.streak },
    ...friends.map(({ uid, name, card }) => ({ uid, name, wear: card?.wear ?? {}, xp: card ? weekXpNow(card, today) : 0, streak: card ? streakNow(card, today) : 0 })),
  ].sort((a, b) => b.xp - a.xp || b.streak - a.streak)
  return (
    <ol className="people">
      {rows.map((r) => {
        const inside = <>
          <span className="place">{rows.findIndex((x) => x.xp === r.xp) + 1}</span><DogeHead tall wear={r.wear} />
          <span><b>{r.name}{!r.uid && ' (you)'}</b><small>{inARow(r.streak)}</small></span><span className="xp">{r.xp} XP</span>
        </>
        return <li key={r.uid}>{r.uid ? <a className="person" href={`#/friend/${r.uid}`}>{inside}</a> : <div className="person you">{inside}</div>}</li>
      })}
    </ol>
  )
}

/** Looks up a code and asks before anything is sent. */
function Add({ code = '' }: { code?: string }) {
  const { friends } = useFriends()
  const [typed, setTyped] = useState(code)
  const [found, setFound] = useState<Found | null>(null)
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const find = async () => { setBusy(true); setDone(''); setFound(await findPerson(typed)); setBusy(false) }
  // A friend's link carries the code, so it is looked up at once.
  useEffect(() => { if (code) find() }, [])
  const send = async (person: Extract<Found, { is: 'person' }>) => {
    setBusy(true)
    const result = await ask(person)
    setBusy(false)
    if (!result) return
    setFound(null); setTyped('')
    setDone(result === 'friends' ? `You and ${person.name} are friends now.` : `Request sent. You will see ${person.name} here when they say yes.`)
  }
  return (
    <>
      <form className="find" onSubmit={(e: FormEvent) => { e.preventDefault(); find() }}>
        <label>Friend code or link<input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} /></label>
        <button disabled={busy || !typed.trim()}>Find</button>
      </form>
      <div role="status">
        {found?.is === 'person' && (
          <div className="found">
            <h2>Add {found.name} as a friend?</h2>
            <p>You will see each other's profile, streak and XP.</p>
            {friends.length >= MAX_FRIENDS ? <p>You have {MAX_FRIENDS} friends, which is the most you can have. Remove one first.</p>
              : <div className="controls"><button className="primary" disabled={busy} onClick={() => send(found)}>Add friend</button><button onClick={() => setFound(null)}>Not now</button></div>}
          </div>
        )}
        {found && found.is !== 'person' && <p className="problem">{found.message}</p>}
        {done && <p className="notice">{done}</p>}
      </div>
    </>
  )
}

function MyCode({ code }: { code: string }) {
  const [notice, setNotice] = useState('')
  const [sure, setSure] = useState(false)
  const link = appLink(location, `add/${code}`)
  const text = link ? `Learn Python with me on Code Doge. Add me here: ${link}` : `Learn Python with me on Code Doge. My friend code is ${code}`
  const copy = () => navigator.clipboard.writeText(link || code).then(() => setNotice(link ? 'Link copied.' : 'Code copied.'), () => setNotice('Copying did not work. Select the code and copy it yourself.'))
  return (
    <>
      <p>Send this to a friend. They can ask to add you, and you decide.</p>
      <p className="my-code">{code}</p>
      <div className="controls">
        <button onClick={copy}>{link ? 'Copy my link' : 'Copy my code'}</button>
        <a className="button" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        {sure ? <><button className="danger" onClick={async () => { setSure(false); if (await newCode()) setNotice('You have a new code. The old one no longer works.') }}>Yes, change it</button><button onClick={() => setSure(false)}>Keep this code</button></>
          : <button className="plain" onClick={() => setSure(true)}>Get a new code</button>}
      </div>
      {sure && <p>The old code and links with it will stop working. Your friends stay.</p>}
      <p className="notice" role="status">{notice}</p>
    </>
  )
}

function SignedIn({ code }: { code?: string }) {
  const f = useFriends()
  if (f.is === 'waiting') return <Loading />
  if (f.is === 'failed') return <><h1>Friends</h1><p className="problem" role="alert">{f.message}</p><button onClick={() => loadFriends(true)}>Try again</button></>
  return (
    <>
      <h1>{code ? 'Add a friend' : 'Friends'}</h1>
      {f.message && <p className="problem" role="alert">{f.message}</p>}
      {code && <section><Add code={code} /></section>}
      {f.asking.length > 0 && (
        <section>
          <h2>They want to be your friend</h2>
          {f.asking.map((a) => <div className="request" key={a.uid}><p><b>{a.name}</b></p><button className="primary" onClick={() => accept(a.uid)}>Accept</button><button onClick={() => part(a.uid)}>No thanks</button></div>)}
        </section>
      )}
      <section>
        <h2>This week</h2>
        <ThisWeek />
        {!f.friends.length && <p>Nobody to race yet. Add a friend and you will see each other's XP and streak here.</p>}
      </section>
      {!code && <section><h2>Add a friend</h2><Add /></section>}
      {f.asked.length > 0 && (
        <section>
          <h2>Waiting for an answer</h2>
          {f.asked.map((a) => <div className="request" key={a.uid}><p>{a.name}</p><button onClick={() => part(a.uid)}>Take back</button></div>)}
        </section>
      )}
      <section><h2>Your friend code</h2><MyCode code={f.code} /></section>
    </>
  )
}

function useSignedInFriends() {
  const signedIn = useSignedIn(), { is } = useAccount()
  useEffect(() => { if (accountsOn && signedIn) loadFriends() }, [signedIn])
  return signedIn && is !== 'out'
}

export function Friends({ code }: { code?: string }) {
  const signedIn = useSignedInFriends()
  return (
    <main className="page">
      <MeNav at="friends" />
      {signedIn ? <SignedIn code={code} /> : (
        <>
          <h1>{code ? 'A friend wants to learn with you' : 'Learn with friends'}</h1>
          <p className="tip">See each other's streak and XP, and who learned most this week. {accountsOn ? 'Sign in first, so your friends can find you.' : 'Friends need accounts, and accounts are not switched on yet.'}</p>
          {accountsOn && <GoogleButton />}
        </>
      )}
    </main>
  )
}

export function FriendPage({ id }: { id?: string }) {
  const signedIn = useSignedInFriends()
  const f = useFriends()
  const [sure, setSure] = useState(false)
  if (signedIn && f.is === 'waiting') return <Loading />
  const friend = f.friends.find((x) => x.uid === id), today = day()
  return (
    <main className="page">
      <MeNav at="friends" />
      {!friend ? <><h1>This profile is closed</h1><p>You can only open the profiles of your friends. <a href="#/friends">See your friends</a></p></> : (
        <>
          {friend.card ? <Who name={<h1>{friend.name}</h1>} facts={{ ...friend.card, streak: streakNow(friend.card, today), weekXp: weekXpNow(friend.card, today) }} />
            : <><h1>{friend.name}</h1><p>Their profile could not be loaded. Try again in a moment.</p></>}
          <section>
            {sure ? <div className="problem"><p>Remove {friend.name}? You will not see each other's profile any more.</p><div className="controls"><button onClick={() => setSure(false)}>Keep friend</button><button className="danger" onClick={async () => { if (await part(friend.uid)) location.hash = '#/friends' }}>Remove friend</button></div></div>
              : <div className="controls"><a className="button" href="#/friends">All friends</a><button className="plain" onClick={() => setSure(true)}>Remove friend</button></div>}
          </section>
        </>
      )}
    </main>
  )
}

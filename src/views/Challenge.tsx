import { useEffect, useRef, useState } from 'react'
import { shownName, useAccount } from '../account'
import { asSeconds, decodeDuel, encodeDuel, inTime, ROUNDS, winner, type Duel, type Score } from '../challenge'
import { NAME_MAX, tidyName } from '../coins'
import { Ask } from '../components/Ask'
import { Doge } from '../components/Doge'
import { loadLesson, loadStages, useLoad } from '../content'
import { buildExam, chooseLessons } from '../exam'
import { setName, useProgress, winDuel } from '../store'
import type { Quiz, Stage } from '../types'
import { Loading } from './Loading'
import './Challenge.css'

type Round = { key: string; quiz: Quiz }
const onlyHere = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(location.hostname)
const linkFor = (d: Duel) => `${location.origin}${location.pathname}#/challenge/${encodeDuel(d)}`
const says = (s: Score) => `${s.right} of ${ROUNDS} right in ${inTime(s.seconds)}`

/** The questions a link asks for, or an error when this version of the app does not have them. */
async function roundsFor(keys: string[]): Promise<Round[]> {
  return Promise.all(keys.map(async (key) => {
    const [id, at] = key.split('#'), quiz = (await loadLesson(id)).quiz[Number(at)]
    if (!quiz) throw new Error('No such question')
    return { key, quiz }
  }))
}

export function Challenge({ payload }: { payload?: string }) {
  const [duel] = useState(() => { try { return payload ? decodeDuel(payload) : null } catch { return undefined } })
  if (duel === undefined) return (
    <main className="page">
      <h1>This challenge does not open</h1>
      <Doge mood="oops" />
      <p className="tip">Part of the link may be missing. Ask your friend to send the whole link again.</p>
      <a className="button primary" href="#/challenge">Start your own challenge</a>
    </main>
  )
  if (!duel) return <Setup />
  if (duel.reply) return <Verdict you={duel.from} them={duel.reply} />
  return <Answer duel={duel} />
}

function useName() {
  const p = useProgress(), { name: google } = useAccount(), shown = shownName(p.name, google)
  const [typed, setTyped] = useState<string | null>(null)
  const name = tidyName(typed ?? (shown === 'Learner' ? '' : shown))
  return {
    name,
    field: <label className="duel-name">Your name, for your friend to see<input value={typed ?? name} maxLength={NAME_MAX} onChange={(e) => setTyped(e.target.value)} autoComplete="nickname" /></label>,
    keep: () => { if (name && !p.name) setName(name) },
  }
}

function Setup() {
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  const p = useProgress(), me = useName()
  const [topic, setTopic] = useState<string | null>(null)
  const [rounds, setRounds] = useState<Round[] | null>(null)
  const [score, setScore] = useState<Omit<Score, 'name'> | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  if (!stages) return <Loading failed={failed} />
  const begun = (s: Stage) => s.lessons.some((l) => p.lessons[l.id])
  const known = stages.filter(begun).at(-1) ?? stages[0], picked = topic ?? known.id

  async function start() {
    setBusy(true); setNotice('')
    try {
      const lessons = await Promise.all(chooseLessons(stages!, [picked], ROUNDS, Math.random).map(loadLesson))
      // As written, so that both players see the choices in the same order.
      setRounds(await roundsFor(buildExam(lessons, ROUNDS, Math.random).map((q) => q.key)))
      me.keep()
    } catch { setNotice('The questions could not be loaded. Check your connection and try again.') }
    setBusy(false)
  }
  if (score && rounds) return <Send duel={{ keys: rounds.map((r) => r.key), from: { name: me.name, ...score } }} again={() => { setScore(null); setRounds(null) }} />
  if (rounds) return <Play rounds={rounds} onEnd={setScore} />
  return (
    <main className="page">
      <h1>Challenge a friend</h1>
      <p className="tip">Answer {ROUNDS} questions. Your friend gets the same ones. More right answers win, and the faster one wins a tie.</p>
      <form className="duel-setup" onSubmit={(e) => { e.preventDefault(); start() }}>
        <label>Questions about<select value={picked} onChange={(e) => setTopic(e.target.value)}>{stages.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
        {me.field}
        <button className="primary big" disabled={busy || !me.name}>{busy ? 'Getting the questions ready…' : 'Start'}</button>
      </form>
      <p className="notice" role="status">{notice || 'The clock stops while you read an explanation.'}</p>
    </main>
  )
}

/** Only the time from seeing a question to checking the answer counts. */
function Play({ rounds, onEnd }: { rounds: Round[]; onEnd: (s: Omit<Score, 'name'>) => void }) {
  const [at, setAt] = useState(0)
  const right = useRef(0), spent = useRef(0), shown = useRef(performance.now())
  useEffect(() => { shown.current = performance.now(); scrollTo(0, 0) }, [at])
  return (
    <main className="page">
      <h1 className="sr">Challenge</h1>
      <div className="duel-top"><progress max={rounds.length} value={at} aria-label="Questions answered" /><b>{at + 1} of {rounds.length}</b></div>
      <Ask key={at} quiz={rounds[at].quiz} storeKey={rounds[at].key} again onCheck={() => { spent.current += performance.now() - shown.current }}
        next={at === rounds.length - 1 ? 'See the result' : undefined}
        onNext={(good) => { if (good) right.current++; if (at === rounds.length - 1) onEnd({ right: right.current, seconds: asSeconds(spent.current) }); else setAt(at + 1) }} />
    </main>
  )
}

function Send({ duel, again }: { duel: Duel; again: () => void }) {
  const text = `I got ${says(duel.from)} on Code Doge. Can you beat me?`
  return (
    <main className="page">
      <Doge mood={duel.from.right >= 3 ? 'wow' : 'happy'} />
      <h1>You got {duel.from.right} of {ROUNDS}</h1>
      <p className="tip">In {inTime(duel.from.seconds)}. Now send the same questions to a friend.</p>
      <Link url={linkFor(duel)} text={text} />
      <div className="controls"><button onClick={again}>New questions</button><a className="button" href="#/practice">Back to practice</a></div>
    </main>
  )
}

function Link({ url, text }: { url: string; text: string }) {
  const [notice, setNotice] = useState('')
  const both = `${text}\n${url}`
  const copy = async () => {
    try { await navigator.clipboard.writeText(both); setNotice('Copied. Paste it in any chat.') } catch { setNotice('Your browser did not let us copy it. Select the link below and copy it yourself.') }
  }
  return (
    <>
      <div className="controls">
        {!!navigator.share && <button className="primary" onClick={() => navigator.share({ text, url }).catch(() => {})}>Send the link</button>}
        <a className="button" href={`https://wa.me/?text=${encodeURIComponent(both)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        <button onClick={copy}>Copy the link</button>
      </div>
      <label className="duel-link">The link<input readOnly value={url} onFocus={(e) => e.target.select()} /></label>
      <p className="notice" role="status">{notice || 'The link holds your name and your result.'}{onlyHere && ' Code Doge is running on your own computer right now, so this link only works on this computer.'}</p>
    </>
  )
}

function Answer({ duel }: { duel: Duel }) {
  const { data: rounds, failed } = useLoad(() => roundsFor(duel.keys), duel.keys.join())
  const me = useName()
  const [going, setGoing] = useState(false)
  const [score, setScore] = useState<Omit<Score, 'name'> | null>(null)
  if (failed) return (
    <main className="page"><h1>These questions could not be loaded</h1><p className="tip">Check your connection and open the link again. If it still does not work, the questions may have changed since your friend made it.</p><a className="button primary" href="#/challenge">Start your own challenge</a></main>
  )
  if (!rounds) return <Loading />
  if (score) {
    const mine = { name: me.name, ...score }
    return <Verdict you={mine} them={duel.from} send={<Link url={linkFor({ ...duel, reply: mine })} text={`Your Code Doge challenge: I got ${says(mine)}. See who won.`} />} />
  }
  if (going) return <Play rounds={rounds} onEnd={(s) => { if (winner({ name: '', ...s }, duel.from) === 'a') winDuel(); setScore(s) }} />
  return (
    <main className="page">
      <Doge />
      <h1>{duel.from.name} challenges you</h1>
      <p className="tip">They got {says(duel.from)}. You get the same {ROUNDS} Python questions. Can you beat that?</p>
      <form className="duel-setup" onSubmit={(e) => { e.preventDefault(); me.keep(); setGoing(true) }}>
        {me.field}
        <button className="primary big" disabled={!me.name}>Accept the challenge</button>
      </form>
      <p>New to Python? <a href="#/">Start with the first lesson</a>. It is free.</p>
    </main>
  )
}

function Verdict({ you, them, send }: { you: Score; them: Score; send?: React.ReactNode }) {
  const won = winner(you, them), first = won === 'b' ? them : you, second = won === 'b' ? you : them
  return (
    <main className="page">
      <Doge mood={won === 'b' ? 'oops' : 'wow'} act={won === 'b' ? 'faint' : 'leap'} />
      <h1>{won === 'both' ? 'A perfect tie' : won === 'a' ? 'You win. Much victory.' : `${them.name} wins this one`}</h1>
      <ol className="duel-places">
        {[first, second].map((s, i) => <li key={i} className={i === 0 || won === 'both' ? 'first' : ''}><b>{s.name}{s === you && <small> (you)</small>}</b><span>{s.right} of {ROUNDS}</span><span>{inTime(s.seconds)}</span></li>)}
      </ol>
      {send && <><h2>Tell {them.name}</h2>{send}</>}
      <div className="controls"><a className={send ? 'button' : 'button primary'} href="#/challenge">{send ? 'Start a new challenge' : 'Play again'}</a><a className="button" href="#/">Go to my path</a></div>
    </main>
  )
}

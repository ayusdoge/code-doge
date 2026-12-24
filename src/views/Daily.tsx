import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Editor } from '../components/Editor'
import { Confetti } from '../components/Lambu'
import { Inline } from '../components/Markdown'
import { Visualizer } from '../components/Visualizer'
import { loadDaily, useLoad } from '../content'
import { appLink, dailyStreak, lastWeek, puzzleIndex, shareText, showDate, streakText } from '../daily'
import { pythonReady, stop, trace } from '../python/client'
import { day, saveDaily, useProgress } from '../store'
import type { DailyPuzzle, TraceResult } from '../types'
import { Loading } from './Loading'
import './Daily.css'

const everyMinute = (f: () => void) => { const t = setInterval(f, 60_000); return () => clearInterval(t) }

export function Daily() {
  const { data, failed } = useLoad(loadDaily, 'daily')
  const { daily } = useProgress()
  const today = useSyncExternalStore(everyMinute, () => day())
  // The date stays fixed while a puzzle is open, so an answer given after midnight is saved for the right day.
  const [date, setDate] = useState(today)
  if (!data) return <Loading failed={failed} />
  return (
    <main className="page">
      <h1>Daily challenge</h1>
      <p className="tip">One small puzzle a day, the same for everyone. This one is for {showDate(date)}.</p>
      <div role="status">
        {today !== date && <p className="card daily-new">A new day has started. <button onClick={() => { setDate(today); scrollTo(0, 0) }}>Show today's puzzle</button></p>}
      </div>
      <Challenge key={date} date={date} puzzle={data[puzzleIndex(date, data.length)]} />
      <section className="stats" aria-label="Your last 7 days">
        <ul className="week">
          {lastWeek(daily, today).map(({ date: d, right }) => (
            <li key={d} className={`${right === undefined ? '' : right ? 'done' : 'daily-missed'}${d === today ? ' today' : ''}`}>
              <span aria-hidden>{right === undefined ? '' : right ? '✓' : '✗'}</span>
              <small>{d === today ? 'Today' : showDate(d, { weekday: 'short' })}</small>
              <span className="sr">{right === undefined ? 'not played' : right ? 'right' : 'not right'}</span>
            </li>
          ))}
        </ul>
        <p><b>{dailyStreak(daily, today)}</b> {dailyStreak(daily, today) === 1 ? 'day' : 'days'} in a row</p>
        <p className="quiet">Every day you try counts, right or not.</p>
      </section>
    </main>
  )
}

function Challenge({ date, puzzle }: { date: string; puzzle: DailyPuzzle }) {
  const { daily } = useProgress()
  const [picked, setPicked] = useState<number | null>(null)
  const right = daily[date] as boolean | undefined
  const answered = right !== undefined
  return (
    <>
      <section className="card">
        <h2>{puzzle.title}</h2>
        <div className="daily-code"><Editor value={puzzle.code.trimEnd()} label="Puzzle code" /></div>
        <fieldset className="quiz daily-options">
          <legend>{puzzle.question}</legend>
          {puzzle.options.map((o, i) => (
            <button key={i} disabled={answered} onClick={() => { setPicked(i); saveDaily(date, i === puzzle.answer) }}
              className={!answered ? 'option' : i === puzzle.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
              <span className="mono daily-text">{o}</span>
              {answered && i === puzzle.answer && <span className="note">Correct answer</span>}
              {answered && i === picked && i !== puzzle.answer && <span className="note">You chose this</span>}
            </button>
          ))}
        </fieldset>
        <div role="status">
          {answered && <>
            <p className="verdict">{right ? 'Yes, you got it right.' : 'Not this time, and that is fine. Here is how it works.'}</p>
            <p><Inline text={puzzle.why} /></p>
          </>}
        </div>
        {answered && <Watch code={puzzle.code} />}
        {answered && <p className="quiet">Your answer is saved. There is a new puzzle every day.</p>}
      </section>
      {picked !== null && right && <Confetti />}
      {answered && <ResultCard date={date} right={right} streak={dailyStreak(daily, date)} />}
    </>
  )
}

function Watch({ code }: { code: string }) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState<TraceResult | null>(null)
  const busyRef = useRef(false)
  useEffect(() => () => { if (busyRef.current) stop() }, [])

  async function watch() {
    setBusy(true); busyRef.current = true
    setNotice(pythonReady() ? '' : 'Waking up Python. The first time takes a few seconds.')
    try {
      setResult(await trace(code))
      setNotice('')
    } catch (e) {
      setNotice((e as Error).message)
    }
    setBusy(false); busyRef.current = false
  }

  return (
    <>
      {!result && <div className="controls"><button className="primary" disabled={busy} onClick={watch}>Watch it move</button></div>}
      <p className="notice" role="status">{notice}</p>
      {result && <Visualizer result={result} code={code} onClose={() => setResult(null)} />}
    </>
  )
}

const FONT = "'Baloo 2 Variable'"

function drawCard(c: CanvasRenderingContext2D, date: string, right: boolean, streak: number) {
  const css = getComputedStyle(document.documentElement)
  const colour = (name: string) => css.getPropertyValue(name).trim()
  const on = colour('--on')
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
  }
  const text = (s: string, y: number, size: number, weight = 700) => {
    c.fillStyle = on
    c.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`
    c.fillText(s, 540, y, 860)
  }
  const line = (path: string, width: number, stroke: string) => {
    c.strokeStyle = stroke; c.lineWidth = width
    c.stroke(new Path2D(path))
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.textAlign = 'center'
  c.lineCap = c.lineJoin = 'round'
  box(0, 0, 1080, 1080, 0, colour('--sun'))
  box(60, 60, 960, 960, 64, '#fff')
  text('DryRun', 190, 110, 800)
  text('Daily challenge', 262, 54, 600)
  text(showDate(date), 326, 46, 500)

  c.fillStyle = colour(right ? '--leaf' : '--sky')
  c.beginPath(); c.arc(540, 460, 88, 0, 7); c.fill()
  // A tick for right, a curved arrow for "try the next one".
  line(right ? 'M500 462l28 30 54 -62' : 'M578 436a44 44 0 1 0 6 40M582 404v36h-36', 18, on)
  text(right ? 'I got it right' : 'I missed this one', 642, 84)
  box(290, 684, 500, 92, 46, colour('--mango'))
  text(streakText(streak), 748, 54)

  // Lambu, in the same shapes as components/Lambu.tsx, 3.4 times bigger.
  c.translate(540 - 95 * 3.4, 890); c.scale(3.4, 3.4)
  ;['--sun', '--tomato', '--sky', '--mango', '--candy'].forEach((name, i) => box(i * 30, -13, 26, 28, 6, colour(name)))
  c.translate(169, 0)
  line('M17 6h9m0 0 5-4m-5 4 5 4', 3, colour('--tomato'))
  box(-19, -21, 40, 38, 13, colour('--leaf'))
  for (const [x, r, fill] of [[-3, 7, '#fff'], [13, 7, '#fff'], [-1, 3.4, on], [15, 3.4, on]] as const) {
    c.fillStyle = fill
    c.beginPath(); c.arc(x, r === 7 ? -6 : -5, r, 0, 7); c.fill()
  }
  line('M-1 6q7 7 14 0', 2.6, on)
}

function ResultCard({ date, right, streak }: { date: string; right: boolean; streak: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [notice, setNotice] = useState('')
  const text = shareText(date, right, streak, appLink(location))

  useEffect(() => {
    let live = true, url = ''
    // If the font cannot load, the card is still drawn with the system font.
    Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 54px ${FONT}`))).catch(() => {}).then(() => {
      if (!live || !canvas.current) return
      drawCard(canvas.current.getContext('2d')!, date, right, streak)
      // Made ahead of time: some browsers only allow sharing straight after a tap.
      canvas.current.toBlob((blob) => {
        if (!live) return
        if (!blob) return setNotice('The picture could not be made. You can still share the text on WhatsApp.')
        url = URL.createObjectURL(blob)
        setImage({ file: new File([blob], `dryrun-${date}.png`, { type: 'image/png' }), url })
      }, 'image/png')
    })
    return () => { live = false; URL.revokeObjectURL(url) }
  }, [date, right, streak])

  async function share(file: File) {
    setNotice('')
    try {
      await navigator.share({ files: [file], text })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNotice('Sharing did not work here. Download the picture and post it yourself.')
    }
  }

  return (
    <section className="card">
      <h2>Your result card</h2>
      <p>Post it for your friends. It does not give the answer away.</p>
      <canvas ref={canvas} className="daily-card" width={1080} height={1080} role="img"
        aria-label={`DryRun daily challenge, ${showDate(date)}. ${right ? 'I got it right' : 'I missed this one'}. ${streakText(streak)}.`} />
      <div className="controls">
        {image && navigator.canShare?.({ files: [image.file] }) && <button className="primary" onClick={() => share(image.file)}>Share the picture</button>}
        {image && <a className="button" href={image.url} download={image.file.name}>Download the picture</a>}
        <a className="button" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send the text on WhatsApp</a>
      </div>
      <p className="notice" role="status">{notice}</p>
    </section>
  )
}

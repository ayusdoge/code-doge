import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Editor } from '../components/Editor'
import { SHAPES } from '../components/Lambu'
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

const FONT = "'Anek Latin Variable'"

function drawCard(c: CanvasRenderingContext2D, date: string, right: boolean, streak: number) {
  const css = getComputedStyle(document.documentElement)
  const colour = (name: string) => css.getPropertyValue(name).trim()
  const ink = '#171b3c', green = colour('--leaf')
  const text = (s: string, y: number, size: number, weight: number) => {
    c.fillStyle = ink
    c.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`
    c.fillText(s, 90, y, 900)
  }
  const line = (path: string, width: number, stroke: string, dash: number[] = []) => {
    c.strokeStyle = stroke; c.lineWidth = width; c.setLineDash(dash)
    c.stroke(new Path2D(path))
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#ffc52b'
  c.fillRect(0, 0, 1080, 1080)
  text('DryRun daily challenge', 150, 56, 700)
  text(showDate(date), 220, 48, 500)
  text(right ? 'I got it right' : 'I missed this one', 470, 128, 800)
  text(streakText(streak), 560, 56, 500)

  // Lambu on a row of squares, as on the home page.
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i === 5 ? colour('--rani') : i % 2 ? '#ffe9a8' : '#fffaf0'
    c.fillRect(i * 180 + 3, 723, 174, 174)
  }
  c.translate(972, 810); c.scale(1.8, 1.8)
  c.lineJoin = 'round'
  line('M-600 0H-30', 44, green)
  line('M-600 0H-30', 44, '#0b5f34', [12, 38])
  line(SHAPES.tongue, 6, ink)
  c.fillStyle = green
  c.fill(new Path2D(SHAPES.skull))
  for (const y of [-18, 18]) for (const [x, r, fill] of [[10, 11, '#fff'], [14, 5.5, ink]] as const) {
    c.fillStyle = fill
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill()
  }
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

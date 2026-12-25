import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Editor } from '../components/Editor'
import { dogeOf } from '../components/dogeDrawing'
import { Inline } from '../components/Markdown'
import { Visualizer } from '../components/Visualizer'
import { loadDaily, useLoad } from '../content'
import { appLink, dailyStreak, lastWeek, puzzleIndex, shareText, showDate, streakText } from '../daily'
import { pythonReady, stop, trace } from '../python/client'
import { day, saveDaily, useProgress } from '../store'
import { answer } from '../sound'
import { bonk, praise } from '../words'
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
            <button key={i} disabled={answered} onClick={() => { setPicked(i); saveDaily(date, i === puzzle.answer); answer(i === puzzle.answer, date) }}
              className={!answered ? 'option' : i === puzzle.answer ? 'option right' : i === picked ? 'option wrong' : 'option'}>
              <span className="mono daily-text">{o}</span>
              {answered && i === puzzle.answer && <span className="note">Correct answer</span>}
              {answered && i === picked && i !== puzzle.answer && <span className="note">You chose this</span>}
            </button>
          ))}
        </fieldset>
        <div role="status">
          {answered && <>
            <p className="verdict">{right ? `${praise(date)} You got it right.` : `${bonk(date)} Not this time, and that is fine. Here is how it works.`}</p>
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

function drawCard(c: CanvasRenderingContext2D, date: string, right: boolean, streak: number, doge: HTMLImageElement) {
  const ink = '#172a45'
  const text = (s: string, y: number, size: number, weight: number) => {
    c.fillStyle = ink
    c.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`
    c.fillText(s, 90, y, 900)
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#7fd3ff'
  c.fillRect(0, 0, 1080, 1080)
  text('Code Doge daily challenge', 150, 56, 700)
  text(showDate(date), 220, 48, 500)
  text(right ? 'I got it right' : 'I missed this one', 470, 128, 800)
  text(streakText(streak), 560, 56, 500)

  c.drawImage(doge, 560, 520, 480, 550)
}

function ResultCard({ date, right, streak }: { date: string; right: boolean; streak: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [notice, setNotice] = useState('')
  const text = shareText(date, right, streak, appLink(location))

  useEffect(() => {
    let live = true, url = ''
    // If the font cannot load, the card is still drawn with the system font.
    const fonts = Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 54px ${FONT}`))).catch(() => {})
    const doge = new Image()
    doge.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -14 206 236" width="480" height="550">${dogeOf(right ? 'wow' : 'oops')}</svg>`)}`
    Promise.all([doge.decode(), fonts]).then(() => {
      if (!live || !canvas.current) return
      drawCard(canvas.current.getContext('2d')!, date, right, streak, doge)
      // Made ahead of time: some browsers only allow sharing straight after a tap.
      canvas.current.toBlob((blob) => {
        if (!live) return
        if (!blob) return setNotice('The picture could not be made. You can still share the text on WhatsApp.')
        url = URL.createObjectURL(blob)
        setImage({ file: new File([blob], `code-doge-${date}.png`, { type: 'image/png' }), url })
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
        aria-label={`Code Doge daily challenge, ${showDate(date)}. ${right ? 'I got it right' : 'I missed this one'}. ${streakText(streak)}.`} />
      <div className="controls">
        {image && navigator.canShare?.({ files: [image.file] }) && <button className="primary" onClick={() => share(image.file)}>Share the picture</button>}
        {image && <a className="button" href={image.url} download={image.file.name}>Download the picture</a>}
        <a className="button" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send the text on WhatsApp</a>
      </div>
      <p className="notice" role="status">{notice}</p>
    </section>
  )
}

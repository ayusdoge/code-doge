import { useEffect, useMemo, useState } from 'react'
import { demoCode, demoSteps, newMarks } from '../demo'
import { DogeHead, Paw } from './Doge'
import './Demo.css'

const PACE = 1500
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const Line = ({ text }: { text: string }) => <>{text.split(/(\bfor\b|\bin\b|\bif\b)/).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}</>

/** A small program that plays on the front page. It needs no Python, so it starts at once. */
export function Demo() {
  const [marks, setMarks] = useState([62, 78, 55, 91, 70])
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(!calm.matches)
  const steps = useMemo(() => demoSteps(marks), [marks])
  const last = steps.length - 1, step = steps[at]

  useEffect(() => {
    if (!playing) return
    if (at === last) return setPlaying(false)
    const t = setTimeout(() => setAt(at + 1), PACE)
    return () => clearTimeout(t)
  }, [playing, at, last])

  return (
    <section className="demo" aria-label="A small program, one line at a time">
      <ol className="demo-code">
        {demoCode(marks).split('\n').map((text, i) => (
          <li key={i} className={i + 1 === step.line ? 'now' : ''} aria-current={i + 1 === step.line ? 'step' : undefined}><code><Line text={text} /></code></li>
        ))}
      </ol>
      <div className="demo-memory">
        <div className="demo-marks">
          <p>marks</p>
          <ul>{marks.map((m, i) => <li key={i} className={i === step.at ? 'here' : ''}>{m}</li>)}</ul>
          <div className="demo-walk" aria-hidden>
            {marks.map((_, i) => <span key={i}>{i < step.at && <Paw />}</span>)}
            <div className="demo-doge" style={{ transform: `translateX(${Math.max(step.at, 0) * 100}%)` }}><div key={step.at}><DogeHead mood={step.line === 5 || step.line === 6 ? 'wow' : 'happy'} /></div></div>
          </div>
        </div>
        <div className="demo-top"><p>top</p><span className={step.top === undefined ? 'empty' : step.line === 2 || step.line === 5 || step.line === 6 ? 'changed' : ''}>{step.top ?? ''}</span></div>
      </div>
      <p className="demo-says" aria-live={playing ? 'off' : 'polite'}>{step.says}</p>
      <div className="controls">
        <button onClick={() => { if (at === last) setAt(0); setPlaying(!playing) }}>{playing ? 'Pause' : at === last ? 'Play again' : 'Play'}</button>
        <button disabled={at === last} onClick={() => { setPlaying(false); setAt(at + 1) }}>Next line</button>
        <button className="plain" onClick={() => { setMarks(newMarks()); setAt(0); setPlaying(!calm.matches) }}>Try other marks</button>
      </div>
    </section>
  )
}

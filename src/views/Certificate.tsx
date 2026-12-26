import { useState, type FormEvent } from 'react'
import { shownName, useAccount } from '../account'
import { NAME_MAX } from '../coins'
import { INK, paw, Picture, SKY, write } from '../components/Picture'
import { loadStages, useLoad } from '../content'
import { appLink, showDate } from '../daily'
import { setName, useProgress } from '../store'
import { Loading } from './Loading'

/** A picture for a finished stage. It says what was learned and does not pretend to be a school certificate. */
export function Certificate({ id }: { id: string }) {
  const p = useProgress(), { name: google } = useAccount()
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  const [typed, setTyped] = useState('')
  if (!stages) return <Loading failed={failed} />
  const stage = stages.find((s) => s.id === id)
  if (!stage) return <main className="page"><h1>Stage not found</h1><p><a href="#/">Back to my path</a></p></main>
  const left = stage.lessons.filter((l) => !p.lessons[l.id]), name = shownName(p.name, google)
  if (left.length) return (
    <main className="page">
      <h1>{stage.title}</h1>
      <p className="tip">{left.length === 1 ? 'One more lesson' : `${left.length} more lessons`} in this stage, and your certificate is ready.</p>
      <a className="button primary" href={`#/lesson/${left[0].id}`}>Next: {left[0].title}</a>
    </main>
  )
  if (name === 'Learner') return (
    <main className="page">
      <h1>Your certificate is ready</h1>
      <form className="new-file" onSubmit={(e: FormEvent) => { e.preventDefault(); setName(typed) }}>
        <label>The name to write on it<input autoFocus value={typed} maxLength={NAME_MAX} onChange={(e) => setTyped(e.target.value)} autoComplete="name" /></label>
        <button className="primary" disabled={!typed.trim()}>Write my name</button>
        <p>This is also your name on your profile. You can change it there.</p>
      </form>
    </main>
  )
  const date = stage.lessons.map((l) => p.lessons[l.id]).sort().at(-1)!, link = appLink(location, '')
  const titles = stage.lessons.map((l) => l.title)
  return (
    <main className="page">
      <h1>{stage.title}: done</h1>
      <p className="tip">Much proud. Share it, or print it and put it on the wall.</p>
      <Picture id={`${id} ${name} ${date}`} width={1600} height={1130} wear={p.wear} file={`code-doge-${id}.png`}
        label={`Certificate: ${name} finished ${stage.title}, ${stage.lessons.length} lessons, on ${showDate(date)}.`}
        text={[`I finished "${stage.title}" on Code Doge, ${stage.lessons.length} lessons.`, link].filter(Boolean).join('\n')}
        extra={<a className="button" href="#/profile">Back to my profile</a>}
        draw={(c, doge) => {
          c.fillStyle = '#fff'; c.fillRect(0, 0, 1600, 1130)
          c.fillStyle = SKY; c.fillRect(1090, 0, 510, 1130)
          write(c, 'Code Doge', 100, 150, 52, 800)
          write(c, 'Much learning. Very certificate.', 100, 210, 38, 500)
          write(c, name, 100, 440, 130, 800, 930)
          write(c, `finished all ${stage.lessons.length} lessons of`, 100, 530, 48, 500)
          write(c, stage.title, 100, 625, 80, 700, 930)
          // As many lesson names as fit in three lines.
          c.font = "500 32px 'Anek Latin Variable', system-ui, sans-serif"
          const lines = ['']
          for (const t of titles) {
            const next = lines.at(-1) ? `${lines.at(-1)}, ${t}` : t
            if (c.measureText(next).width < 900) lines[lines.length - 1] = next
            else lines.push(t)
          }
          lines.slice(0, 3).forEach((l, i) => write(c, l + (i < lines.length - 1 && i < 2 ? ',' : i === 2 && lines.length > 3 ? ' and more' : ''), 100, 720 + i * 46, 32, 500, 930, '#52647d'))
          write(c, showDate(date), 100, 950, 44, 700)
          write(c, 'From a free learning app. Not a school or college certificate.', 100, 1040, 28, 500, 930, '#52647d')
          c.fillStyle = '#d42a58'; c.beginPath(); c.arc(1090, 210, 95, 0, 7); c.fill()
          c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(1090, 210, 78, 0, 7); c.stroke()
          paw(c, 1090, 210, 2.7, '#fff')
          c.drawImage(doge, 1125, 510, 440, 581)
          c.fillStyle = INK
        }} />
    </main>
  )
}

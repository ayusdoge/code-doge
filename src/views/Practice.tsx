import { useState, type ReactNode } from 'react'
import { Exercise } from '../components/Exercise'
import { loadPractice, useLoad } from '../content'
import { useProgress } from '../store'
import type { PracticeItem } from '../types'
import { Loading } from './Loading'

const nameOf = (p: PracticeItem) => {
  const words = p.starter.match(/def (\w+)/)![1].replaceAll('_', ' ').trim()
  return words[0].toUpperCase() + words.slice(1)
}
const SIZES: Record<string, string> = { short: 'Short solution', medium: 'Medium solution', long: 'Long solution' }
const PAGE = 40
const PLAY = [
  ['daily', 'Daily challenge', 'One 5-minute puzzle a day'],
  ['bugs', 'Fix the bug', 'Repair code that is broken'],
  ['race', 'Race', 'Watch two algorithms compete'],
  ['exam', 'Exam mode', 'Timed questions by topic'],
  ['challenge', 'Challenge a friend', 'Five questions, one winner'],
]

/** Small drawings of what happens in each game. */
const PICTURES: Record<string, ReactNode> = {
  daily: <svg viewBox="0 0 120 60" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={3 + i * 23} y="20" width="21" height="21" className={i === 3 ? 'p-now' : 'p-cell'} />)}<text x="82.5" y="36">?</text></svg>,
  bugs: <svg viewBox="0 0 120 60" aria-hidden><path className="p-line" d="M4 10h62M16 24h78M16 52h44" /><path className="p-wrong" d="M16 38h54m10 -6 12 12m0 -12-12 12" /></svg>,
  race: <svg viewBox="0 0 120 60" aria-hidden>{[34, 18, 46, 26].map((h, i) => <rect key={i} x={3 + i * 13} y={56 - h} width="11" height={h} className={i === 2 ? 'p-now' : 'p-cell'} />)}{[14, 24, 36, 48].map((h, i) => <rect key={i} x={65 + i * 13} y={56 - h} width="11" height={h} className="p-done" />)}</svg>,
  challenge: <svg viewBox="0 0 120 60" aria-hidden><path className="p-line" d="M60 6v14m0 22v14" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={6 + (i % 2) * 22} y={4 + Math.floor(i / 2) * 19} width="19" height="16" className={i < 4 ? 'p-done' : 'p-cell'} />)}{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={74 + (i % 2) * 22} y={4 + Math.floor(i / 2) * 19} width="19" height="16" className={i < 3 ? 'p-now' : 'p-cell'} />)}</svg>,
  exam: <svg viewBox="0 0 120 60" aria-hidden><circle className="p-ring" cx="30" cy="30" r="24" /><path className="p-hand" d="M30 14v16l11 8" />{[0, 1, 2].map((i) => <rect key={i} x="68" y={8 + i * 16} width={[44, 30, 38][i]} height="11" className={i ? 'p-cell' : 'p-done'} />)}</svg>,
}

export function Practice({ id }: { id?: string }) {
  const { data, failed } = useLoad(loadPractice, 'practice')
  const { solved } = useProgress()
  const [topic, setTopic] = useState('')
  const [size, setSize] = useState('')
  const [text, setText] = useState('')
  const [unsolved, setUnsolved] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  if (!data) return <Loading failed={failed} />

  if (id) {
    const i = data.findIndex((p) => p.id === id), p = data[i], next = data[i + 1]
    if (!p) return <main className="page"><h1>Problem not found</h1><p><a href="#/practice">See all practice problems</a></p></main>
    return (
      <main className="page">
        <p><a href="#/practice">All practice problems</a></p>
        <Exercise key={id} problem={{ ...p, title: nameOf(p), plain: true }} storeKey={id} />
        <p className="quiet">This problem and its solution come from the MBPP dataset by Google Research, used under CC BY 4.0. The wording is the original. If it is unclear, the tests show exactly what is wanted.</p>
        {next && <a className="button" href={`#/practice/${next.id}`}>Next problem</a>}
      </main>
    )
  }

  const topics = [...new Set(data.map((p) => p.topic))].sort()
  const words = text.toLowerCase().trim()
  const found = data.filter((p) => (!topic || p.topic === topic) && (!size || p.size === size) && (!unsolved || !solved[p.id])
    && (!words || p.prompt.toLowerCase().includes(words) || nameOf(p).toLowerCase().includes(words)))
  const done = data.filter((p) => solved[p.id]).length
  return (
    <main className="page wide">
      <h1>Practice</h1>
      <ul className="play-tiles">
        {PLAY.map(([to, title, text]) => <li key={to}><a href={`#/${to}`}>{PICTURES[to]}<b>{title}</b><span>{text}</span></a></li>)}
      </ul>
      <h2>All problems</h2>
      <p>{data.length} small problems to play with. Pick any one. {done > 0 && `You have solved ${done}.`}</p>
      <div className="filters">
        <label>Search <input type="search" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label>Topic <select value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">All topics</option>{topics.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Length <select value={size} onChange={(e) => setSize(e.target.value)}><option value="">Any length</option>{Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="tick"><input type="checkbox" checked={unsolved} onChange={(e) => setUnsolved(e.target.checked)} /> Hide solved</label>
      </div>
      {found.length === 0 && <p>No problems match. Try a shorter search or another topic.</p>}
      <ul className="problems">
        {found.slice(0, limit).map((p) => (
          <li key={p.id}><a href={`#/practice/${p.id}`}>
            <span className={solved[p.id] ? 'box ticked' : 'box'}>{solved[p.id] && <><span aria-hidden>✓</span><span className="sr">Solved</span></>}</span>
            <span><b>{nameOf(p)}</b><br />{p.prompt}</span><small>{p.topic}</small>
          </a></li>
        ))}
      </ul>
      {found.length > limit && <button onClick={() => setLimit(limit + PAGE)}>Show more ({found.length - limit} left)</button>}
    </main>
  )
}

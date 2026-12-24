import { useEffect, useMemo, useRef, useState } from 'react'
import { Editor } from '../components/Editor'
import { Confetti, Lambu } from '../components/Lambu'
import { pythonReady, run, stop } from '../python/client'
import { describe, frameAt, frames, growth, outcome, searchData, sortData, touched, winner, type Data, type Frame, type Recording, type SearchKind, type SortKind } from '../race'
import { ALGOS, PRESETS, program, shownCode, SORTS } from '../races'
import './Race.css'

const SIZES = [8, 16, 32]
const SORT_KINDS: Record<SortKind, string> = { shuffled: 'Shuffled', nearly: 'Nearly sorted', reversed: 'Reversed', repeats: 'Many repeats' }
const SEARCH_KINDS: Record<SearchKind, string> = { start: 'Near the start', end: 'Near the end', missing: 'Missing' }
type Speed = 'Slow' | 'Normal' | 'Fast'
/** [milliseconds per tick, operations per tick]. Both lanes always get the same tick. */
const pace = (speed: Speed, size: number, search: boolean): [number, number] =>
  search ? [{ Slow: 1200, Normal: 600, Fast: 250 }[speed], 1]
    : speed === 'Slow' ? [450, 1] : [100, (size / 8) * (speed === 'Fast' ? 3 : 1)]

type Setup = { pair: [string, string]; size: number; sortKind: SortKind; searchKind: SearchKind }
type Recorded = { lanes: Recording[]; bigger: number[] }

const isSearch = (s: Setup) => ALGOS[s.pair[0]].kind === 'search'
const makeData = (s: Setup, size = s.size): Data => (isSearch(s) ? searchData(s.searchKind, size) : sortData(s.sortKind, size))

async function record(id: string, data: Data, withEvents = true): Promise<Recording> {
  const r = await run(program(id, data, withEvents), '', () => {})
  if (r.error) throw new Error(`The race could not run. Python said: ${r.error.message}`)
  return JSON.parse(r.output)
}

function Bars({ values, from, frame, top, label }: { values: (number | null)[]; from: number; frame: Frame; top: number; label: string }) {
  const hits = touched(frame), main = from === 0
  const shown = values.filter((v) => v !== null)
  return (
    <div className={`race-bars race-n${values.length}`} role="img" aria-label={`${label}: ${shown.join(', ') || 'empty'}`}>
      {values.map((v, i) => {
        const hit = hits.includes(from + i) ? (frame.mark![0] === 'c' ? 'compared' : 'written') : ''
        const out = main && (i < frame.lo || i > frame.hi) && !frame.final[i]
        return (
          <div key={i} className={`race-slot ${hit} ${main && frame.final[i] ? 'final' : ''} ${out ? 'out' : ''}`}>
            {v !== null && <><small>{v}</small><i style={{ height: `calc((100% - 2.6rem) * ${v / top})` }} /></>}
            <b>{hit === 'compared' ? '▲' : hit === 'written' ? '◆' : ''}</b>
          </div>
        )
      })}
    </div>
  )
}

function Lane({ id, all, op, top, playing }: { id: string; all: Frame[]; op: number; top: number; playing: boolean }) {
  const { name, kind } = ALGOS[id]
  const last = all.length - 1, done = last > 0 && op >= last
  const frame = done ? { ...all[last], mark: null } : frameAt(all, op)
  const says = !done ? describe(frame)
    : kind === 'sort' ? 'Finished. The list is in order.'
    : frame.final.includes(true) ? `Finished. Found at position ${frame.final.indexOf(true)}.` : 'Finished. The target is not in the list.'
  return (
    <section className={`race-lane ${done ? 'done' : ''}`} aria-label={name}>
      <header><h3>{name}</h3><p className="race-count"><b>{Math.min(op, last)}</b> {Math.min(op, last) === 1 ? 'operation' : 'operations'}</p></header>
      <Bars values={frame.list} from={0} frame={frame} top={top} label={`${name}, the list`} />
      {id === 'merge' && <div className="race-spare"><p className="note">Spare list</p><Bars values={frame.spare} from={frame.list.length} frame={frame} top={top} label={`${name}, the spare list`} /></div>}
      <p className="race-says" aria-live={playing ? 'off' : 'polite'}>{says}</p>
    </section>
  )
}

export function Race() {
  const [setup, setSetup] = useState<Setup>({ pair: PRESETS[0] as [string, string], size: 16, sortKind: 'shuffled', searchKind: 'start' })
  const [custom, setCustom] = useState(false)
  const [data, setData] = useState(() => makeData(setup))
  const [guess, setGuess] = useState<0 | 1 | 'unsure' | null>(null)
  const [recorded, setRecorded] = useState<Recorded | null>(null)
  const [op, setOp] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>('Normal')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const busyRef = useRef(false)
  const question = useRef<HTMLHeadingElement>(null)
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => () => { if (busyRef.current) stop() }, [])

  const { pair, size } = setup, search = isSearch(setup)
  const names = pair.map((id) => ALGOS[id].name)
  const lanes = useMemo(() => pair.map((_, i) => frames(data.list, recorded?.lanes[i].events ?? [])), [data, recorded, pair])
  const end = recorded ? Math.max(...lanes.map((l) => l.length)) - 1 : 0
  const over = !!recorded && op >= end
  const ops = recorded?.lanes.map((l) => l.ops) ?? [0, 0]
  const best = winner(ops[0], ops[1])
  const [delay, perTick] = pace(speed, size, search)

  useEffect(() => {
    if (!playing) return
    if (over) return setPlaying(false)
    const t = setTimeout(() => setOp(Math.min(op + perTick, end)), delay)
    return () => clearTimeout(t)
  }, [playing, over, op, end, delay, perTick])

  function change(part: Partial<Setup>) {
    const next = { ...setup, ...part }
    setSetup(next); setData(makeData(next))
    setGuess(null); setRecorded(null); setOp(0); setPlaying(false); setNotice('')
  }

  async function begin(play: boolean) {
    setBusy(true); busyRef.current = true
    setNotice(pythonReady() ? 'Python is running both programs.' : 'Waking up Python. The first time takes a few seconds.')
    try {
      const twice = makeData(setup, size * 2)
      const a = await record(pair[0], data), b = await record(pair[1], data)
      const bigger = [(await record(pair[0], twice, false)).ops, (await record(pair[1], twice, false)).ops]
      setRecorded({ lanes: [a, b], bigger })
      setNotice(play && calm ? 'Your device asks for less motion, so nothing moves by itself. Press Next step, or skip to the end.' : '')
      setPlaying(play && !calm)
      if (!play) setOp(1)
      track.current?.scrollIntoView({ block: 'nearest' })
    } catch (e) {
      setNotice((e as Error).message)
    }
    setBusy(false); busyRef.current = false
  }

  const main = () => {
    if (busy) stop()
    else if (!recorded) begin(true)
    else setPlaying(!playing)
  }
  const raceValue = custom ? 'custom' : pair.join()
  const pick = (value: string) => {
    setCustom(value === 'custom')
    change({ pair: value === 'custom' ? (search ? ['bubble', 'insertion'] : pair) : value.split(',') as [string, string] })
  }
  const pickLane = (i: number, id: string) => change({ pair: pair.map((p, k) => (k === i ? id : p)) as [string, string] })
  const first = ops[0] === ops[1] || !recorded || op < Math.min(...ops) ? '' : `${names[best!]} finished first.`
  const top = Math.max(...data.list)

  return (
    <main className="page wide race">
      <h1>Race two algorithms</h1>
      <p className="tip">Both get the same numbers. Watch which one needs less work, and see why.</p>

      <fieldset className="card race-setup" disabled={busy}>
        <legend className="sr">Set up the race</legend>
        <div className="filters">
          <label>Race
            <select value={raceValue} onChange={(e) => pick(e.target.value)}>
              {PRESETS.map((p) => <option key={p.join()} value={p.join()}>{ALGOS[p[0]].name} and {ALGOS[p[1]].name.toLowerCase()}</option>)}
              <option value="custom">Pick any two sorts</option>
            </select>
          </label>
          {custom && pair.map((id, i) => (
            <label key={i}>{i ? 'Second sort' : 'First sort'}
              <select value={id} onChange={(e) => pickLane(i, e.target.value)}>
                {SORTS.map((s) => <option key={s} value={s} disabled={s === pair[1 - i]}>{ALGOS[s].name}</option>)}
              </select>
            </label>
          ))}
          <label>How many numbers
            <select value={size} onChange={(e) => change({ size: Number(e.target.value) })}>{SIZES.map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          {search ? (
            <label>Where the target is
              <select value={setup.searchKind} onChange={(e) => change({ searchKind: e.target.value as SearchKind })}>{Object.entries(SEARCH_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
          ) : (
            <label>Kind of list
              <select value={setup.sortKind} onChange={(e) => change({ sortKind: e.target.value as SortKind })}>{Object.entries(SORT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
          )}
        </div>
      </fieldset>

      <div className="card">
        <h2 ref={question} tabIndex={-1}>Who will win?</h2>
        <div className="controls" role="group" aria-label="Your guess">
          {([0, 1, 'unsure'] as const).map((g) => (
            <button key={g} className={guess === g ? 'race-picked' : ''} aria-pressed={guess === g} disabled={busy || !!recorded} onClick={() => setGuess(g)}>
              {guess === g && <span aria-hidden>✓&nbsp;</span>}{g === 'unsure' ? "I'm not sure" : names[g]}
            </button>
          ))}
        </div>
        <p className="race-rule">
          <b>Fair race:</b> we count each time {search ? 'an item is compared with the target' : 'two items are compared and each time an item is written into a list, copies included'}. Each tick, both lanes do {perTick === 1 ? '1 counted operation' : `${perTick} counted operations`}.
        </p>
        <div className="controls">
          <button className={busy ? 'danger' : 'primary'} disabled={guess === null || over || (calm && !!recorded)} onClick={main}>{busy ? 'Stop' : playing ? 'Pause' : op > 0 && !over ? 'Continue' : 'Start'}</button>
          <button disabled={guess === null || busy || over} onClick={() => { setPlaying(false); if (recorded) setOp(op + 1); else begin(false) }}>Next step</button>
          <button disabled={!recorded} onClick={() => { setOp(0); setPlaying(!calm) }}>Restart</button>
          <button disabled={!recorded || over} onClick={() => { setPlaying(false); setOp(end) }}>Skip to the end</button>
          {!calm && <label>Speed <select value={speed} onChange={(e) => setSpeed(e.target.value as Speed)}>{(['Slow', 'Normal', 'Fast'] as const).map((s) => <option key={s}>{s}</option>)}</select></label>}
        </div>
        <p className="notice race-status" role="status">{over ? (best === null ? 'It is a tie.' : `${names[best]} wins.`) : first || notice || (guess === null ? 'Pick a guess first, then press Start.' : recorded ? '' : 'Ready when you are.')}</p>

        {search && <p className="race-target">Looking for <b>{data.target}</b></p>}
        <div className="race-lanes" ref={track}>
          {pair.map((id, i) => <Lane key={i} id={id} all={lanes[i]} op={op} top={top} playing={playing} />)}
        </div>
        <ul className="race-legend">
          <li className="compared"><i /><b>▲</b> compared</li>
          {!search && <li className="written"><i /><b>◆</b> written</li>}
          <li className="final"><i /> {search ? 'found' : 'in its final place'}, thick line below</li>
          {search && <li className="out"><i /> ruled out, only an outline</li>}
        </ul>
      </div>

      {over && (
        <section className="card" aria-label="Result">
          {best !== null && guess === best && <Confetti />}
          <div className="says">
            <Lambu blocks={2} mood="wow" />
            <p className="narration">{best === null ? 'A tie. Well run, both of you.' : `Well run, ${names[best].toLowerCase()}.`}{' '}
              {guess === 'unsure' ? 'Not being sure is fine. Now you have seen it.' : best === null ? 'Nobody could have guessed that.' : guess === best ? 'You guessed right.' : `You guessed ${names[guess!].toLowerCase()}. Good try. The reasons are below.`}</p>
          </div>
          <p className="verdict">{outcome(names, ops)}</p>
          {pair.map((id) => <p key={id}>{ALGOS[id].how}</p>)}
          <h3>What if the list doubles?</h3>
          <p>{growth(names, ops, recorded.bigger, size)}</p>
          <div className="controls">
            <button className="primary" onClick={() => { change({}); question.current?.focus() }}>New race</button>
            {[...new Map(pair.map((id) => [ALGOS[id].lesson, ALGOS[id].lessonTitle]))].map(([id, title]) => <a key={id} className="button" href={`#/lesson/${id}`}>Lesson: {title}</a>)}
          </div>
        </section>
      )}

      <details className="card">
        <summary>See the Python code of both</summary>
        <p>This is the code that runs in the race. A small recorder around it does the counting.</p>
        <div className="race-lanes">
          {pair.map((id) => <div key={id}><h3>{ALGOS[id].name}</h3><Editor value={shownCode(id)} label={`${ALGOS[id].name} code`} /></div>)}
        </div>
      </details>
    </main>
  )
}

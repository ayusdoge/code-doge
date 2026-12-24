// No green here: that is the colour of his head.
const BODY = ['--sun', '--tomato', '--sky', '--mango', '--candy']
type Mood = 'happy' | 'oops' | 'wow'

function Head({ x, y, flip, mood }: { x: number; y: number; flip?: boolean; mood: Mood }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      {mood !== 'oops' && <path d="M17 6h9m0 0 5-4m-5 4 5 4" fill="none" stroke="var(--tomato)" strokeWidth="3" strokeLinecap="round" />}
      <rect x="-19" y="-21" width="40" height="38" rx="13" fill="var(--leaf)" />
      <circle cx="-3" cy="-6" r="7" fill="#fff" /><circle cx="13" cy="-6" r="7" fill="#fff" />
      <circle cx={mood === 'oops' ? -4 : -1} cy="-5" r="3.4" fill="#211a45" /><circle cx={mood === 'oops' ? 12 : 15} cy="-5" r="3.4" fill="#211a45" />
      {mood === 'wow' ? <ellipse cx="6" cy="9" rx="4" ry="4.5" fill="#211a45" />
        : <path d={mood === 'oops' ? 'M0 11q6 -5 12 0' : 'M-1 6q7 7 14 0'} fill="none" stroke="#211a45" strokeWidth="2.6" strokeLinecap="round" />}
    </g>
  )
}

/** He starts with three blocks, so he looks like a snake before the first lesson. */
export const lambuLength = (lessons: number) => lessons + 3

/** Lambu the snake. His body is a list that gains a block with each finished lesson, and it turns back at the end of a row. */
export function Lambu({ blocks = 3, perRow = 12, mood = 'happy' }: { blocks?: number; perRow?: number; mood?: Mood }) {
  const STEP = 30, total = blocks + 1
  const spot = (i: number) => {
    const row = Math.floor(i / perRow), col = i % perRow
    return { x: 24 + (row % 2 ? perRow - 1 - col : col) * STEP, y: 28 + row * 38, flip: row % 2 === 1 }
  }
  const head = spot(blocks)
  const width = Math.min(total, perRow) * STEP + 34, height = Math.ceil(total / perRow) * 38 + 14
  return (
    <svg className="lambu" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`Lambu the snake, ${blocks} blocks long`}>
      {Array.from({ length: blocks }, (_, i) => {
        const { x, y } = spot(i)
        return <g key={i} transform={`translate(${x} ${y})`}><rect x="-13" y="-13" width="26" height="28" rx="6" fill={`var(${BODY[i % BODY.length]})`} /><text y="7" textAnchor="middle">{i}</text></g>
      })}
      <Head {...head} mood={mood} />
    </svg>
  )
}

export function Confetti() {
  return <div className="confetti" aria-hidden>{Array.from({ length: 36 }, (_, i) => (
    <i key={i} style={{ left: `${(i * 37) % 100}%`, background: `var(${BODY[i % BODY.length]})`, animationDelay: `${(i % 9) * 60}ms`, rotate: `${i * 47}deg` }} />
  ))}</div>
}

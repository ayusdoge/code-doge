/** Lambu seen from above, looking right, in a square of 100. The result card in views/Daily.tsx draws the same paths. */
export const SHAPES = {
  skull: 'M-40 -21C-16 -40 42 -34 46 0C42 34 -16 40 -40 21Z',
  tongue: 'M44 0h16m0 0 11 -8m-11 8 11 8',
  body: 'M-196 14c26 -46 52 -46 78 -8s46 30 82 -6',
}
export type Mood = 'happy' | 'oops' | 'wow'

export function Head({ mood = 'happy' }: { mood?: Mood }) {
  return (
    <>
      {mood !== 'oops' && <path className="lambu-tongue" d={SHAPES.tongue} />}
      <path className="lambu-skull" d={SHAPES.skull} />
      {[-18, 18].map((y) => mood === 'oops'
        ? <path key={y} className="lambu-shut" d={`M1 ${y}q9 9 18 0`} />
        : <g key={y}><circle className="lambu-eye" cx="10" cy={y} r={mood === 'wow' ? 14 : 11} /><circle className="lambu-pupil" cx="14" cy={y} r={mood === 'wow' ? 7 : 5.5} /></g>)}
    </>
  )
}

export function Lambu({ mood = 'happy' }: { mood?: Mood }) {
  return (
    <svg className="lambu" viewBox="-222 -50 300 100" width="132" height="44" role="img" aria-label="Lambu the snake">
      <path className="lambu-body" d={SHAPES.body} strokeWidth="42" />
      <path className="lambu-bands" d={SHAPES.body} strokeWidth="42" strokeDasharray="10 26" />
      <Head mood={mood} />
    </svg>
  )
}

/** Doge, our own drawing, in the mood of the meme: round, calm and a little worried. It is plain SVG text, because
    the page, the result card in views/Daily.tsx and the app icon all use the same drawing. */
export type Mood = 'happy' | 'oops' | 'wow'
const FUR = '#eba44a', SHADE = '#cf8530', CREAM = '#fff0d6', INK = '#172a45', RED = '#d42a58'

const eyes: Record<Mood, string> = {
  // The famous sideways look.
  happy: [70, 130].map((x) => `<ellipse cx="${x}" cy="79" rx="12.5" ry="10.5" fill="#fff"/><circle cx="${x + 4}" cy="80" r="8.5" fill="${INK}"/><circle cx="${x + 7}" cy="76.500" r="2.800" fill="#fff"/><path d="M${x - 14} 75q14-12 28 0" fill="none" stroke="${INK}" stroke-width="4"/>`).join(''),
  wow: [70, 130].map((x) => `<circle cx="${x}" cy="78" r="14" fill="#fff"/><circle cx="${x}" cy="78" r="11.500" fill="${INK}"/><circle cx="${x + 4}" cy="73" r="4" fill="#fff"/><circle cx="${x - 4}" cy="83" r="2" fill="#fff"/>`).join(''),
  oops: `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M58 82q12 8 24-1M118 81q12 9 24 1"/><path d="M57 68l20-7M143 68l-20-7" stroke-width="4"/></g>`,
}
const mouth: Record<Mood, string> = {
  happy: `<path d="M83 109q8 9 17 0q9 9 17 0" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`,
  wow: `<path d="M81 107q19 9 38 0q1 25-19 25t-19-25z" fill="${INK}"/><path d="M89 123q11-9 22 0q-3 9-11 9t-11-9z" fill="#ff8398"/>`,
  oops: `<path d="M86 117q14-11 28 0" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`,
}

/** The head alone fits in 14 -14 172 160. */
export const headOf = (mood: Mood) => `
<path d="M37 62L35 9q1-10 10-5l42 28zM163 62l2-53q-1-10-10-5l-42 28z" fill="${FUR}"/>
<path d="M46 46l-1-26 21 16zM154 46l1-26-21 16z" fill="${SHADE}"/>
<path d="M100 19c48 0 78 29 78 68 0 38-33 57-78 57s-78-19-78-57c0-39 30-68 78-68z" fill="${FUR}"/>
<path d="M100 85c9-17 26-13 40-6 14 6 27 7 35 19-4 31-34 46-75 46s-71-15-75-46c8-12 21-13 35-19 14-7 31-11 40 6z" fill="${CREAM}"/>
<ellipse cx="69" cy="54" rx="10" ry="6" fill="${CREAM}"/><ellipse cx="131" cy="54" rx="10" ry="6" fill="${CREAM}"/>
<ellipse cx="45" cy="108" rx="11" ry="7" fill="#ffb7a8"/><ellipse cx="155" cy="108" rx="11" ry="7" fill="#ffb7a8"/>
${eyes[mood]}<path d="M88 92q12-7 24 0q1 9-12 13q-13-4-12-13z" fill="${INK}"/>${mouth[mood]}
${mood === 'oops' ? `<ellipse cx="100" cy="17" rx="17" ry="13" fill="#ff8398"/><path d="M92 14q8-7 16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : ''}`

/** All of him fits in 0 -14 206 236. */
export const dogeOf = (mood: Mood) => `
<g class="doge-tail"><path d="M150 196c44 2 54-46 26-52-19-3-22 21-6 23" fill="none" stroke="${SHADE}" stroke-width="19" stroke-linecap="round"/></g>
<path d="M60 126c-34 26-44 88-10 92h100c34-4 24-66-10-92z" fill="${FUR}"/>
<path d="M100 134c-28 0-38 52-25 84h50c13-32 3-84-25-84z" fill="${CREAM}"/>
<path d="M51 178q-9 22 2 38M149 178q9 22-2 38" fill="none" stroke="${SHADE}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="74" cy="212" rx="21" ry="10" fill="${CREAM}"/><ellipse cx="126" cy="212" rx="21" ry="10" fill="${CREAM}"/>
<path d="M68 208v7M78 208v7M122 208v7M132 208v7" stroke="${SHADE}" stroke-width="3" stroke-linecap="round"/>
<path d="M52 134q48 28 96 0l-5 18q-15 8-28 10l-15 23-15-23q-13-2-28-10z" fill="${RED}"/>
<g class="doge-head">${headOf(mood)}</g>`

export const PAW = 'M0 3c7 0 13 6 12 12-1 5-7 4-12 4s-11 1-12-4c-1-6 5-12 12-12zM-14-6c4-1 7 3 7 7s-3 6-6 5-6-4-6-7 2-5 5-5zM14-6c-4-1-7 3-7 7s3 6 6 5 6-4 6-7-2-5-5-5zM-5-15c4 0 6 4 5 8s-3 6-6 5-5-4-4-8 2-5 5-5zM5-15c-4 0-6 4-5 8s3 6 6 5 5-4 4-8-2-5-5-5z'

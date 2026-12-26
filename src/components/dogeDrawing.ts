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

const NAVY = '#223a5e', GOLD = '#f5b82e', GOLD_LOW = '#b97a10'
/** Clothes from the shop, by the ids in coins.ts. Hats reach up to y -48. */
const CLOTHES: Record<string, string> = {
  party: `<path d="M68 30L100-36l32 66q-32 12-64 0z" fill="#3b7ff0"/><path d="M80 5l37-6 7 14-50 8zM92-19l12-2 7 13-25 5z" fill="#cdf04a"/><circle cx="100" cy="-38" r="9" fill="${RED}"/>`,
  graduate: `<path d="M60 14v28q40 17 80 0V14z" fill="${NAVY}"/><path d="M100-22l78 28-78 28L22 6z" fill="#2f4d7a"/><path d="M100 6l58 9v28" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linejoin="round"/><path d="M151 40h14l3 20h-20z" fill="${GOLD}"/>`,
  crown: `<path d="M57 33l-8-50 28 21L100-28l23 32 28-21-8 50q-43 14-86 0z" fill="${GOLD}"/><path d="M57 33l-2-12q45 14 90 0l-2 12q-43 14-86 0z" fill="${GOLD_LOW}"/><circle cx="100" cy="13" r="7" fill="${RED}"/><circle cx="74" cy="13" r="5" fill="#3b7ff0"/><circle cx="126" cy="13" r="5" fill="#3b7ff0"/>`,
  headphones: `<path d="M22 84C16-20 184-20 178 84" fill="none" stroke="${NAVY}" stroke-width="12"/><rect x="6" y="64" width="28" height="48" rx="13" fill="#3b7ff0"/><rect x="166" y="64" width="28" height="48" rx="13" fill="#3b7ff0"/>`,
  helmet: `<path d="M44 148q56 30 112 0v14q-56 28-112 0z" fill="#cfdbe7"/><circle cx="100" cy="66" r="98" fill="#fff" fill-opacity=".2" stroke="#eef4fa" stroke-width="9"/><circle cx="100" cy="66" r="102" fill="none" stroke="#9fb2c6" stroke-width="3"/><path d="M34 22q18-30 48-38" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`,
  glasses: `<g fill="#fff" fill-opacity=".25" stroke="${NAVY}" stroke-width="6"><circle cx="70" cy="79" r="24"/><circle cx="130" cy="79" r="24"/><path d="M94 75q6-5 12 0M46 74l-20-5M154 74l20-5" fill="none"/></g>`,
  shades: `<path d="M32 64h136v10h-8v8h-6v10h-6v8h-36v-8h-6V80H94v12h-6v8H52v-8h-6V82h-6v-8h-8z" fill="${INK}"/><path d="M56 74h8v8h8v8h-8v-8h-8zM116 74h8v8h8v8h-8v-8h-8z" fill="#fff"/>`,
}
const SCARVES: Record<string, string> = { 'scarf-leaf': '#1f9d57', 'scarf-night': NAVY, 'scarf-gold': GOLD }
/** What he has on, by place. A name that is not in the shop draws nothing, because friends' clothes arrive from the database. */
export type Wear = Record<string, string>
const known = (list: Record<string, string>, id: string | undefined) => (id !== undefined && Object.hasOwn(list, id) ? list[id] : '')

/** The head alone fits in 14 -14 172 160, or 0 -50 200 216 with any hat. */
export const headOf = (mood: Mood, wear: Wear = {}) => `
<g class="doge-ear-l"><path d="M37 62L35 9q1-10 10-5l42 28z" fill="${FUR}"/><path d="M46 46l-1-26 21 16z" fill="${SHADE}"/></g>
<g class="doge-ear-r"><path d="M163 62l2-53q-1-10-10-5l-42 28z" fill="${FUR}"/><path d="M154 46l1-26-21 16z" fill="${SHADE}"/></g>
<path d="M100 19c48 0 78 29 78 68 0 38-33 57-78 57s-78-19-78-57c0-39 30-68 78-68z" fill="${FUR}"/>
<path d="M100 85c9-17 26-13 40-6 14 6 27 7 35 19-4 31-34 46-75 46s-71-15-75-46c8-12 21-13 35-19 14-7 31-11 40 6z" fill="${CREAM}"/>
<ellipse cx="69" cy="54" rx="10" ry="6" fill="${CREAM}"/><ellipse cx="131" cy="54" rx="10" ry="6" fill="${CREAM}"/>
<ellipse cx="45" cy="108" rx="11" ry="7" fill="#ffb7a8"/><ellipse cx="155" cy="108" rx="11" ry="7" fill="#ffb7a8"/>
<g class="doge-eyes">${eyes[mood]}</g><path d="M88 92q12-7 24 0q1 9-12 13q-13-4-12-13z" fill="${INK}"/><g class="doge-mouth">${mouth[mood]}</g><g class="doge-jaw" opacity="0">${mouth.wow}</g>
${mood === 'oops' ? `<ellipse cx="100" cy="17" rx="17" ry="13" fill="#ff8398"/><path d="M92 14q8-7 16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : ''}${known(CLOTHES, wear.face)}${known(CLOTHES, wear.head)}`

/** A front leg that only shows while he acts something out. It hangs from the shoulder, and Doge.css turns it. */
const arm = (side: 'l' | 'r', x: number) => `<g class="doge-arm-${side}" opacity="0"><path d="M${x} 152v44" fill="none" stroke="${SHADE}" stroke-width="27" stroke-linecap="round"/><path d="M${x} 152v44" fill="none" stroke="${FUR}" stroke-width="22" stroke-linecap="round"/><circle cx="${x}" cy="200" r="13" fill="${CREAM}"/></g>`

/** All of him fits in 0 -14 206 236, or 0 -50 206 272 with any hat. */
export const dogeOf = (mood: Mood, wear: Wear = {}) => `
<g class="doge-tail"><path d="M150 196c44 2 54-46 26-52-19-3-22 21-6 23" fill="none" stroke="${SHADE}" stroke-width="19" stroke-linecap="round"/></g>
<path d="M60 126c-34 26-44 88-10 92h100c34-4 24-66-10-92z" fill="${FUR}"/>
<path d="M100 134c-28 0-38 52-25 84h50c13-32 3-84-25-84z" fill="${CREAM}"/>
<path d="M51 178q-9 22 2 38M149 178q9 22-2 38" fill="none" stroke="${SHADE}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="74" cy="212" rx="21" ry="10" fill="${CREAM}"/><ellipse cx="126" cy="212" rx="21" ry="10" fill="${CREAM}"/>
<path d="M68 208v7M78 208v7M122 208v7M132 208v7" stroke="${SHADE}" stroke-width="3" stroke-linecap="round"/>
<path d="M52 134q48 28 96 0l-5 18q-15 8-28 10l-15 23-15-23q-13-2-28-10z" fill="${known(SCARVES, wear.scarf) || RED}"/>
<g class="doge-head">${headOf(mood, wear)}</g>${arm('l', 60)}${arm('r', 140)}`

export const PAW = 'M0 3c7 0 13 6 12 12-1 5-7 4-12 4s-11 1-12-4c-1-6 5-12 12-12zM-14-6c4-1 7 3 7 7s-3 6-6 5-6-4-6-7 2-5 5-5zM14-6c-4-1-7 3-7 7s3 6 6 5 6-4 6-7-2-5-5-5zM-5-15c4 0 6 4 5 8s-3 6-6 5-5-4-4-8 2-5 5-5zM5-15c-4 0-6 4-5 8s3 6 6 5 5-4 4-8-2-5-5-5z'

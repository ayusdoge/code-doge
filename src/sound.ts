import { countAnswer, get } from './store'
import { bonk, finished, praise, soundFile } from './words'

let audio: AudioContext | undefined

/** Short notes made in the browser. They also cover for a recording that has not loaded. [pitch, start, length] */
const TUNES = {
  tap: [[520, 0, 0.05]],
  right: [[660, 0, 0.1], [990, 0.09, 0.18]],
  notYet: [[300, 0, 0.12], [250, 0.1, 0.18]],
  coins: [[880, 0, 0.07], [1175, 0.07, 0.09], [1568, 0.16, 0.09], [1175, 0.25, 0.08], [1760, 0.33, 0.3]],
  finish: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.35]],
} as const

/** Hears how loud Doge is, from 0 to 1, about 60 times a second while he talks, then null. His mouth follows it. */
type Listener = (loud: number | null) => void
const listeners = new Set<Listener>()
export const onVoice = (f: Listener) => { listeners.add(f); return () => { listeners.delete(f) } }
let talking = 0
function follow(source: AudioBufferSourceNode, starts: number) {
  const meter = audio!.createAnalyser(), wave = new Uint8Array(512), turn = ++talking
  meter.fftSize = 512
  source.connect(meter)
  let done = false, open = 0
  source.onended = () => { done = true }
  const look = () => {
    if (turn !== talking) return
    if (done) return listeners.forEach((f) => f(null))
    if (audio!.currentTime >= starts) {
      meter.getByteTimeDomainData(wave)
      const loud = Math.min(1, Math.sqrt(wave.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / wave.length) * 5)
      // A mouth opens fast and closes slowly. The raw loudness jumps about too much to look like speech.
      open += (loud - open) * (loud > open ? 0.45 : 0.2)
      listeners.forEach((f) => f(open))
    }
    requestAnimationFrame(look)
  }
  look()
}

const recordings = new Map<string, Promise<AudioBuffer | null>>()

function load(name: string) {
  let p = recordings.get(name)
  if (!p) {
    p = fetch(`/sounds/${name}.mp3`).then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((b) => audio!.decodeAudioData(b)).catch(() => null)
    recordings.set(name, p)
  }
  return p
}

/** Plays a recording. Gives false if there is none, or it came too late to still fit what is on the screen. */
async function recording(name: string, volume: number, wait = 0, voice = false) {
  if (!get().sound) return true
  try {
    audio ??= new AudioContext()
    audio.resume()
    const asked = audio.currentTime, sound = await load(name)
    if (!sound || audio.currentTime - asked > 1.5) return false
    if (!get().sound) return true
    const source = audio.createBufferSource(), gain = audio.createGain()
    source.buffer = sound
    gain.gain.value = volume
    source.connect(gain).connect(audio.destination)
    const starts = Math.max(audio.currentTime, asked + wait)
    source.start(starts)
    if (voice) follow(source, starts)
    return true
  } catch { return false }
}

/** Every answer in the app comes through here, so this is where they are counted for the quests. Right or not yet: the sound, then Doge says the words that `praise` or `bonk` show for the same key. */
export async function answer(right: boolean, key: string) {
  countAnswer(right)
  const line = recording(soundFile(right ? praise(key) : bonk(key)), 0.8, 0.35, true)
  if (right || !await recording('bonk-effect', 0.5)) play(right ? 'right' : 'notYet')
  await line
}

/** The end of a lesson: a tune, a bark, a crunch while the XP counts up, then Doge's line. */
export function finish(key: string) {
  play('finish')
  recording('bark', 0.5, 0.4)
  recording('crunch', 0.35, 0.8)
  recording(soundFile(finished(key)), 0.8, 2, true)
}

export function play(name: keyof typeof TUNES) {
  if (!get().sound) return
  try {
    audio ??= new AudioContext()
    audio.resume()
    for (const [pitch, start, length] of TUNES[name]) {
      const at = audio.currentTime + start, tone = audio.createOscillator(), volume = audio.createGain()
      tone.type = 'triangle'
      tone.frequency.value = pitch
      volume.gain.setValueAtTime(0, at)
      volume.gain.linearRampToValueAtTime(name === 'tap' ? 0.05 : 0.12, at + 0.01)
      volume.gain.exponentialRampToValueAtTime(0.001, at + length)
      tone.connect(volume).connect(audio.destination)
      tone.start(at)
      tone.stop(at + length)
    }
  } catch { /* No sound on this device, and nothing depends on it. */ }
}

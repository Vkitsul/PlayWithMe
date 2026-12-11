// Every sound is synthesized: no audio files. Browsers only allow audio after a touch, so `unlock` must be
// called from one.

import { store } from './store.js'

let audio = null
let out = null
const lastPlayed = new Map()

export function unlock() {
  const Ctx = window.AudioContext ?? window.webkitAudioContext
  if (!Ctx) return
  if (!audio) {
    audio = new Ctx()
    out = audio.createDynamicsCompressor()
    const gain = audio.createGain()
    gain.gain.value = 0.5
    out.connect(gain).connect(audio.destination)
  }
  // iOS parks the context after a call or a lock screen.
  if (audio.state !== 'running') audio.resume().catch(() => {})
}

/** One note: `from` -> `to` Hz over `dur` seconds, fading out, starting `at` seconds from now. */
function tone(from, to, dur, { type = 'sine', vol = 0.3, at = 0 } = {}) {
  const t = audio.currentTime + at
  const osc = audio.createOscillator(), g = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(out)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

let noiseBuffer = null
function noise(dur, freq, vol = 0.25, at = 0) {
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    const d = noiseBuffer.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = audio.currentTime + at
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain()
  src.buffer = noiseBuffer
  f.type = 'bandpass'
  f.frequency.value = freq
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out)
  src.start(t)
  src.stop(t + dur)
}

const melody = (notes, step, opts) => notes.forEach((n, i) => tone(n, n, step * 1.8, { ...opts, at: i * step }))

const SOUNDS = {
  tick: () => tone(520, 420, 0.05, { type: 'triangle', vol: 0.14 }),
  tap: () => { tone(320, 180, 0.07, { type: 'triangle', vol: 0.26 }); noise(0.03, 2200, 0.08) },
  hit: () => { tone(240, 90, 0.13, { type: 'triangle', vol: 0.36 }); noise(0.06, 900, 0.16) },
  big: () => { tone(180, 50, 0.28, { vol: 0.5 }); noise(0.22, 500, 0.28) },
  pop: () => tone(380, 860, 0.09, { vol: 0.24 }),
  count: () => tone(440, 440, 0.12, { type: 'square', vol: 0.1 }),
  go: () => melody([660, 880], 0.07, { type: 'square', vol: 0.12 }),
  cheer: () => melody([523, 659, 784, 1047], 0.06, { type: 'triangle', vol: 0.22 }),
  win: () => melody([523, 659, 784, 1047, 784, 1047, 1319], 0.1, { type: 'triangle', vol: 0.26 }),
  boom: () => { tone(120, 30, 0.6, { vol: 0.6 }); noise(0.5, 260, 0.5) },
  drum0: () => { tone(150, 48, 0.2, { vol: 0.6 }); noise(0.02, 1800, 0.1) },
  drum1: () => { tone(220, 150, 0.1, { type: 'triangle', vol: 0.3 }); noise(0.14, 1900, 0.3) },
  drum2: () => { tone(880, 860, 0.16, { type: 'triangle', vol: 0.18 }); noise(0.05, 7000, 0.18) },
  note0: () => tone(262, 262, 0.34, { type: 'triangle', vol: 0.3 }),
  note1: () => tone(330, 330, 0.34, { type: 'triangle', vol: 0.3 }),
  note2: () => tone(392, 392, 0.34, { type: 'triangle', vol: 0.3 }),
  note3: () => tone(523, 523, 0.34, { type: 'triangle', vol: 0.3 }),
  beat: () => noise(0.03, 6000, 0.06),
  splash: () => { noise(0.3, 900, 0.22); tone(500, 180, 0.15, { vol: 0.12 }) },
  thud: () => { tone(150, 60, 0.16, { vol: 0.4 }); noise(0.08, 400, 0.2) },
  roll: () => { for (let k = 0; k < 4; k++) noise(0.03, 2500, 0.1, k * 0.045) },
  splat: () => { tone(260, 120, 0.1, { vol: 0.2 }); noise(0.08, 1300, 0.14) },
  shoot: () => { tone(700, 180, 0.12, { type: 'square', vol: 0.1 }); noise(0.05, 1600, 0.1) },
}

/** Plays a sound by name, at most once every 35 ms so busy physics never turns into a buzz. */
export function sfx(name) {
  if (!audio || audio.state !== 'running' || !store.sound) return
  const now = audio.currentTime
  if (now - (lastPlayed.get(name) ?? -1) < 0.035) return
  lastPlayed.set(name, now)
  SOUNDS[name]?.()
}

/** Names of every sound, for tests. */
export const soundNames = Object.keys(SOUNDS)

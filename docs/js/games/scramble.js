// Word Scramble: both players get the same jumbled letters. Tap them in order to spell the word; the first to get it
// right takes the round. Any real word from the list with those letters counts. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { shuffle } from '../solo.js'
import { THEMES } from './words.js'

const GOAL = 5, ROUND_TIME = 25, TILE_Y = 110, SLOT_Y = 200
/** Every word of every theme, with its theme, short enough to fit on one row. */
export const WORDS = Object.entries(THEMES).flatMap(([theme, list]) => list.split(' ').filter(w => w.length >= 4 && w.length <= 7).map(word => ({ word, theme })))
const KNOWN = new Set(WORDS.map(w => w.word))

/** Letters of `word` in an order that does not already spell a known word. */
export function jumble(word, random = Math.random) {
  for (let k = 0; k < 50; k++) {
    const s = shuffle([...word], random).join('')
    if (!KNOWN.has(s)) return s
  }
  return [...word].reverse().join('')
}

export class WordScramble extends Scene {
  get hint() { return 'Tap the letters in order to spell the word · first to 5' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.recent = []
    this.after(0.3, () => this.deal())
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  deal() {
    if (this.over) return
    this.round++
    const max = this.round < 3 ? 5 : this.round < 5 ? 6 : 7
    const pool = WORDS.filter(w => w.word.length <= max && !this.recent.includes(w.word))
    const w = pool[Math.floor(Math.random() * pool.length)]
    this.recent = [...this.recent.slice(-15), w.word]
    this.q = { ...w, letters: jumble(w.word), typed: [[], []], wrong: [-9, -9], t0: this.time, done: false }
    sfx('go')
  }

  /** Letter tile k of player pl (row 0: the jumble, row 1: the answer slots), center and size on screen. */
  spot(pl, k, row) {
    const n = this.q.letters.length, s = Math.min(46, (this.W - 16) / n - 6)
    return { ...this.sp(this.W / 2 + (k - (n - 1) / 2) * (s + 6), row ? SLOT_Y : TILE_Y, pl), s }
  }

  draw(ctx) {
    const q = this.q, t = this.time
    if (q) for (const pl of PLAYERS) {
      const a = this.angle(pl), typed = q.typed[pl], shake = t - q.wrong[pl] < 0.3 ? Math.sin(t * 70) * 5 : 0
      ;[...q.letters].forEach((ch, k) => {
        const b = this.spot(pl, k, 0), used = typed.includes(k)
        box(ctx, b.x - b.s / 2, b.y - b.s / 2 + 4, b.s, b.s, C.ink, { r: 12 })
        box(ctx, b.x - b.s / 2, b.y - b.s / 2 + (used ? 4 : 0), b.s, b.s, used ? '#BDB3A0' : C.cream, { stroke: C.ink, line: 3, r: 12 })
        if (!used) label(ctx, ch, b.x, b.y, b.s * 0.55, { fill: C.ink, outline: null, angle: a })
      })
      for (let k = 0; k < q.letters.length; k++) {
        const b = this.spot(pl, k, 1), ch = typed[k] !== undefined ? q.letters[typed[k]] : q.done ? q.word[k] : null
        const fill = q.done && q.winner === pl ? '#6CCB5F' : ch ? PLAYER_COLOR[pl] : 'rgba(255,255,255,0.35)'
        box(ctx, b.x - b.s / 2 + shake, b.y - b.s / 2, b.s, b.s, fill, { stroke: C.ink, line: 3, r: 12 })
        if (ch) label(ctx, ch, b.x + shake, b.y, b.s * 0.55, { angle: a })
      }
      const h = this.sp(this.W / 2, SLOT_Y + 58, pl)
      label(ctx, `Theme: ${q.theme}`, h.x, h.y, 18, { angle: a, alpha: 0.9 })
      if (!q.done) this.drawClock(ctx, Math.max(0, ROUND_TIME - (t - q.t0)), ROUND_TIME, 34, this.H - 44)
    }
    this.drawScore(ctx, this.score, this.H - 44, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) {
    const q = this.q
    if (!q || q.done || this.time - q.wrong[pl] < 0.3) return
    const typed = q.typed[pl]
    for (let k = 0; k < q.letters.length; k++) {
      // A tap on an answer slot hands that letter and the ones after it back.
      const s = this.spot(pl, k, 1)
      if (k < typed.length && Math.abs(x - s.x) < s.s / 2 + 3 && Math.abs(y - s.y) < s.s / 2 + 3) {
        typed.splice(k)
        return sfx('tick')
      }
      const b = this.spot(pl, k, 0)
      if (typed.includes(k) || Math.abs(x - b.x) > b.s / 2 + 3 || Math.abs(y - b.y) > b.s / 2 + 6) continue
      typed.push(k)
      sfx('tap')
      buzz(5)
      if (typed.length === q.letters.length) this.check(pl)
      return
    }
  }

  check(pl) {
    const q = this.q, guess = q.typed[pl].map(k => q.letters[k]).join('')
    if (!KNOWN.has(guess)) {
      q.wrong[pl] = this.time
      sfx('splat')
      buzz(20)
      return this.after(0.3, () => { if (!q.done) q.typed[pl] = [] })
    }
    q.word = guess
    this.end(pl)
  }

  end(pl) {
    const q = this.q
    q.done = true
    q.winner = pl
    if (pl === null) {
      q.typed = [[], []]
      this.pop(`It was ${q.word}`, { size: 30, at: { x: this.W / 2, y: this.H - 110 }, hold: 0.8 })
    } else {
      this.score[pl]++
      const b = this.sp(this.W / 2, SLOT_Y, pl)
      this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.yellow, C.white], 20)
      this.pop('Got it!', { players: [pl], size: 34, color: C.yellow, at: { x: this.W / 2, y: this.H - 110 }, hold: 0.6 })
      this.pop(q.word, { players: [1 - pl], size: 34, at: { x: this.W / 2, y: this.H - 110 }, hold: 0.6 })
      q.typed[1 - pl] = []
      if (this.score[pl] >= GOAL) return this.after(1.4, () => this.finish(pl))
    }
    this.after(2, () => this.deal())
  }

  tick() {
    const q = this.q
    if (q && !q.done && this.time - q.t0 > ROUND_TIME) this.end(null)
  }
}

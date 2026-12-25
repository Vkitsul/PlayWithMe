// Bulls & Cows: each player cracks their own secret code of four different digits from 1 to 6. After each guess you
// see bulls (right digit, right place) and cows (right digit, wrong place). First to crack their code wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const LEN = 4, DIGITS = 6
const TINTS = ['#FF6B7A', '#FFB02E', '#4FBF63', '#3FA3F0', '#9A7BF0', '#F07AB8']

/** Bulls and cows of a guess against a secret, both arrays of digits. */
export function grade(secret, guess) {
  const bulls = guess.filter((d, i) => d === secret[i]).length
  return { bulls, cows: guess.filter(d => secret.includes(d)).length - bulls }
}

export const makeCode = (random = Math.random) => [1, 2, 3, 4, 5, 6].sort(() => random() - 0.5).slice(0, LEN)

export class BullsAndCows extends Scene {
  get hint() { return 'Guess your own secret: four different digits 1 to 6 · bulls are right place, cows wrong place' }

  /** A digit in its own color, so that a guess can be read at a glance. */
  chip(ctx, d, x, y, a, s) {
    box(ctx, x - s / 2, y - s / 2 + s * 0.1, s, s, C.ink, { r: s * 0.26 })
    box(ctx, x - s / 2, y - s / 2, s, s, TINTS[d - 1], { stroke: C.ink, line: s * 0.09, r: s * 0.26 })
    label(ctx, String(d), x, y, s * 0.62, { angle: a })
  }

  build() {
    this.p = PLAYERS.map(() => ({ secret: makeCode(), entry: [], tries: [] }))
    this.key = Math.min((this.W - 40) / 4, 70)
  }

  /** Keypad: 1 to 6, then delete and enter, in two rows of four. */
  keys() {
    const k = this.key, out = []
    ;['1', '2', '3', '4', '5', '6', '⌫', '✓'].forEach((t, i) => out.push({ t, x: this.W / 2 + ((i % 4) - 1.5) * k, y: 40 + (1 - Math.floor(i / 4)) * k * 0.78 }))
    return out
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), me = this.p[pl]
    const key = this.keys().find(b => Math.abs(b.x - l.x) < this.key / 2 && Math.abs(b.y - l.y) < this.key * 0.38)
    if (!key) return
    sfx('tick')
    buzz(4)
    if (key.t === '⌫') return void me.entry.pop()
    if (key.t === '✓') return this.guess(pl)
    const d = Number(key.t)
    if (me.entry.length < LEN && !me.entry.includes(d)) me.entry.push(d)
  }

  guess(pl) {
    const me = this.p[pl]
    if (me.entry.length < LEN) return
    const g = grade(me.secret, me.entry)
    me.tries.push({ guess: me.entry, ...g, t: this.time })
    me.entry = []
    if (g.bulls === LEN) {
      sfx('cheer')
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      return this.finish(pl)
    }
    sfx('pop')
  }

  draw(ctx) {
    const k = this.key
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const b of this.keys()) {
        const p = this.sp(b.x, b.y, pl), used = me.entry.includes(Number(b.t))
        const num = Number(b.t), w = k - 8, h = k * 0.7, ready = b.t === '✓' && me.entry.length === LEN
        box(ctx, p.x - w / 2, p.y - h / 2 + 4, w, h, '#4A4668', { stroke: C.ink, line: 3, r: 11 })
        box(ctx, p.x - w / 2, p.y - h / 2 + (used ? 3 : 0), w, h, b.t === '✓' ? (ready ? '#8FD46B' : '#C9D6BE') : used ? '#A9A4B8' : num ? TINTS[num - 1] : '#FFFDF7', { stroke: C.ink, line: 3, r: 11 })
        box(ctx, p.x - w / 2 + 8, p.y - h / 2 + 5 + (used ? 3 : 0), w - 16, 4, 'rgba(255,255,255,0.5)', { r: 2 })
        label(ctx, b.t, p.x, p.y + (used ? 3 : 0), k * 0.38, { angle: a, ...(num ? { alpha: used ? 0.6 : 1 } : { fill: C.ink, outline: null }) })
      }
      // The guess being typed.
      for (let i = 0; i < LEN; i++) {
        const p = this.sp(this.W / 2 + (i - 1.5) * 46, 40 + k * 1.5, pl)
        box(ctx, p.x - 19, p.y - 22, 38, 44, 'rgba(255,255,255,0.85)', { stroke: PLAYER_COLOR[pl], line: 3, r: 8 })
        if (me.entry[i]) this.chip(ctx, me.entry[i], p.x, p.y, a, 34)
      }
      // The last guesses, newest nearest the player.
      me.tries.slice(-6).reverse().forEach((t, row) => {
        const u = Math.min(1, (this.time - me.tries.at(-1).t) / 0.2), ly = 40 + k * 2.3 + (row + u - 1) * 31, m = this.sp(this.W / 2, ly, pl)
        box(ctx, m.x - 122, m.y - 15, 244, 30, row ? 'rgba(20,18,60,0.45)' : 'rgba(255,255,255,0.25)', { r: 12 })
        t.guess.forEach((d, i) => { const p = this.sp(this.W / 2 - 102 + i * 28, ly, pl); this.chip(ctx, d, p.x, p.y, a, 22) })
        const p = this.sp(this.W / 2 + 62, ly, pl)
        label(ctx, `🐂 ${t.bulls}   🐄 ${t.cows}`, p.x, p.y, 18, { angle: a, fill: C.white })
      })
      const n = this.sp(this.W - 40, 40 + k * 1.5, pl)
      label(ctx, `#${me.tries.length + 1}`, n.x, n.y, 16, { angle: a, alpha: 0.8 })
    }
  }
}

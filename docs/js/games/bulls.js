// Bulls & Cows: each player cracks their own secret code of four different digits from 1 to 6. After each guess you
// see bulls (right digit, right place) and cows (right digit, wrong place). First to crack their code wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const LEN = 4, DIGITS = 6

/** Bulls and cows of a guess against a secret, both arrays of digits. */
export function grade(secret, guess) {
  const bulls = guess.filter((d, i) => d === secret[i]).length
  return { bulls, cows: guess.filter(d => secret.includes(d)).length - bulls }
}

export const makeCode = (random = Math.random) => [1, 2, 3, 4, 5, 6].sort(() => random() - 0.5).slice(0, LEN)

export class BullsAndCows extends Scene {
  get hint() { return 'Guess your own secret: four different digits 1 to 6 · bulls are right place, cows wrong place' }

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
    me.tries.push({ guess: me.entry, ...g })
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
        box(ctx, p.x - k / 2 + 4, p.y - k * 0.36, k - 8, k * 0.72, b.t === '✓' ? '#8FD46B' : used ? '#C9C2B6' : '#FFFDF7', { stroke: C.ink, line: 3, r: 10 })
        label(ctx, b.t, p.x, p.y, k * 0.36, { angle: a, fill: C.ink, outline: null })
      }
      // The guess being typed.
      for (let i = 0; i < LEN; i++) {
        const p = this.sp(this.W / 2 + (i - 1.5) * 46, 40 + k * 1.5, pl)
        box(ctx, p.x - 19, p.y - 22, 38, 44, 'rgba(255,255,255,0.85)', { stroke: PLAYER_COLOR[pl], line: 3, r: 8 })
        if (me.entry[i]) label(ctx, String(me.entry[i]), p.x, p.y, 26, { angle: a, fill: C.ink, outline: null })
      }
      // The last guesses, newest nearest the player.
      me.tries.slice(-6).reverse().forEach((t, row) => {
        const p = this.sp(this.W / 2, 40 + k * 2.2 + row * 30, pl)
        label(ctx, `${t.guess.join(' ')}   🐂 ${t.bulls}  🐄 ${t.cows}`, p.x, p.y, 18, { angle: a, fill: C.white })
      })
      const n = this.sp(this.W - 40, 40 + k * 1.5, pl)
      label(ctx, `#${me.tries.length + 1}`, n.x, n.y, 16, { angle: a, alpha: 0.8 })
    }
  }
}

// Pin the Tail: a donkey shows up for a moment with a star where its tail goes, then the lights go out. Tap where
// you think the star was. The closer tap wins the round; five rounds, the same donkey for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const ROUNDS = 5, SHOW = 1.6

/** Where the donkey stands (local coordinates) and how big it is. */
export const donkey = (random = Math.random) => ({ x: 110 + random() * 160, y: 150 + random() * 130, s: 0.8 + random() * 0.5, flip: random() < 0.5 })
/** The tail spot of a donkey. */
export const tailOf = d => ({ x: d.x + (d.flip ? 1 : -1) * 62 * d.s, y: d.y + 10 * d.s })

export class PinTheTail extends Scene {
  get hint() { return 'Remember where the star is, then tap there in the dark · closest wins the round · five rounds' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  next() {
    this.d = donkey()
    this.shownAt = this.time
    this.taps = [null, null]
    this.reveal = false
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.reveal || this.taps[pl] || this.time - this.shownAt < SHOW) return
    const l = this.lp(x, y, pl)
    if (l.y > this.H - 10) return
    this.taps[pl] = l
    sfx('tap')
    buzz(6)
    if (this.taps.some(t => !t)) return
    this.reveal = true
    const t = tailOf(this.d), [da, db] = this.taps.map(p => Math.hypot(p.x - t.x, p.y - t.y))
    const w = Math.abs(da - db) < 2 ? null : da < db ? 0 : 1
    if (w !== null) this.score[w]++
    sfx(w === null ? 'tick' : 'pop')
    this.pop(w === null ? 'Just as close!' : 'Closer!', { players: w === null ? PLAYERS : [w], size: 30, color: C.yellow, hold: 0.6 })
    this.after(2, () => {
      if (++this.round >= ROUNDS) {
        const [a, b] = this.score
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      this.next()
    })
  }

  draw(ctx) {
    const dark = !this.reveal && this.time - this.shownAt >= SHOW
    for (const pl of PLAYERS) {
      const a = this.angle(pl), d = this.d, b = this.sp(d.x, d.y, pl), t = tailOf(d), tp = this.sp(t.x, t.y, pl)
      if (dark) {
        const p = this.sp(this.W / 2, 220, pl)
        box(ctx, p.x - this.W / 2, p.y - 180, this.W, 360, 'rgba(20,18,40,0.85)', { r: 20 })
        if (!this.taps[pl]) label(ctx, 'Tap where the star was!', p.x, p.y, 20, { angle: a, fill: C.yellow })
      } else {
        blob(ctx, b.x, b.y, 48 * d.s, '#9A8A7A', { angle: a })
        const ear = this.sp(d.x + (d.flip ? -30 : 30) * d.s, d.y + 52 * d.s, pl)
        disc(ctx, ear.x, ear.y, 11 * d.s, '#9A8A7A', 2.5)
        disc(ctx, tp.x, tp.y, 9, C.yellow, 2.5)
      }
      if (this.reveal) for (const who of PLAYERS) {
        const q = this.sp(this.taps[who].x, this.taps[who].y, pl)
        disc(ctx, q.x, q.y, 9, PLAYER_COLOR[who], 2.5)
      }
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Round ${Math.min(this.round + 1, ROUNDS)} of ${ROUNDS} · ${this.score[pl]} – ${this.score[1 - pl]}`, l.x, l.y, 15, { angle: a })
    }
  }
}

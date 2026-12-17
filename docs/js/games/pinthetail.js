// Pin the Tail: a donkey shows up for a moment with a star where its tail goes, then the lights go out. Tap where
// you think the star was. The closer tap wins the round; five rounds, the same donkey for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), d = this.d, t = tailOf(d), tp = this.sp(t.x, t.y, pl)
      if (dark) {
        const p = this.sp(this.W / 2, 220, pl)
        box(ctx, p.x - this.W / 2, p.y - 180, this.W, 360, 'rgba(20,18,40,0.85)', { r: 20 })
        if (!this.taps[pl]) label(ctx, 'Tap where the star was!', p.x, p.y, 20, { angle: a, fill: C.yellow })
      } else {
        this.facing(ctx, d.x, d.y, pl, () => {
          // A donkey from the side: legs, body, mane and a head with long ears, facing away from the star.
          ctx.scale(d.s * (d.flip ? -1 : 1), d.s)
          const grey = '#A79B93', part = (x, y, w, h, r, col = grey) => box(ctx, x, y, w, h, col, { stroke: C.ink, line: 4, r })
          for (const x of [-44, -24, 10, 28]) part(x, 18, 14, 38, 6), part(x, 46, 14, 11, 4, '#4A4350')
          part(-56, -26, 100, 54, 26)
          box(ctx, -40, 6, 64, 18, '#C9BEB5', { r: 9 })
          part(22, -56, 26, 50, 11)
          for (const x of [34, 52]) ctx.save(), ctx.translate(x, -64), ctx.rotate(x === 34 ? -0.25 : 0.2), part(-6, -30, 12, 36, 6), box(ctx, -2.5, -24, 5, 22, '#F2B8C0', { r: 2 }), ctx.restore()
          for (let k = 0; k < 4; k++) disc(ctx, 24 - k * 2, -56 + k * 13, 7, '#5B4A44', 3, false)
          part(26, -70, 46, 38, 17)
          part(54, -56, 28, 25, 11, '#E3D8CE')
          disc(ctx, 50, -54, 6, C.white, 2.5, false)
          disc(ctx, 52, -54, 2.8, C.ink, 0, false)
          disc(ctx, 74, -47, 2.2, C.ink, 0, false)
          seg(ctx, 64, -37, 74, -38, C.ink, 3)
        })
        const r = 14 + Math.sin(this.time * 7) * 1.5
        ctx.beginPath()
        for (let k = 0; k < 10; k++) ctx.lineTo(tp.x + Math.sin(k * 0.628) * (k % 2 ? r * 0.48 : r), tp.y - Math.cos(k * 0.628) * (k % 2 ? r * 0.48 : r))
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      if (this.reveal) for (const who of PLAYERS) {
        const q = this.sp(this.taps[who].x, this.taps[who].y, pl)
        for (const [w, col] of [[9, C.ink], [5, PLAYER_COLOR[who]]]) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(q.x + 12, q.y + (pl ? -10 : 10), q.x + 6, q.y + (pl ? -26 : 26)); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke() }
        disc(ctx, q.x, q.y, 6, C.white, 2.5, false)
      }
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Round ${Math.min(this.round + 1, ROUNDS)} of ${ROUNDS} · ${this.score[pl]} – ${this.score[1 - pl]}`, l.x, l.y, 15, { angle: a })
    }
  }
}

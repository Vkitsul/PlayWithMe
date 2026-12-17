// Silent Beat: four clicks give the beat, then it goes quiet. Keep it up by yourself: tap the next four beats. The closer
// your taps, the more points, up to a hundred a round. Five rounds, each at its own speed. Most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const ROUNDS = 5, CLICKS = 4, BEATS = 4

/** Points for taps at these times when the beats were at those: each beat looks for its nearest tap, spare taps cost too. */
export function points(taps, beats, gap) {
  const off = beats.map(b => Math.min(gap / 2, ...taps.map(t => Math.abs(t - b)))), spare = Math.max(0, taps.length - beats.length)
  return Math.max(0, Math.round(100 - (off.reduce((s, o) => s + o, 0) / beats.length / (gap / 2)) * 160) - spare * 15)
}

export class SilentBeat extends Scene {
  get hint() { return 'Listen to four clicks, then tap the next four beats in the silence · most points wins' }

  build() {
    this.gaps = Array.from({ length: ROUNDS }, () => 0.45 + Math.random() * 0.45)
    this.p = PLAYERS.map(() => ({ taps: [], score: 0, got: null, flash: -9 }))
    this.n = 0
    this.t0 = Infinity
    this.clicks = 0
  }

  begin() { this.t0 = this.time + 0.8 }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], gap = this.gaps[this.n]
    // Taps are silent, or the other player could follow them. The last click is too early for one.
    if (!this.live || this.over || me.got !== null || this.time < this.t0 + (CLICKS - 0.5) * gap) return
    me.taps.push(this.time)
    me.flash = this.time
    buzz(8)
  }

  tick() {
    const gap = this.gaps[this.n], now = this.time - this.t0
    if (this.clicks < CLICKS && now >= this.clicks * gap) {
      this.clicks++
      this.ping = this.time
      sfx('count')
    }
    if (this.p[0].got !== null || now < (CLICKS + BEATS - 0.45) * gap) return
    const beats = Array.from({ length: BEATS }, (_, k) => this.t0 + (CLICKS + k) * gap)
    for (const me of this.p) me.score += me.got = points(me.taps, beats, gap)
    sfx('pop')
    this.after(1.9, () => {
      if (this.n === ROUNDS - 1) {
        const [a, b] = this.p.map(p => p.score)
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      this.n++
      this.clicks = 0
      this.t0 = this.time + 0.6
      for (const me of this.p) Object.assign(me, { taps: [], got: null })
    })
  }

  draw(ctx) {
    const listening = this.clicks < CLICKS || this.time < this.t0 + (CLICKS - 0.5) * this.gaps[this.n], lit = this.time - (this.ping ?? -9) < 0.14
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), hit = this.time - me.flash < 0.12, m = this.sp(this.W / 2, 200, pl)
      // A drum from above: its lacing, the skin and a ring that jumps out at each beat.
      for (let k = 0; k < 14; k++) disc(ctx, m.x + Math.cos(k * 0.449) * 76, m.y + Math.sin(k * 0.449) * 76, 6, C.yellow, 3, false)
      disc(ctx, m.x, m.y, 74, PLAYER_COLOR[pl], 5)
      disc(ctx, m.x, m.y, 60, hit ? C.yellow : listening && lit ? '#FFE9A8' : C.cream, 4, false)
      if (hit || (listening && lit)) { circle(ctx, m.x, m.y, 92); ctx.lineWidth = 6; ctx.strokeStyle = hit ? PLAYER_COLOR[pl] : C.yellow; ctx.stroke() }
      this.facing(ctx, this.W / 2, 200, pl, () => {
        // Two sticks: they play the clicks, then wait for the player.
        const down = hit || (listening && lit)
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.translate(side * 96, 66)
          ctx.rotate(side * (down ? -0.95 : -0.6))
          for (const [w, col] of [[10, C.ink], [5.5, '#D99A5B']]) seg(ctx, 0, 0, 0, -78, col, w)
          disc(ctx, 0, -80, 7, '#F2C88E', 3, false)
          ctx.restore()
        }
      })
      label(ctx, me.got !== null ? `+${me.got}` : listening ? 'Listen' : 'Tap!', m.x, m.y, 27, { angle: a, plate: false })
      for (let k = 0; k < CLICKS + BEATS; k++) {
        // The first four dots are the clicks, the other four your own taps.
        const p = this.sp(this.W / 2 + (k - 3.5) * 34, 318, pl), on = k < CLICKS ? k < this.clicks : k - CLICKS < me.taps.length
        disc(ctx, p.x, p.y, 10, on ? (k < CLICKS ? C.yellow : PLAYER_COLOR[pl]) : 'rgba(255,255,255,0.35)', 3, false)
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Round ${this.n + 1} of ${ROUNDS} · you ${me.score} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}

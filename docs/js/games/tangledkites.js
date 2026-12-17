// Tangled Kites: the strings are all in a tangle. Follow the string of the kite that wags and tap the hand that holds it. The
// same tangles for both, with more and more kites. First to sort out seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, label, seg, disc } from '../draw.js'

export const MANY = [3, 4, 4, 5, 5, 6, 6], FREEZE = 4
const TOP = 344, FOOT = 92, PAINT = ['#FF5A5A', '#FFD34D', '#4C9BFF', '#7BD88F', '#FF9ECF', '#A86BF0']

/** n strings: which hand each kite belongs to, how the strings wind (three bends from 0 to 1), and the kite asked for. */
export function tangle(n, random = Math.random) {
  const mix = () => [...Array(n).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  for (;;) {
    const hands = mix(), levels = [mix(), mix(), mix()], ask = Math.floor(random() * n)
    // At every bend each string has a place of its own, and the asked one ends somewhere else than it began.
    if (hands[ask] !== ask) return { hands, bends: hands.map((_, i) => levels.map(l => l[i] / (n - 1))), ask }
  }
}

export class TangledKites extends Scene {
  get hint() { return 'Follow the string of the kite that wags, tap the hand at its end · first to sort out seven' }

  build() {
    this.all = MANY.map(n => tangle(n))
    this.p = PLAYERS.map(() => ({ k: 0, wrong: -9, at: -1 }))
  }

  x(i, n) { return this.W / 2 + (i - (n - 1) / 2) * Math.min(88, 310 / (n - 1)) }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), n = MANY[me.k], g = this.all[me.k]
    if (!this.live || this.over || this.time - me.wrong < FREEZE || l.y > 130) return
    const i = [...Array(n).keys()].sort((a, b) => Math.abs(this.x(a, n) - l.x) - Math.abs(this.x(b, n) - l.x))[0]
    if (i !== g.hands[g.ask]) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === MANY.length - 1) return this.finish(pl)
    me.k++
    this.pop('That one!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), n = MANY[me.k], g = this.all[me.k], on = this.live || this.over, wrong = this.time - me.wrong < FREEZE
      if (on) g.hands.forEach((h, i) => {
        // A smooth curve through the kite, the three bends and the hand.
        const pts = [this.x(i, n), ...g.bends[i].map(b => 40 + b * (this.W - 80)), this.x(h, n)].map((x, k) => this.sp(x, TOP + ((FOOT - TOP) * k) / 4, pl))
        for (const [w, col] of [[7, C.ink], [3.5, C.cream]]) {
          ctx.beginPath()
          ctx.moveTo(pts[0].x, pts[0].y)
          for (let k = 1; k < 5; k++) { const p = pts[k - 1], q = pts[k], m = (p.y + q.y) / 2; ctx.bezierCurveTo(p.x, m, q.x, m, q.x, q.y) }
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
      })
      if (on) for (let i = 0; i < n; i++) {
        const sway = i === g.ask ? Math.sin(this.time * 7) * 0.3 : 0, at = (u, v) => this.sp(this.x(i, n) + u * Math.cos(sway) - v * Math.sin(sway), TOP + 10 + u * Math.sin(sway) + v * Math.cos(sway), pl), r = i === g.ask ? 25 : 18
        ctx.beginPath()
        for (const [u, v] of [[0, r * 1.2], [r * 0.85, 0], [0, -r], [-r * 0.85, 0]]) { const p = at(u, v); ctx.lineTo(p.x, p.y) }
        ctx.closePath()
        ctx.fillStyle = PAINT[i]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        const p = at(0, r * 0.8), q = at(0, -r * 0.6)
        seg(ctx, p.x, p.y, q.x, q.y, C.ink, 2.5)
        const e = at(-r * 0.7, 0), f = at(r * 0.7, 0)
        seg(ctx, e.x, e.y, f.x, f.y, C.ink, 2.5)
        // Two bows at the kite's foot, and a ring of light round the one that is asked for.
        for (const v of [1.3, 1.55]) { const c = at(0, -r * v); for (const side of [-1, 1]) disc(ctx, c.x + side * 4.5, c.y, 4, i % 2 ? C.white : C.yellow, 2, false) }
        if (i === g.ask) { const c = at(0, 0); circle(ctx, c.x, c.y, r * 1.45 + Math.sin(this.time * 7) * 2); ctx.setLineDash([6, 7]); ctx.lineWidth = 3; ctx.strokeStyle = C.yellow; ctx.stroke(); ctx.setLineDash([]) }
      }
      for (let i = 0; i < n; i++) { const p = this.sp(this.x(i, n), FOOT - 14, pl); blob(ctx, p.x, p.y, 21, wrong ? (me.at === i ? '#FF7A6B' : '#A7A3B8') : PLAYER_COLOR[pl], { angle: a, mood: wrong ? 'sad' : 'happy', look: on ? this.sp(this.x(i, n), TOP, pl) : null }) }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Kite ${me.k + 1} of ${MANY.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

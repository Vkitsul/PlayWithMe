// Size It Up: a ring shows for a moment and is gone. Drag your balloon to the size asked for: the same, twice as wide or half as
// wide. Up to ten points the nearer you are. Seven rings, the same for both; most points win.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const ROUNDS = 7
const SHOW = 1.4, BLOW = 4.2, TELL = 1.9, MID = 222
export const ASK = [['The same size', 1, 35, 130], ['Twice as wide', 2, 25, 70], ['Half as wide', 0.5, 70, 145]]

/** Ten for spot on, one less for every three per cent off. */
export const points = (r, want) => Math.max(0, 10 - Math.round((Math.abs(r - want) / want) * 33))

export function rounds(random = Math.random) {
  return Array.from({ length: ROUNDS }, (_, k) => { const [text, f, lo, hi] = ASK[k ? Math.floor(random() * 3) : 0], r = lo + random() * (hi - lo); return { text, r, want: r * f } })
}

export class SizeItUp extends Scene {
  get hint() { return 'Remember the ring, then drag your balloon to the size it says · seven rings, most points win' }

  build() {
    this.all = rounds()
    this.k = 0
    this.t = 0
    this.sum = [0, 0]
    this.p = PLAYERS.map(() => ({ r: 0, id: null }))
  }

  get phase() { return this.t < SHOW ? 'show' : this.t < SHOW + BLOW ? 'blow' : 'tell' }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.phase !== 'blow' || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id && this.phase === 'blow') me.r = Math.max(8, Math.min(165, Math.hypot(l.x - this.W / 2, l.y - MID)))
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    const was = this.phase
    this.t += dt
    if (was === 'blow' && this.phase === 'tell') {
      sfx('pop')
      for (const pl of PLAYERS) {
        const n = points(this.p[pl].r, this.all[this.k].want)
        this.sum[pl] += n
        this.p[pl].id = null
        this.pop(`+${n}`, { players: [pl], size: 40, color: n > 7 ? C.yellow : C.white, at: { x: 330, y: 360 }, hold: 0.6 })
      }
    }
    if (this.t < SHOW + BLOW + TELL) return
    if (this.k + 1 === ROUNDS) { const [a, b] = this.sum; return this.finish(a === b ? null : a > b ? 0 : 1) }
    this.k++
    this.t = 0
    for (const me of this.p) me.r = 0
  }

  draw(ctx) {
    const q = this.all[this.k], ring = (p, r, col) => { circle(ctx, p.x, p.y, r); ctx.lineWidth = 12; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke() }
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 48, pl), s = this.sp(this.W / 2, 20, pl), on = this.live || this.over
      if (on && this.phase !== 'show' && me.r) disc(ctx, m.x, m.y, me.r, PLAYER_COLOR[pl], 5)
      if (on && this.phase === 'show') ring(m, q.r, C.white)
      if (on && this.phase === 'tell') ring(m, q.want, C.yellow)
      if (on && this.phase === 'blow' && !me.r) label(ctx, 'Drag!', m.x, m.y, 30, { angle: a })
      label(ctx, !on ? '' : this.phase === 'show' ? 'Look…' : this.phase === 'blow' ? `${q.text} · ${Math.ceil(SHOW + BLOW - this.t)}` : q.text, t.x, t.y, 23, { angle: a, fill: C.yellow })
      label(ctx, `Ring ${this.k + 1} of ${ROUNDS} · you ${this.sum[pl]} · them ${this.sum[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}

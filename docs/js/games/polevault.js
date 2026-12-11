// Pole Vault: tap fast to sprint down the runway, then tap again when the swinging gauge is at the top to push off
// the pole. Both vault each round and the bar goes up 30 cm; a third miss puts you out. Highest clear wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const RUN = 2.4, KICK = 0.45, DECAY = 0.15, MAXV = 10, START = 4, RAISE = 0.3, MISSES = 3, SWING = 1.4

/** Height reached from run-up speed v (m/s) and push-off timing q (0..1). */
export const height = (v, q) => 2 + v * 0.42 * (0.7 + 0.3 * q)
/** Where the push-off gauge stands at time t since the plant: 0..1, the top at the middle of each swing. */
export const gauge = t => Math.abs(Math.sin((t / SWING) * Math.PI))

export class PoleVault extends Scene {
  get hint() { return 'Tap fast to sprint · when you plant, tap with the gauge at the top · three misses and you are out' }

  build() {
    this.bar = START
    this.p = PLAYERS.map(() => ({ phase: 'run', t0: 0, v: 0, best: 0, misses: 0, out: false }))
    this.round()
  }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  round() {
    for (const me of this.p) if (!me.out) Object.assign(me, { phase: 'run', t0: this.time, v: 0, h: 0 })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.out) return
    if (me.phase === 'run') {
      me.v = Math.min(MAXV, me.v + KICK)
      return sfx('tick')
    }
    if (me.phase === 'plant') this.push(pl, gauge(this.time - me.t0))
  }

  push(pl, q) {
    const me = this.p[pl]
    me.h = height(me.v, q)
    me.clear = me.h >= this.bar
    me.phase = 'air'
    me.t0 = this.time
    sfx('shoot')
    buzz(10)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.out) continue
      if (me.phase === 'run') {
        me.v = Math.max(0, me.v - DECAY * me.v * dt)
        if (this.time - me.t0 >= RUN) Object.assign(me, { phase: 'plant', t0: this.time })
      } else if (me.phase === 'plant' && this.time - me.t0 > SWING) this.push(pl, 0)
      else if (me.phase === 'air' && this.time - me.t0 > 1.1) {
        me.phase = 'done'
        if (me.clear) me.best = this.bar
        else me.misses++
        this.pop(me.clear ? `Clear! ${this.bar.toFixed(1)} m` : `Knocked it · ${me.h.toFixed(2)} m`, { players: [pl], size: 28, color: me.clear ? C.yellow : '#FFB3BB', hold: 0.5 })
        sfx(me.clear ? 'cheer' : 'thud')
      }
    }
    if (this.over || !this.p.every(me => me.out || me.phase === 'done')) return
    for (const me of this.p) if (me.misses >= MISSES) me.out = true
    const [a, b] = this.p
    if (a.out || b.out) {
      if (a.out && b.out) return this.finish(a.best === b.best ? (a.misses === b.misses ? null : a.misses < b.misses ? 0 : 1) : a.best > b.best ? 0 : 1)
      const alive = a.out ? 1 : 0, them = this.p[1 - alive]
      // The one still in wins once they have beaten the other's best.
      if (this.p[alive].best > them.best) return this.finish(alive)
    }
    this.bar = +(this.bar + RAISE).toFixed(1)
    this.after(0.8, () => this.round())
    for (const me of this.p) me.phase = 'wait'
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = 34, base = 120
      // Side view: runway along the half, the bar near the far end, one metre to `k` pixels up.
      const px = this.W - 70, p0 = this.sp(px, base, pl), top = this.sp(px, base + this.bar * k, pl)
      for (const dx of [-16, 16]) {
        const s0 = this.sp(px + dx, base, pl), s1 = this.sp(px + dx, base + (this.bar + 0.5) * k, pl)
        seg(ctx, s0.x, s0.y, s1.x, s1.y, C.ink, 4)
      }
      const b0 = this.sp(px - 18, base + this.bar * k, pl), b1 = this.sp(px + 18, base + this.bar * k, pl)
      seg(ctx, b0.x, b0.y, b1.x, b1.y, '#E0364F', 5)
      const r0 = this.sp(10, base, pl), r1 = this.sp(this.W - 10, base, pl)
      seg(ctx, r0.x, r0.y, r1.x, r1.y, '#C9774A', 8)
      let x = 30, y = base
      const t = this.time - me.t0
      if (me.phase === 'run') x = 30 + (px - 110) * Math.min(1, t / RUN) ** 1.3
      else if (me.phase === 'plant') x = px - 80
      else if (me.phase === 'air') {
        const f = Math.min(1, t / 1.1)
        x = px - 80 + 110 * f
        y = base + Math.sin(f * Math.PI) * me.h * k
      } else x = px + 40
      const b = this.sp(x, y + 14, pl)
      if (!me.out) blob(ctx, b.x, b.y, 14, PLAYER_COLOR[pl], { angle: a })
      if (me.phase === 'plant') {
        const g = this.sp(this.W / 2, 260, pl)
        box(ctx, g.x - 70, g.y - 8, 140, 16, 'rgba(36,33,59,0.4)', { r: 8 })
        box(ctx, g.x + 52, g.y - 8, 18, 16, '#9BD37E', { r: 6 })
        disc(ctx, g.x - 70 + 140 * gauge(t), g.y, 10, C.yellow, 2.5)
      }
      if (me.phase === 'run') {
        const g = this.sp(this.W / 2, 260, pl)
        label(ctx, `${me.v.toFixed(1)} m/s`, g.x, g.y, 26, { angle: a })
      }
      const tx = this.sp(this.W / 2, 40, pl), them = this.p[1 - pl]
      label(ctx, me.out ? `Out · best ${me.best.toFixed(1)} m` : `Bar ${this.bar.toFixed(1)} m · best ${me.best.toFixed(1)} · misses ${me.misses}/${MISSES} · them ${them.best.toFixed(1)}`, tx.x, tx.y, 14, { angle: a })
    }
  }
}

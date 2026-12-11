// Surf Ride: the wave's sweet spot drifts left and right. Hold the left or right side of your half to carve that
// way and stay in the glowing pocket: points pile up while you ride it, faster the closer you are. Drift too far and
// you wipe out for a moment. Both ride the same wave; most points in 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const TIME = 40, POCKET = 45, WIPE = 1.5, CARVE = 900, GRIP = 2.2, MAXV = 320

/** Where the pocket is at time t, across a half `W` wide: a few slow waves added up. */
export const pocket = (t, W, ph) => W / 2 + (W / 2 - 50) * (0.55 * Math.sin(t * 0.7 + ph[0]) + 0.3 * Math.sin(t * 1.6 + ph[1]) + 0.15 * Math.sin(t * 2.9 + ph[2]))

export class SurfRide extends Scene {
  get hint() { return 'Hold left or right to carve · stay in the glowing pocket to score · drift too far and you wipe out · 40 seconds' }

  build() {
    this.ph = [0, 1, 2].map(() => Math.random() * 6)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, v: 0, held: new Map(), points: 0, wiped: -9 }))
    this.clock = null
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    this.clock ??= this.time
    const now = this.now, at = pocket(now, this.W, this.ph)
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (now - me.wiped < WIPE) continue
      const push = [...me.held.values()].reduce((s, v) => s + v, 0)
      me.v = Math.max(-MAXV, Math.min(MAXV, me.v + Math.sign(push) * CARVE * dt - me.v * GRIP * dt))
      me.x = Math.max(16, Math.min(this.W - 16, me.x + me.v * dt))
      const off = Math.abs(me.x - at)
      if (off < POCKET) me.points += (1 - off / POCKET) * 10 * dt
      else if (off > POCKET * 2.6) {
        me.wiped = now
        me.v = 0
        me.x = at
        sfx('splash')
        buzz(25)
        this.pop('Wipeout!', { players: [pl], size: 30, color: '#BFE6FF', hold: 0.3 })
      }
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(m => Math.round(m.points))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const now = this.now, at = pocket(now, this.W, this.ph)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // The wave face: a band across the half, with the pocket glowing on it.
      const w0 = this.sp(this.W / 2, 200, pl)
      box(ctx, w0.x - this.W / 2, w0.y - 60, this.W, 120, 'rgba(47,127,184,0.55)', { r: 0 })
      const pk = this.sp(at, 200, pl)
      box(ctx, pk.x - POCKET, pk.y - 60, POCKET * 2, 120, 'rgba(255,242,170,0.45)', { r: 20 })
      for (let i = 0; i < 8; i++) {
        const f = this.sp(((i * 53 + now * 120) % (this.W + 40)) - 20, 255, pl)
        box(ctx, f.x - 14, f.y - 4, 28, 8, 'rgba(255,255,255,0.75)', { r: 4 })
      }
      const wiped = now - me.wiped < WIPE, s = this.sp(me.x, 200, pl)
      if (!wiped) {
        box(ctx, s.x - 22, s.y - 6, 44, 12, '#FFC93D', { stroke: C.ink, line: 2.5, r: 6 })
        blob(ctx, s.x, s.y - 4, 13, PLAYER_COLOR[pl], { angle: a })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, `${Math.round(me.points)} points · them ${Math.round(this.p[1 - pl].points)} · ${Math.max(0, Math.ceil(TIME - now))} s`, t.x, t.y, 16, { angle: a })
      for (const [side, txt] of [[-1, '◀'], [1, '▶']]) {
        const q = this.sp(this.W / 2 + side * (this.W / 4), 90, pl)
        label(ctx, txt, q.x, q.y, 30, { angle: a, alpha: 0.6 })
      }
    }
  }
}

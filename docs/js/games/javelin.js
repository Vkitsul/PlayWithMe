// Javelin: tap fast to run up, then press and hold to raise the javelin and let go to throw. Speed and an angle near
// 45 degrees fly furthest, but cross the foul line before you let go and the throw counts for nothing. Three throws
// each; the best one wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const THROWS = 3, KICK = 0.6, MAXV = 11, DRAG = 0.3, RAISE = 110, LINE = 26, SCALE = 7

/** Metres for a release at speed v (m/s) and angle deg. */
export const metres = (v, deg) => Math.max(0, ((v * v * Math.sin((2 * deg * Math.PI) / 180)) / 9.8) * SCALE)

export class Javelin extends Scene {
  get hint() { return 'Tap fast to run · hold to raise the javelin, let go to throw · about 45° flies furthest · do not cross the line' }

  build() { this.p = PLAYERS.map(() => this.fresh([])) }

  fresh(throws) { return { throws, x: 0, v: 0, id: null, deg: 0, held: 0, flight: null } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.flight || me.throws.length >= THROWS || me.id !== null) return
    // A tap while running is a stride; the press that lasts becomes the throw (see tick).
    me.id = id
    me.held = this.time
    me.v = Math.min(MAXV, me.v + KICK)
    sfx('tap')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (me.deg > 0) this.release(pl)
  }

  release(pl) {
    const me = this.p[pl], foul = me.x > LINE, m = foul ? 0 : metres(me.v, me.deg)
    me.flight = { m, foul, t0: this.time }
    sfx(foul ? 'thud' : 'shoot')
    buzz(10)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.flight) {
        if (this.time - me.flight.t0 < 1.6) continue
        me.throws.push(me.flight.m)
        this.pop(me.flight.foul ? 'Foul!' : `${me.flight.m.toFixed(1)} m`, { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
        this.p[pl] = this.fresh(me.throws)
        continue
      }
      if (me.throws.length >= THROWS) continue
      me.v *= Math.exp(-DRAG * dt)
      me.x += me.v * dt
      // Held past a quick tap: the javelin goes up while the athlete keeps running.
      if (me.id !== null && this.time - me.held > 0.18) me.deg = Math.min(90, me.deg + RAISE * dt)
      if (me.x > LINE + 4 && !me.flight) this.release(pl)
    }
    if (!this.over && this.p.every(me => me.throws.length >= THROWS && !me.flight)) {
      const [a, b] = this.p.map(me => Math.max(...me.throws))
      this.finish(Math.abs(a - b) < 0.05 ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), top = this.H - 20, run = 70, lineY = 210
      const y = m => lineY + (m / 100) * (top - lineY)
      // Runway, foul line and distance marks.
      const r0 = this.sp(this.W / 2 - 26, run, pl), r1 = this.sp(this.W / 2 + 26, lineY, pl)
      box(ctx, Math.min(r0.x, r1.x), Math.min(r0.y, r1.y), 52, Math.abs(r1.y - r0.y), '#E9C79A', { r: 8 })
      const l0 = this.sp(this.W / 2 - 40, lineY, pl), l1 = this.sp(this.W / 2 + 40, lineY, pl)
      seg(ctx, l0.x, l0.y, l1.x, l1.y, C.white, 5)
      for (const m of [20, 40, 60, 80]) {
        const q0 = this.sp(40, y(m), pl), q1 = this.sp(this.W - 40, y(m), pl), t = this.sp(26, y(m), pl)
        seg(ctx, q0.x, q0.y, q1.x, q1.y, 'rgba(255,255,255,0.5)', 2)
        label(ctx, `${m}`, t.x, t.y, 12, { angle: a, alpha: 0.8 })
      }
      const best = me.throws.length ? Math.max(...me.throws) : 0
      if (best) {
        const q = this.sp(this.W - 30, y(best), pl)
        label(ctx, '★', q.x, q.y, 18, { angle: a, fill: '#FFC93D' })
      }
      const ay = run + (Math.min(me.x, LINE + 4) / (LINE + 4)) * (lineY - run), at = this.sp(this.W / 2, ay, pl)
      blob(ctx, at.x, at.y, 16, PLAYER_COLOR[pl], { angle: a })
      if (me.flight) {
        const k = Math.min(1, (this.time - me.flight.t0) / 1.3), q = this.sp(this.W / 2 + 14, lineY + (y(me.flight.m) - lineY) * k, pl)
        const h = Math.sin(k * Math.PI) * 20
        seg(ctx, q.x - 3, q.y - 16 - h, q.x + 3, q.y + 16 - h, '#8A5A2B', 4)
      } else if (me.throws.length < THROWS) {
        // An angle gauge beside the athlete: the needle rises from flat while the press is held.
        const d = (me.deg * Math.PI) / 180, c = this.sp(this.W / 2 + 60, ay, pl), e = this.sp(this.W / 2 + 60 + Math.cos(d) * 30, ay + Math.sin(d) * 30, pl)
        const g = this.sp(this.W / 2 + 60 + Math.cos(Math.PI / 4) * 34, ay + Math.sin(Math.PI / 4) * 34, pl)
        label(ctx, '·', g.x, g.y, 20, { angle: a, fill: '#FFC93D' })
        seg(ctx, c.x, c.y, e.x, e.y, '#8A5A2B', 5)
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.throws.length >= THROWS ? `Best ${best.toFixed(1)} m` : `Throw ${me.throws.length + 1} of ${THROWS} · ${me.deg ? Math.round(me.deg) + '°' : 'tap to run'} · best ${best.toFixed(1)} m`, t.x, t.y, 15, { angle: a })
    }
  }
}

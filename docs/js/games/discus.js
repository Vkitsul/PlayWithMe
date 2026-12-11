// Discus: draw circles round your thrower to spin up, then lift your finger to let go. The discus flies off the
// way your finger was going, so let go facing the field: outside the sector it is a foul. Faster spins fly
// further. Three throws each; the best one wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const THROWS = 3, MAXW = 16, SECTOR = 0.6, PER = 4.5, TURNS = 1.5

/** Metres for a release at spin w (rad/s) heading `off` radians away from straight down the field: half as far at the sector's edge. */
export const metres = (w, off) => (Math.abs(off) > SECTOR ? 0 : Math.min(MAXW, Math.abs(w)) * PER * (1 - 0.5 * (off / SECTOR) ** 2))

/** The smallest signed difference between two angles. */
const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

export class Discus extends Scene {
  get hint() { return 'Draw circles round your thrower to spin, lift to throw · let go heading for the field · three throws, best wins' }

  build() { this.p = PLAYERS.map(() => ({ throws: [], id: null, w: 0, phi: 0, t: 0, spun: 0, flight: null })) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  get centre() { return { x: this.W / 2, y: 120 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.flight || me.throws.length >= THROWS) return
    const l = this.lp(x, y, pl), c = this.centre
    Object.assign(me, { id, w: 0, spun: 0, phi: Math.atan2(l.y - c.y, l.x - c.x), t: this.time })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const l = this.lp(x, y, pl), c = this.centre, phi = Math.atan2(l.y - c.y, l.x - c.x), dt = Math.max(0.008, this.time - me.t)
    const d = diff(phi, me.phi)
    me.w += (d / dt - me.w) * 0.35
    me.spun += d
    Object.assign(me, { phi, t: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (Math.abs(me.spun) < TURNS * Math.PI * 2) return
    // The discus leaves along the circle's tangent; straight down the field is local +y, angle pi/2.
    const heading = me.phi + Math.sign(me.w) * (Math.PI / 2), off = diff(heading, Math.PI / 2)
    const m = metres(me.w, off)
    me.flight = { m, heading, foul: !m, t0: this.time }
    sfx(m ? 'shoot' : 'thud')
    buzz(12)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!me.flight || this.time - me.flight.t0 < 1.4) continue
      me.throws.push(me.flight.m)
      this.pop(me.flight.foul ? 'Foul!' : `${me.flight.m.toFixed(1)} m`, { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
      Object.assign(me, { flight: null, w: 0, spun: 0 })
    }
    if (!this.over && this.p.every(me => me.throws.length >= THROWS && !me.flight)) {
      const [a, b] = this.p.map(me => Math.max(...me.throws))
      this.finish(Math.abs(a - b) < 0.05 ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const c = this.centre
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), far = this.H - 20, y = m => c.y + 40 + (m / 75) * (far - c.y - 40)
      // The sector lines and distance marks.
      for (const s of [-SECTOR, SECTOR]) {
        const e = this.sp(c.x + Math.sin(s) * (far - c.y), far, pl), o = this.sp(c.x, c.y, pl)
        seg(ctx, o.x, o.y, e.x, e.y, C.white, 3)
      }
      for (const m of [20, 40, 60]) {
        const q = this.sp(c.x + 70, y(m), pl)
        label(ctx, `${m}`, q.x, q.y, 12, { angle: a, alpha: 0.8 })
      }
      const ring = this.sp(c.x, c.y, pl)
      disc(ctx, ring.x, ring.y, 46, 'rgba(255,255,255,0.35)', 3, false)
      const spin = me.id !== null ? me.phi : 0, hand = this.sp(c.x + Math.cos(spin) * 30, c.y + Math.sin(spin) * 30, pl)
      blob(ctx, ring.x, ring.y, 16, PLAYER_COLOR[pl], { angle: a })
      if (me.flight) {
        const k = Math.min(1, (this.time - me.flight.t0) / 1.2), dist = (y(Math.max(me.flight.m, 8)) - c.y) * k
        const q = this.sp(c.x + Math.cos(me.flight.heading) * dist, c.y + Math.sin(me.flight.heading) * dist, pl)
        disc(ctx, q.x, q.y, 8, '#FFC93D', 2.5)
      } else if (me.throws.length < THROWS) disc(ctx, hand.x, hand.y, 8, '#FFC93D', 2.5)
      const best = me.throws.length ? Math.max(...me.throws) : 0, t = this.sp(this.W / 2, 30, pl)
      const turns = Math.abs(me.spun) / (Math.PI * 2)
      label(ctx, me.throws.length >= THROWS ? `Best ${best.toFixed(1)} m` : me.id !== null ? `${turns.toFixed(1)} turns · ${Math.round(Math.abs(me.w) * PER)} m pace` : `Throw ${me.throws.length + 1} of ${THROWS} · best ${best.toFixed(1)} m`, t.x, t.y, 15, { angle: a })
    }
  }
}

// Discus: draw circles round your thrower to spin up, then lift your finger to let go. The discus flies off the
// way your finger was going, so let go facing the field: outside the sector it is a foul. Faster spins fly
// further. Three throws each; the best one wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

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
    const c = this.centre, far = this.H - 20, y = m => c.y + 40 + (m / 75) * (far - c.y - 40)
    this.stands(ctx)
    for (const pl of PLAYERS) this.facing(ctx, c.x, -0, pl, () => {
      const me = this.p[pl], best = me.throws.length ? Math.max(...me.throws) : 0, spin = me.id !== null ? me.phi : 0
      const wedge = (r, fill) => {
        ctx.beginPath()
        ctx.moveTo(0, -c.y)
        ctx.arc(0, -c.y, r, -Math.PI / 2 - SECTOR, -Math.PI / 2 + SECTOR)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
      }
      // The landing sector in bands, the cage, and the ring to spin in.
      for (const [m, fill] of [[75, '#A9E07C'], [60, '#8ED36B'], [40, '#A9E07C'], [20, '#8ED36B']]) wedge(y(m) - c.y, fill)
      for (const s of [-SECTOR, SECTOR]) seg(ctx, 0, -c.y, Math.sin(s) * (far - c.y), -c.y - Math.cos(s) * (far - c.y), C.white, 4)
      for (const m of [20, 40, 60]) label(ctx, `${m} m`, Math.sin(SECTOR) * (y(m) - c.y) + 24, -c.y - Math.cos(SECTOR) * (y(m) - c.y), 13)
      for (const [w, col] of [[11, C.ink], [5, '#FF8F3A']]) {
        ctx.beginPath()
        ctx.arc(0, -c.y, 64, -0.35, Math.PI + 0.35)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      disc(ctx, 0, -c.y, 47, '#DCD7E4', 4, false)
      if (best) {
        const q = -y(best)
        seg(ctx, 0, q, 0, q - 18, C.ink, 3)
        box(ctx, 0, q - 19, 15, 11, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 2 })
      }
      // Arms out, the whole body turning with the disc.
      const hx = Math.cos(spin) * 37, hy = -c.y - Math.sin(spin) * 37
      if (me.id !== null && Math.abs(me.w) > 2) {
        ctx.beginPath()
        ctx.arc(0, -c.y, 37, -spin, -spin + Math.sign(me.w) * Math.min(2.4, Math.abs(me.w) * 0.16), me.w < 0)
        ctx.lineWidth = 9
        ctx.strokeStyle = 'rgba(255,201,61,0.55)'
        ctx.stroke()
      }
      if (!me.flight) for (const [w, col] of [[11, C.ink], [6, PLAYER_COLOR[pl]]]) seg(ctx, 0, -c.y, hx * 0.85, -c.y + (hy + c.y) * 0.85, col, w)
      runner(ctx, 0, -c.y, 20, PLAYER_COLOR[pl], { angle: me.id !== null ? -spin : 0, stride: me.id !== null ? spin * 2 : 0 })
      const plate = (x, q, r) => {
        disc(ctx, x, q, r, '#C9D2DE', 3)
        disc(ctx, x, q, r * 0.45, '#FFC93D', 0, false)
      }
      if (me.flight) {
        const k = Math.min(1, (this.time - me.flight.t0) / 1.2), down = Math.max(0, (k - 0.8) / 0.2), dist = (y(Math.max(me.flight.m, 8)) - c.y) * (down ? 0.9 + 0.1 * (1 - (1 - down) ** 2) : (k / 0.8) * 0.9), h = down ? Math.sin(Math.min(1, down * 1.6) * Math.PI) * 0.12 : Math.sin((k / 0.8) * Math.PI)
        const x = Math.cos(me.flight.heading) * dist, q = -c.y - Math.sin(me.flight.heading) * dist
        circle(ctx, x + h * 10, q + h * 20, 8)
        ctx.fillStyle = 'rgba(36,33,59,0.28)'
        ctx.fill()
        // The last stretch it skims along the grass, tearing up a few blades.
        if (down > 0 && down < 0.8 && Math.random() < 0.5) { const g = this.sp(c.x + x, -q, pl); this.puff(g.x, g.y, '#5DB35F', 7, 1) }
        ctx.save()
        ctx.translate(x, q)
        ctx.rotate(this.time * 9 * (1 - down))
        ctx.scale(1, 1 - Math.abs(Math.sin(this.time * 16)) * 0.22 * (1 - down))
        plate(0, 0, 10 + h * 5)
        ctx.restore()
      } else if (me.throws.length < THROWS) plate(hx, hy, 10)
      const turns = Math.abs(me.spun) / (Math.PI * 2)
      label(ctx, me.throws.length >= THROWS ? `Best ${best.toFixed(1)} m` : me.id !== null ? `${turns.toFixed(1)} turns · ${Math.round(Math.abs(me.w) * PER)} m pace` : `Throw ${me.throws.length + 1} of ${THROWS} · best ${best.toFixed(1)} m`, 0, -28, 15)
    })
  }
}

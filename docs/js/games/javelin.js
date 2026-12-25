// Javelin: tap fast to run up, then press and hold to raise the javelin and let go to throw. Speed and an angle near
// 45 degrees fly furthest, but cross the foul line before you let go and the throw counts for nothing. Three throws
// each; the best one wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, runner, seg } from '../draw.js'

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

  /** A spear centred on (x, y), pointing along `a` (0 is straight ahead). */
  spear(ctx, x, y, a, size = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(size, size)
    for (const [w, col] of [[8, C.ink], [4, '#F2D27A']]) seg(ctx, 0, 30, 0, -26, col, w)
    seg(ctx, 0, 6, 0, -6, '#FF5A6B', 5)
    ctx.beginPath()
    ctx.moveTo(-6, -26)
    ctx.lineTo(0, -42)
    ctx.lineTo(6, -26)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    const top = this.H - 20, run = 76, lineY = 210, y = m => -(lineY + (m / 100) * (top - lineY)), cx = this.W / 2
    this.stands(ctx)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], best = me.throws.length ? Math.max(...me.throws) : 0, theirs = Math.max(0, ...this.p[1 - pl].throws)
      // The sector opens from the line, a band for every twenty metres.
      for (let m = 80; m >= 0; m -= 20) {
        const wide = q => 44 + (q / 100) * (cx - 70)
        ctx.beginPath()
        ctx.moveTo(cx - wide(m), y(m))
        ctx.lineTo(cx - wide(m + 20), y(m + 20))
        ctx.lineTo(cx + wide(m + 20), y(m + 20))
        ctx.lineTo(cx + wide(m), y(m))
        ctx.closePath()
        ctx.fillStyle = (m / 20) % 2 ? '#8ED36B' : '#A9E07C'
        ctx.fill()
        if (m) label(ctx, `${m}`, cx - wide(m) - 16, y(m), 13)
      }
      box(ctx, cx - 30, -lineY, 60, lineY - 48, '#D9744F', { stroke: C.ink, line: 4, r: 8 })
      for (const x of [-10, 10]) seg(ctx, cx + x, -56, cx + x, -lineY + 8, 'rgba(255,255,255,0.5)', 2.5)
      seg(ctx, cx - 44, -lineY, cx + 44, -lineY, C.ink, 10)
      seg(ctx, cx - 44, -lineY, cx + 44, -lineY, C.white, 5)
      for (const [m, col] of [[theirs, PLAYER_COLOR[1 - pl]], [best, PLAYER_COLOR[pl]]]) if (m) {
        const x = cx + (col === PLAYER_COLOR[pl] ? 34 : -34)
        seg(ctx, x, y(m), x, y(m) - 18, C.ink, 3)
        box(ctx, x, y(m) - 19, 15, 11, col, { stroke: C.ink, line: 2, r: 2 })
      }
      const ay = -(run + (Math.min(me.x, LINE + 4) / (LINE + 4)) * (lineY - run)), d = (me.deg * Math.PI) / 180
      runner(ctx, cx, ay, 20, PLAYER_COLOR[pl], { stride: me.x * 1.6 })
      if (me.flight) {
        const k = Math.min(1, (this.time - me.flight.t0) / 1.3), h = Math.sin(k * Math.PI), sy = -lineY + (y(me.flight.m) + lineY) * k
        circle(ctx, cx + 20 + h * 10, sy + h * 22, 5)
        ctx.fillStyle = 'rgba(36,33,59,0.3)'
        ctx.fill()
        // It comes down point first and stays in the turf, shaking.
        const stuck = this.time - me.flight.t0 - 1.3
        if (stuck > 0) {
          ctx.beginPath()
          ctx.ellipse(cx + 14, sy - 20, 9, 4, 0, 0, Math.PI * 2)
          ctx.fillStyle = '#8A5A33'
          ctx.fill()
          if (stuck < 0.12) { const q = this.sp(cx + 14, -sy + 20, pl); this.puff(q.x, q.y, '#8A5A33', 9, 1) }
          ctx.save()
          ctx.translate(cx + 14, sy - 20)
          ctx.rotate(Math.sin(stuck * 60) * 0.16 * Math.exp(-stuck * 7))
          ctx.translate(-cx - 14, -sy + 20)
          this.spear(ctx, cx + 14, sy, 0, 0.8)
          ctx.restore()
        } else this.spear(ctx, cx + 14, sy, 0, 0.8 + h * 0.4)
      } else if (me.throws.length < THROWS) {
        this.spear(ctx, cx + 24, ay, 0, 0.8)
        // The angle dial, with the best part of it in green, fills while the press is held.
        const gx = this.W - 74, gy = -80
        ctx.beginPath()
        ctx.moveTo(gx, gy)
        ctx.arc(gx, gy, 54, -Math.PI / 2, 0)
        ctx.closePath()
        ctx.fillStyle = C.cream
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(gx, gy)
        ctx.arc(gx, gy, 50, -Math.PI * 0.3, -Math.PI * 0.2)
        ctx.closePath()
        ctx.fillStyle = '#9BE37E'
        ctx.fill()
        seg(ctx, gx, gy, gx + Math.cos(d) * 48, gy - Math.sin(d) * 48, '#E0364F', 6)
        circle(ctx, gx, gy, 7)
        ctx.fillStyle = C.ink
        ctx.fill()
      }
      label(ctx, me.throws.length >= THROWS ? `Best ${best.toFixed(1)} m` : `Throw ${me.throws.length + 1} of ${THROWS} · ${me.deg ? Math.round(me.deg) + '°' : 'tap to run'} · best ${best.toFixed(1)} m`, cx, -28, 15)
    })
  }
}

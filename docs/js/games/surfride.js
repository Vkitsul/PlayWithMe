// Surf Ride: the wave's sweet spot drifts left and right. Hold the left or right side of your half to carve that
// way and stay in the glowing pocket: points pile up while you ride it, faster the closer you are. Drift too far and
// you wipe out for a moment. Both ride the same wave; most points in 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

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
      const wiped = now - me.wiped < WIPE, W = this.W
      this.facing(ctx, W / 2, 178, pl, () => {
        const x0 = -W / 2, peak = at - W / 2, top = x => -44 - 62 * Math.exp(-(((x - peak) / 105) ** 2)) - Math.sin(x * 0.05 + now * 3) * 2.5
        const wall = lift => { ctx.beginPath(); ctx.moveTo(x0 - 4, 62); for (let x = x0 - 4; x <= -x0 + 8; x += 8) ctx.lineTo(x, 62 + (top(x) - 62) * lift); ctx.lineTo(-x0 + 8, 62); ctx.closePath() }
        // The wall of water: ink edge, deep blue, then greener and thinner toward the lip.
        ctx.beginPath()
        for (let x = x0 - 4; x <= -x0 + 8; x += 8) ctx.lineTo(x, top(x))
        ctx.lineJoin = 'round'
        ctx.lineWidth = 5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        wall(1)
        ctx.fillStyle = '#7BE3DF'
        ctx.fill()
        ctx.save()
        ctx.clip()
        for (const [lift, col] of [[0.8, '#45C4DB'], [0.56, '#2A9FCF'], [0.3, '#2181B8']]) { wall(lift); ctx.fillStyle = col; ctx.fill() }
        // Water drawn up the face, bending into the curl.
        for (let k = -9; k < 10; k++) {
          const x = peak + k * 26 + ((now * 34) % 26)
          ctx.beginPath()
          ctx.moveTo(x + 26, 62)
          ctx.quadraticCurveTo(x + 4, 10, x - 16, top(x - 16))
          ctx.lineCap = 'round'
          ctx.lineWidth = 3
          ctx.strokeStyle = 'rgba(255,255,255,0.28)'
          ctx.stroke()
        }
        // The pocket, where the wave pushes hardest.
        const on = Math.abs(me.x - at) < POCKET && !wiped
        ctx.beginPath()
        ctx.ellipse(peak, -6, POCKET, 66, 0, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,244,160,${(on ? 0.5 : 0.3) + Math.sin(now * 6) * 0.06})`
        ctx.fill()
        ctx.restore()
        // White water along the lip, thick where it has broken already.
        for (let x = x0; x <= -x0 + 6; x += 13) {
          const broken = Math.max(0, Math.min(1, (peak - POCKET - x) / 70))
          disc(ctx, x, top(x) + broken * 10, 6 + broken * 7 + Math.sin(x * 1.7 + now * 7) * 2, '#FFFFFF', 0, false)
          if (broken > 0.1) for (let k = 1; k < 4; k++) disc(ctx, x + Math.sin(k * 9 + x) * 6, top(x) + 8 + k * 25 * broken + Math.sin(now * 6 + x + k) * 4, (5 + (k % 2) * 5) * broken + 2, k % 2 ? '#FFFFFF' : '#D8F3FA', 0, false)
        }
        // The rider: high in the pocket, low out of it, leaning into the turn, with spray off the tail.
        const x = me.x - W / 2, y = wiped ? 34 + Math.sin(now * 9) * 4 : -14 + Math.min(1, Math.abs(me.x - at) / 110) * 42
        if (!wiped) for (let k = 0; k < 7; k++) { const u = (now * 2.4 + k / 7) % 1; disc(ctx, x - Math.sign(me.v || 1) * (20 + u * 30), y + 10 - Math.sin(u * 3) * 16 * Math.min(1, Math.abs(me.v) / 160), 4.5 * (1 - u) + 1, 'rgba(255,255,255,0.9)', 0, false) }
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(wiped ? now * 7 : me.v / 700)
        ctx.beginPath()
        ctx.ellipse(wiped ? 26 : 0, 13, 30, 7, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#FFC93D'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (!wiped) box(ctx, -20, 11.5, 40, 3, '#FF6B8A', { r: 1.5 })
        ctx.restore()
        blob(ctx, x, y - (wiped ? 0 : 3), 15, PLAYER_COLOR[pl], { angle: wiped ? now * 5 : me.v / 900, mood: wiped ? 'sad' : on ? 'happy' : 'wow' })
        if (wiped) for (let k = 0; k < 6; k++) disc(ctx, x + Math.cos(k * 1.05 + now * 3) * 24, y + 14 + Math.sin(k * 1.05 + now * 3) * 7, 7, '#FFFFFF', 0, false)
      })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, `${Math.round(me.points)} points · them ${Math.round(this.p[1 - pl].points)} · ${Math.max(0, Math.ceil(TIME - now))} s`, t.x, t.y, 16, { angle: a })
      for (const [side, txt] of [[-1, '◀'], [1, '▶']]) {
        const q = this.sp(this.W / 2 + side * (this.W / 4), 84, pl)
        const held = [...me.held.values()].includes(side)
        disc(ctx, q.x, q.y + 4, 24, 'rgba(36,33,59,0.35)', 0, false)
        disc(ctx, q.x, q.y + (held ? 3 : 0), 24, held ? C.yellow : C.white, 3.5, false)
        label(ctx, txt, q.x, q.y + (held ? 3 : 0), 22, { angle: a, fill: C.ink, outline: null })
      }
    }
  }
}

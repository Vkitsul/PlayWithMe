// Beam Me Up: your saucer follows your finger. Hold still over a rabbit, a sheep or a cow and the beam lifts it; it wriggles on, so stay
// above it, or down it falls. The same animals for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const DURATION = 45
const SKY = 322, GRASS = 96, KINDS = [{ v: 34, points: 1 }, { v: 62, points: 2 }, { v: 118, points: 4 }]

/** The animals, one after another: where each starts, and when it turns round. */
export function herd(random = Math.random) {
  return Array.from({ length: 60 }, (_, i) => {
    const turns = []
    for (let t = 0.5 + random(); t < 90; t += 0.7 + random() * 1.8) turns.push(t)
    return { kind: i < 2 ? 0 : [0, 0, 0, 1, 1, 1, 2][Math.floor(random() * 7)], x: 40 + random() * 298, dir: random() < 0.5 ? 1 : -1, turns }
  })
}

export class CowLift extends Scene {
  get hint() { return 'Slide to fly · stay above an animal to lift it · sheep 1, cow 2, rabbit 4' }

  build() {
    this.timeLeft = DURATION
    this.all = herd()
    this.p = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, id: null, n: 0, next: 3, on: [0, 1, 2].map(k => this.join(k)) }))
  }

  join(k) { const { kind, x, dir } = this.all[k % this.all.length]; return { k, kind, x, dir, y: GRASS, v: 0, t: 0, turn: 0, a: 0, w: 0, flat: 0 } }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // Dusk over the fields: sky, hills, a fence and the grass the animals walk on.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const g = ctx.createLinearGradient(0, -this.H, 0, -GRASS)
      g.addColorStop(0, '#2B2E6B')
      g.addColorStop(0.6, '#6B5BA8')
      g.addColorStop(1, '#F2A48C')
      ctx.fillStyle = g
      ctx.fillRect(-60, -this.H, this.W + 120, this.H - GRASS + 6)
      for (let k = 0; k < 26; k++) disc(ctx, (k * 83) % this.W, -this.H + 8 + ((k * 47) % 150), 1 + (k % 3) * 0.6, 'rgba(255,255,255,0.8)', 0, false)
      for (const [base, high, len, c] of [[GRASS + 26, 16, 50, '#5C6FA0'], [GRASS + 8, 12, 80, '#4F9A6B']]) {
        ctx.beginPath()
        ctx.moveTo(-60, -GRASS + 14)
        for (let x = -60; x <= this.W + 60; x += 8) ctx.lineTo(x, -base - Math.sin(x / len + base) * high)
        ctx.lineTo(this.W + 60, -GRASS + 14)
        ctx.fillStyle = c
        ctx.fill()
      }
      for (let x = -52; x < this.W + 60; x += 30) box(ctx, x, -GRASS - 14, 7, 26, C.cream, { stroke: C.ink, line: 2.5, r: 3 })
      for (const y of [-10, 0]) box(ctx, -60, -GRASS + y, this.W + 120, 5, C.cream, { stroke: C.ink, line: 2, r: 1 })
      box(ctx, -60, -GRASS + 8, this.W + 120, 40, '#7CCB6E', {})
    })
  }

  touchDown(id, x, y, pl) { const me = this.p[pl]; if (me.id === null) Object.assign(me, { id, want: this.lp(x, y, pl).x }) }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].want = this.lp(x, y, pl).x }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // The saucer is quick, but it needs a moment.
      me.x += Math.max(-300 * dt, Math.min(300 * dt, (Math.max(30, Math.min(this.W - 30, me.want)) - me.x) * Math.min(1, dt * 12)))
      me.on = me.on.map(o => {
        const { v, points } = KINDS[o.kind], all = this.all[o.k % this.all.length]
        o.t += dt
        while (all.turns[o.turn] < o.t) { o.turn++; o.dir *= -1 }
        if (o.x < 24) o.dir = 1
        if (o.x > this.W - 24) o.dir = -1
        o.x += o.dir * v * dt
        // The beam is as wide as a cow, and only there while the saucer is being flown.
        if (me.id !== null && Math.abs(o.x - me.x) < 25) { o.v = 0; o.y += 105 * dt; o.w += (Math.sin(o.t * 9) * 5 - o.a * 6 + (o.x - me.x) * 0.12) * dt }
        else if (o.y > GRASS) {
          // Out of the beam it tumbles, bounces on the grass and gets up again.
          o.v += 620 * dt
          o.y -= o.v * dt
          if (o.y <= GRASS) {
            o.y = GRASS
            o.flat = Math.min(0.4, o.v / 700)
            o.v = o.v > 110 ? -o.v * 0.4 : 0
            if (o.v) (o.y += 1), sfx('tap')
            o.w *= 0.4
            const s = this.sp(o.x, GRASS - 14, pl)
            this.puff(s.x, s.y, '#A9DB83', 9, 5)
          }
        } else (o.w -= o.a * 60 * dt), (o.w *= 1 - 8 * dt)
        o.w *= 1 - 0.8 * dt
        o.a += o.w * dt
        o.flat *= Math.exp(-7 * dt)
        if (o.y < SKY - 18) return o
        me.n += points
        sfx('pop')
        buzz(12)
        this.pop(`+${points}`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.2 })
        return this.join(me.next++)
      })
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** A sheep, a cow or a rabbit at the origin, looking at the player. */
  animal(ctx, kind, up) {
    const mood = up ? 'wow' : 'happy', foot = (x, y, col) => box(ctx, x - 3.5, y, 7, 10, col, { stroke: C.ink, line: 2.5, r: 3 })
    if (kind === 2) {
      for (const e of [-1, 1]) box(ctx, e * 6 - 4, -32, 8, 24, '#E6DCCB', { stroke: C.ink, line: 3, r: 4 }), box(ctx, e * 6 - 1.5, -28, 3, 14, '#FFB3C7', { r: 1.5 })
      disc(ctx, 11, 9, 5, C.white, 2.5, false)
      return blob(ctx, 0, 0, 13, '#E6DCCB', { mood })
    }
    for (const x of [-10, 10]) foot(x, 10, kind ? C.white : '#4B4468')
    if (!kind) {
      for (let k = 0; k < 8; k++) disc(ctx, Math.cos(k * 0.785) * 14, Math.sin(k * 0.785) * 11, 8, C.white, 3, false)
      disc(ctx, 0, 0, 14, C.white, 0, false)
      for (const e of [-1, 1]) box(ctx, e * 12 - 5, -4, 10, 6, '#E9C9B0', { stroke: C.ink, line: 2.5, r: 3 })
      return blob(ctx, 0, 1, 10, '#F6DCC6', { mood })
    }
    box(ctx, -19, -10, 38, 25, C.white, { stroke: C.ink, line: 3.5, r: 11 })
    disc(ctx, -12, 6, 5, C.ink, 0, false)
    for (const e of [-1, 1]) seg(ctx, e * 10, -16, e * 15, -24, C.ink, 7), seg(ctx, e * 10, -16, e * 15, -24, C.cream, 3), box(ctx, e * 18 - 6, -14, 12, 7, '#4B4468', { stroke: C.ink, line: 2.5, r: 3 })
    blob(ctx, 0, -6, 14, C.white, { mood })
    box(ctx, -8, 0, 16, 9, '#FFB3C7', { stroke: C.ink, line: 2.5, r: 4.5 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 24, pl)
      if (me.id !== null && this.live) {
        const [p, q, r, s] = [[-14, SKY], [14, SKY], [27, GRASS - 16], [-27, GRASS - 16]].map(([x, y]) => this.sp(me.x + x, y, pl))
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        for (const k of [q, r, s]) ctx.lineTo(k.x, k.y)
        ctx.closePath()
        const g = ctx.createLinearGradient(p.x, p.y, p.x, r.y)
        g.addColorStop(0, 'rgba(255,246,160,0.95)')
        g.addColorStop(1, 'rgba(255,240,130,0.25)')
        ctx.fillStyle = g
        ctx.fill()
        // Rings of light climb up the beam.
        for (let k = 0; k < 4; k++) {
          const u = (this.time * 1.1 + k / 4) % 1, c = this.sp(me.x, GRASS - 12 + (SKY - GRASS) * u, pl)
          ctx.beginPath()
          ctx.ellipse(c.x, c.y, 27 - 13 * u, 7 - 3 * u, 0, 0, Math.PI * 2)
          ctx.lineWidth = 3
          ctx.strokeStyle = `rgba(255,255,255,${0.9 * Math.sin(u * Math.PI)})`
          ctx.stroke()
        }
      }
      for (const o of me.on) {
        const g = this.sp(o.x, GRASS - 16, pl)
        circle(ctx, g.x, g.y, 11)
        ctx.fillStyle = 'rgba(36,33,59,0.18)'
        ctx.fill()
        this.facing(ctx, o.x, o.y, pl, () => { ctx.translate(0, 14); ctx.scale(1.25 + o.flat, 1.25 - o.flat); ctx.translate(0, -14 - (o.y <= GRASS && KINDS[o.kind].v ? Math.abs(Math.sin(o.t * 9)) * 4 : 0)); ctx.rotate(o.a); this.animal(ctx, o.kind, o.y > GRASS + 4) })
      }
      this.facing(ctx, me.x, SKY, pl, () => {
        // The pilot under a glass dome, and lamps that run round the rim.
        ctx.rotate((me.want - me.x) * 0.002)
        disc(ctx, 0, -10, 21, '#CFEBFA', 4)
        blob(ctx, 0, -11, 14, PLAYER_COLOR[pl], { look: { x: 0, y: 200 }, mood: me.id !== null ? 'wow' : 'happy' })
        box(ctx, -16, 4, 32, 12, '#7C86A0', { stroke: C.ink, line: 3.5, r: 6 })
        box(ctx, -40, -9, 80, 19, '#B9C4E0', { stroke: C.ink, line: 4, r: 9.5 })
        for (let k = 0; k < 5; k++) disc(ctx, -28 + k * 14, 0, 4.5, (Math.floor(this.time * 6) + k) % 5 ? '#8A93B8' : C.yellow, 2, false)
      })
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}

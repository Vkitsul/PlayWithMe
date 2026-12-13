// Beam Me Up: your saucer follows your finger. Hold still over a rabbit, a sheep or a cow and the beam lifts it; it wriggles on, so stay
// above it, or down it falls. The same animals for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const DURATION = 45
const SKY = 322, GRASS = 96, KINDS = [{ art: '🐑', v: 34, points: 1 }, { art: '🐄', v: 62, points: 2 }, { art: '🐇', v: 118, points: 4 }]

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

  join(k) { const { kind, x, dir } = this.all[k % this.all.length]; return { k, kind, x, dir, y: GRASS, v: 0, t: 0, turn: 0 } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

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
        if (me.id !== null && Math.abs(o.x - me.x) < 25) { o.v = 0; o.y += 105 * dt }
        else if (o.y > GRASS) { o.v += 420 * dt; o.y = Math.max(GRASS, o.y - o.v * dt) }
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

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), u = this.sp(me.x, SKY, pl), t = this.sp(this.W / 2, 24, pl), up = pl ? 1 : -1
      if (me.id !== null && this.live) {
        const [p, q, r, s] = [[-14, SKY], [14, SKY], [27, GRASS - 16], [-27, GRASS - 16]].map(([x, y]) => this.sp(me.x + x, y, pl))
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        for (const k of [q, r, s]) ctx.lineTo(k.x, k.y)
        ctx.closePath()
        ctx.fillStyle = 'rgba(255,240,130,0.55)'
        ctx.fill()
      }
      for (const o of me.on) {
        const p = this.sp(o.x, o.y, pl), g = this.sp(o.x, GRASS - 16, pl)
        circle(ctx, g.x, g.y, 11)
        ctx.fillStyle = 'rgba(36,33,59,0.18)'
        ctx.fill()
        label(ctx, KINDS[o.kind].art, p.x, p.y, o.kind === 1 ? 40 : 31, { angle: a + (o.y > GRASS + 4 ? Math.sin(o.t * 14) * 0.25 : 0), outline: null })
      }
      disc(ctx, u.x, u.y + up * 8, 17, '#CFEBFA', 4)
      box(ctx, u.x - 36, u.y - 10, 72, 20, '#9AA6C4', { stroke: C.ink, line: 4, r: 10 })
      for (const k of [-22, 0, 22]) disc(ctx, u.x + k, u.y, 4.5, PLAYER_COLOR[pl], 2, false)
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}

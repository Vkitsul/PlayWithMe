// Canoe Race: paddle down your own river. A stroke on the left side pushes the canoe forward and turns it right; on
// the right side, forward and left. Alternate to go straight and steer round the rocks; a rock or the bank stops
// you dead. Both rivers have the same rocks. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const FINISH = 5000, STROKE = 45, MAXV = 280, TURN = 0.2, DRAG = 0.6, BOAT = 110

/** Speed and heading after one stroke on `side` (-1 left, 1 right). */
export const stroke = (v, heading, side) => ({ v: Math.min(MAXV, v + STROKE), heading: heading + side * TURN })

/** Rocks along the river: distance and sideways position (as a share of the river's width, -1..1). */
export function rocks(random = Math.random) {
  const out = []
  for (let d = 500; d < FINISH - 200; d += 170 + random() * 160) out.push({ d, x: (random() * 2 - 1) * 0.8 })
  return out
}

export class CanoeRace extends Scene {
  get hint() { return 'Stroke left to turn right, right to turn left · alternate to go straight · miss the rocks · first to the finish' }

  build() {
    this.rocks = rocks()
    this.p = PLAYERS.map(() => ({ x: 0, v: 0, heading: 0, dist: 0, bump: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  get half() { return this.W / 2 - 40 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    Object.assign(me, stroke(me.v, me.heading, this.lp(x, y, pl).x < this.W / 2 ? 1 : -1))
    sfx('splash')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.v *= Math.exp(-DRAG * dt)
      me.heading = Math.max(-1, Math.min(1, me.heading))
      me.x += Math.sin(me.heading) * me.v * dt
      me.dist += Math.cos(me.heading) * me.v * dt
      // The bank: stop, and turn back to straight.
      if (Math.abs(me.x) > this.half) {
        me.x = Math.sign(me.x) * this.half
        Object.assign(me, { v: me.v * 0.3, heading: 0 })
      }
      const hit = this.rocks.find(r => Math.abs(r.d - me.dist) < 22 && Math.abs(r.x * this.half - me.x) < 30)
      if (hit && this.time - me.bump > 0.6) {
        Object.assign(me, { v: 0, bump: this.time, dist: hit.d - 24 })
        sfx('thud')
        buzz(30)
      }
      if (me.dist >= FINISH && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), top = this.H - 6
      for (const r of this.rocks) {
        const ly = BOAT + r.d - me.dist
        if (ly < 10 || ly > top) continue
        const p = this.sp(this.W / 2 + r.x * this.half, ly, pl)
        disc(ctx, p.x, p.y, 22, '#8A8FA0', 3)
      }
      const fy = BOAT + FINISH - me.dist
      if (fy > 10 && fy < top) {
        const l = this.sp(20, fy, pl), r = this.sp(this.W - 20, fy, pl)
        box(ctx, Math.min(l.x, r.x), l.y - 4, Math.abs(r.x - l.x), 8, C.white, { stroke: C.ink, line: 2, r: 4 })
      }
      // The canoe, tipped to its heading.
      const p = this.sp(this.W / 2 + me.x, BOAT, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a + me.heading * (pl ? -1 : 1))
      box(ctx, -12, -30, 24, 60, this.time - me.bump < 0.4 ? '#E0364F' : '#C98A4A', { stroke: C.ink, line: 3, r: 12 })
      ctx.restore()
      blob(ctx, p.x, p.y, 13, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 30, pl), share = q => Math.min(100, Math.floor((q.dist / FINISH) * 100))
      label(ctx, `${share(me)}% · them ${share(this.p[1 - pl])}%`, t.x, t.y, 17, { angle: a })
    }
  }
}

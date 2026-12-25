// Canoe Race: paddle down your own river. A stroke on the left side pushes the canoe forward and turns it right; on
// the right side, forward and left. Alternate to go straight and steer round the rocks; a rock or the bank stops
// you dead. Both rivers have the same rocks. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, boat, box, chequers, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ x: 0, v: 0, heading: 0, dist: 0, bump: -9, side: 0, at: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  get half() { return this.W / 2 - 40 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1
    Object.assign(me, stroke(me.v, me.heading, -side), { side, at: this.time })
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
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], top = this.H - 24, cx = this.W / 2
      // Ripples and the odd lily pad drift by with the speed.
      for (let i = 0; i < 9; i++) {
        const y = this.H - (((i * 47 + me.dist) % this.H) + this.H) % this.H, x = 30 + ((i * 97) % (this.W - 60))
        if (i % 3) seg(ctx, x, -y, x + 22, -y, 'rgba(255,255,255,0.4)', 3)
        else {
          // A lily pad with its notch, now and then a flower on it.
          ctx.beginPath()
          ctx.moveTo(x, -y)
          ctx.arc(x, -y, 13, 0.4 + i, Math.PI * 2 - 0.3 + i)
          ctx.closePath()
          ctx.fillStyle = '#5DBB63'
          ctx.fill()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          if (i % 2) for (let k = 0; k < 5; k++) disc(ctx, x + Math.cos(k * 1.257) * 4, -y + Math.sin(k * 1.257) * 4, 3.4, k ? '#FFD0E4' : '#FFE3EF', 0, false)
        }
      }
      // The two banks slide past: sand, stones and tufts of reed.
      for (const e of [0, 1]) {
        const at = e ? this.W : 0, inn = e ? -1 : 1
        box(ctx, e ? this.W - 15 : 0, -this.H, 15, this.H, '#E7C68C')
        seg(ctx, at + inn * 16, -this.H, at + inn * 16, 0, 'rgba(255,255,255,0.75)', 4)
        for (let k = 0; k < 7; k++) {
          const y = this.H + 40 - (((k * 71 + e * 33 - me.dist) % (this.H + 80)) + this.H + 80) % (this.H + 80), x = at + inn * 9
          if (k % 2) disc(ctx, x, -(this.H - y), 7, '#A7ABB8', 2.5, false)
          else for (const d of [-5, 0, 5]) seg(ctx, x + d * 0.6, -(this.H - y), x + d + inn * 3, -(this.H - y) - 17 + Math.abs(d), '#3FA053', 3.5)
        }
      }
      for (const r of this.rocks) {
        const ly = BOAT + r.d - me.dist, x = cx + r.x * this.half
        if (ly < 10 || ly > top) continue
        // White water breaks on the rock and trails away below it.
        for (const s of [-1, 1]) seg(ctx, x + s * 20, -ly + 4, x + s * (27 + Math.sin(this.time * 6 + r.d) * 2), -ly + 34, 'rgba(255,255,255,0.65)', 5)
        disc(ctx, x, -ly + 3, 27 + Math.sin(this.time * 5 + r.d), 'rgba(255,255,255,0.6)', 0, false)
        ctx.beginPath()
        for (let k = 0; k < 8; k++) ctx.lineTo(x + Math.cos(k * 0.785 + r.d) * (20 + ((k * 5) % 4)), -ly + Math.sin(k * 0.785 + r.d) * (20 + ((k * 5) % 4)))
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#8A8FA0'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, x - 5, -ly - 6, 9, '#B4B8C6', 0, false)
        disc(ctx, x + 6, -ly + 3, 5, '#6FAE6A', 0, false)
      }
      const fy = BOAT + FINISH - me.dist
      if (fy > 10 && fy < top) chequers(ctx, cx, -fy, this.W - 40)
      const stroke = Math.max(0, 1 - (this.time - me.at) / 0.35), bumped = this.time - me.bump < 0.4
      if (me.v > 40) for (const s of [-1, 1]) seg(ctx, cx + me.x + s * 8, -BOAT + 34, cx + me.x + s * 16, -BOAT + 34 + Math.min(28, me.v * 0.12), 'rgba(255,255,255,0.75)', 4)
      boat(ctx, cx + me.x, -BOAT, 80, bumped ? '#E0364F' : '#C98A4A', PLAYER_COLOR[pl], { angle: me.heading, dip: me.side * stroke, mood: bumped ? 'sad' : 'happy' })
      for (const s of [-1, 1]) {
        const on = me.side === s && this.time - me.at < 0.18
        box(ctx, this.W / 2 + s * 138 - 30, -74, 60, 44, on ? '#9BE37E' : C.cream, { stroke: C.ink, line: 3.5, r: 15 })
        label(ctx, s < 0 ? 'L' : 'R', this.W / 2 + s * 138, -52, 22, { fill: C.ink, outline: null })
      }
      const share = q => Math.min(100, Math.floor((q.dist / FINISH) * 100))
      label(ctx, `${share(me)}% · them ${share(this.p[1 - pl])}%`, cx, -20, 16)
    })
  }
}

// Level Lift: a ball lies on a bar. One finger on each side of your half moves that end of the bar up and down; tip it a
// little and the ball rolls. Take the ball up past the holes and drop it into the one that is lit; any other swallows
// it and you start again from below. The same holes for both. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, HOLE = 16, BALL = 10, LOW = 62, HIGH = 372, ROLL = 620, DRAG = 0.9, LIFT = 230, EDGE = 24

/** Holes well apart from each other, lowest first; the GOAL targets climb from low to high. */
export function holes(W, random = Math.random) {
  const list = []
  for (let k = 0; k < 900 && list.length < 11; k++) {
    const h = { x: 42 + random() * (W - 84), y: 125 + random() * 225 }
    if (list.every(o => Math.hypot(o.x - h.x, o.y - h.y) > 66)) list.push(h)
  }
  return list.sort((a, b) => a.y - b.y)
}

/** One step of the ball along the bar (s from its middle), whose ends are at heights l and r. */
export function roll(me, W, dt) {
  const half = W / 2 - EDGE
  me.v += (((me.l - me.r) / (2 * half)) * ROLL - DRAG * me.v) * dt
  me.s += me.v * dt
  if (Math.abs(me.s) > half) (me.s = Math.sign(me.s) * half), (me.v = 0)
}

export class LevelLift extends Scene {
  get hint() { return 'A finger on each side lifts that end of the bar · roll the ball into the lit hole · first to three' }

  build() {
    this.holes = holes(this.W)
    const n = this.holes.length
    this.lit = Array.from({ length: GOAL }, (_, k) => Math.round(((k + 1) * (n - 1)) / GOAL))
    this.p = PLAYERS.map(() => ({ score: 0, hands: new Map(), rest: 0, ...this.lowered() }))
  }

  lowered() { return { l: LOW, r: LOW, toL: LOW, toR: LOW, s: 0, v: 0 } }

  drawStatic(ctx) {
    this.ground(ctx, 'arcade')
    // The two rails the bar slides on.
    for (const pl of PLAYERS) for (const x of [EDGE, this.W - EDGE]) this.facing(ctx, x, 0, pl, () => {
      box(ctx, -8, -this.H + 12, 16, this.H - 62, '#3B3654', { stroke: C.ink, line: 3, r: 8 })
      for (let y = 70; y < this.H - 24; y += 22) seg(ctx, -4, -y, 4, -y, 'rgba(255,255,255,0.35)', 2.5)
    })
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), side = l.x < this.W / 2 ? 'L' : 'R', me = this.p[pl]
    if (!this.live || this.over || [...me.hands.values()].some(h => h.side === side)) return
    me.hands.set(id, { side, y: l.y })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], h = me.hands.get(id), l = this.lp(x, y, pl)
    if (!h) return
    me[`to${h.side}`] = Math.max(LOW, Math.min(HIGH, me[`to${h.side}`] + l.y - h.y))
    h.y = l.y
  }

  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  /** Where the ball is. */
  ball(me) {
    const half = this.W / 2 - EDGE
    return { x: this.W / 2 + me.s, y: me.l + ((me.s + half) / (2 * half)) * (me.r - me.l) + BALL + 4 }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.rest) continue
      for (const [end, to] of [['l', 'toL'], ['r', 'toR']]) me[end] += Math.max(-LIFT * dt, Math.min(LIFT * dt, me[to] - me[end]))
      roll(me, this.W, dt)
      const b = this.ball(me), i = this.holes.findIndex(h => Math.hypot(h.x - b.x, h.y - b.y) < HOLE - 3)
      if (i < 0) continue
      const good = i === this.lit[me.score], p = this.sp(this.holes[i].x, this.holes[i].y, pl)
      Object.assign(me, this.lowered(), { rest: this.time + 0.6 })
      sfx(good ? 'cheer' : 'thud')
      buzz(good ? 10 : 25)
      if (!good) {
        this.pop('Wrong hole!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.2 })
        continue
      }
      me.score++
      this.spark(p.x, p.y, 0.8, C.yellow)
      this.pop(`${me.score}!`, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.2 })
      if (me.score >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), want = this.lit[me.score]
      this.holes.forEach((h, i) => {
        const p = this.sp(h.x, h.y, pl)
        if (i === want) disc(ctx, p.x, p.y, HOLE + 7 + Math.sin(this.time * 6) * 2, C.yellow, 3, false)
        disc(ctx, p.x, p.y, HOLE + 2, i === want ? '#FFF3C4' : '#8A93B8', 3, false)
        disc(ctx, p.x, p.y, HOLE - 2, C.ink, 0, false)
        if (i === want) this.facing(ctx, h.x, h.y, pl, () => label(ctx, '▼', 0, -HOLE - 12 - Math.abs(Math.sin(this.time * 5)) * 6, 15, { fill: C.yellow, plate: false }))
      })
      const l = this.sp(EDGE, me.l, pl), r = this.sp(this.W - EDGE, me.r, pl), b = this.ball(me), q = this.sp(b.x, b.y, pl)
      seg(ctx, l.x, l.y, r.x, r.y, C.ink, 13)
      seg(ctx, l.x, l.y, r.x, r.y, PLAYER_COLOR[pl], 7)
      for (const e of [l, r]) disc(ctx, e.x, e.y, 14, C.cream, 4, false), disc(ctx, e.x, e.y, 6, PLAYER_COLOR[pl], 2.5, false)
      if (this.time >= me.rest) {
        disc(ctx, q.x, q.y, BALL + 1, '#C9D2DE', 3, false)
        ctx.beginPath()
        ctx.arc(q.x, q.y, BALL - 4, b.x * 0.09, b.x * 0.09 + 1.8)
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.white
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Holes ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}

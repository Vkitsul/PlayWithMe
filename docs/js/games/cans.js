// Can Knockdown: a pyramid of six cans slides along a shelf near the middle of your side. Swipe up to throw;
// cans you hit fall, and so does everything they held up. First to clear all six wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const CAN = 34, BALL = 11, COOL = 0.7
const FLY = 0.45, GRAVITY = 900, FLOOR = 46

/** Can k: row 0 has cans 0 to 2, row 1 cans 3 and 4, row 2 can 5. Offsets from the pyramid's center. */
export const SPOTS = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]]
/** Which cans each can rests on. */
const ON = [[], [], [], [0, 1], [1, 2], [3, 4]]

/** Cans left standing after a ball at offset `x` from the pyramid's center hits it. */
export function knock(up, x) {
  const next = [...up]
  SPOTS.forEach(([dx], k) => {
    if (up[k] && Math.abs(dx * CAN - x) < CAN / 2 + BALL) next[k] = false
  })
  // Cans fall when a can below them is gone, bottom row first.
  for (let k = 3; k < 6; k++) if (ON[k].some(j => !next[j])) next[k] = false
  return next
}

export class CanKnockdown extends Scene {
  get hint() { return 'Swipe up to throw · knock all six cans off the shelf' }

  build() {
    this.up = PLAYERS.map(() => Array(6).fill(true))
    this.balls = []
    /** Cans and balls tumbling to the ground after a hit, in their player's own coordinates. */
    this.loose = []
    this.ready = [0, 0]
    this.swipe = new Map()
    this.phase = PLAYERS.map(() => Math.random() * 6)
  }

  shelfY() { return this.H - 130 }
  center(pl) { return this.W / 2 + Math.sin(this.time * 0.9 + this.phase[pl]) * (this.W / 2 - 80) }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    if (!s || !this.live || this.over || this.time < this.ready[s.pl]) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dy = b.y - a.y
    if (dy < 40) return
    const to = a.x + ((b.x - a.x) / dy) * (this.shelfY() - a.y)
    this.ready[s.pl] = this.time + COOL
    this.balls.push({ pl: s.pl, x0: a.x, y0: Math.min(a.y, this.H * 0.4), to, t0: this.time })
    sfx('shoot')
    buzz(6)
  }

  /** Knocked off: a can struck by the ball is thrown away from it, one that only lost its footing topples. */
  tumble(pl, k, off) {
    const [dx, row] = SPOTS[k], away = dx * CAN - off, struck = Math.abs(away) < CAN / 2 + BALL
    this.loose.push({ pl, x: this.center(pl) + dx * CAN, y: this.shelfY() + row * CAN * 0.95, vx: away * (struck ? 9 : 3) + (Math.random() - 0.5) * 60, vy: struck ? 190 + Math.random() * 120 : 60 + row * 30, a: 0, w: (away < 0 ? -1 : 1) * (5 + Math.random() * 7), t0: this.time })
  }

  tick(dt) {
    for (const o of this.loose) {
      o.vy -= GRAVITY * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      o.a += o.w * dt
      if (o.y > FLOOR || o.vy > 0) continue
      // The ground: a tinny bounce, losing most of its speed, until it only rolls.
      if (o.vy < -160) sfx('tick')
      Object.assign(o, { y: FLOOR, vy: o.vy < -90 ? -o.vy * 0.42 : 0, vx: o.vx * 0.7, w: o.w * 0.6 })
    }
    this.loose = this.loose.filter(o => this.time - o.t0 < 2.4)
    for (const b of this.balls.filter(b => this.time - b.t0 >= FLY)) {
      this.balls.splice(this.balls.indexOf(b), 1)
      const before = this.up[b.pl], after = knock(before, b.to - this.center(b.pl))
      const fell = before.filter(Boolean).length - after.filter(Boolean).length
      this.up[b.pl] = after
      const off = b.to - this.center(b.pl)
      before.forEach((was, k) => { if (was && !after[k]) this.tumble(b.pl, k, off) })
      // The ball drops too: back off the cans it hit, or on past the shelf it missed.
      this.loose.push({ pl: b.pl, ball: true, x: b.to, y: this.shelfY(), vx: (b.to - b.x0) * (fell ? -0.4 : 0.8), vy: fell ? 60 : 160, a: 0, w: 9, t0: this.time - 1 })
      if (!fell) continue
      const p = this.sp(b.to, this.shelfY(), b.pl)
      this.spark(p.x, p.y, 0.5)
      sfx(fell > 2 ? 'big' : 'hit')
      buzz(14)
      if (!after.some(Boolean) && !this.over) {
        sfx('cheer')
        this.confetti(p.x, p.y, [PLAYER_COLOR[b.pl], C.white, C.yellow], 30)
        this.finish(b.pl)
      }
    }
  }

  /** One tin, its face wide-eyed once it is in the air. */
  can(ctx, p, angle, pl, flying = false) {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(angle)
    box(ctx, -CAN / 2 + 2, -CAN / 2, CAN - 4, CAN, '#C9D3DB', { stroke: C.ink, line: 3, r: 5 })
    box(ctx, -CAN / 2 + 3, -9, CAN - 6, 18, PLAYER_COLOR[pl])
    for (const y of [-CAN / 2 + 4, CAN / 2 - 4]) seg(ctx, -CAN / 2 + 5, y, CAN / 2 - 5, y, 'rgba(36,33,59,0.35)', 2)
    for (const side of [-1, 1]) disc(ctx, side * 5, -2, flying ? 4.6 : 3.6, C.white, 1.5, false), disc(ctx, side * 5, -1.5, 1.7, C.ink, 0, false)
    if (flying) disc(ctx, 0, 6, 2.4, C.ink, 0, false)
    else seg(ctx, -3, 5, 3, 5, C.ink, 2)
    seg(ctx, -CAN / 2 + 6, -11, -CAN / 2 + 6, 11, 'rgba(255,255,255,0.6)', 3)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), c = this.center(pl), sy = this.shelfY()
      this.facing(ctx, this.W / 2, sy - CAN * 0.6, pl, () => {
        // A fair stall: the shelf on its posts over a striped cloth, and the thrower in front.
        const w = this.W - 40
        for (const side of [-1, 1]) box(ctx, side * (w / 2 - 10) - 6, 0, 12, 74, '#8A5230', { stroke: C.ink, line: 3, r: 3 })
        for (let k = 0; k < 9; k++) box(ctx, -w / 2 + 12 + (k * (w - 24)) / 9, 2, (w - 24) / 9, 30, k % 2 ? C.white : PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 6 })
        box(ctx, -w / 2, -6, w, 13, '#C98A4A', { stroke: C.ink, line: 3.5, r: 5 })
      })
      this.facing(ctx, this.W / 2, 82, pl, () => {
        runner(ctx, 0, 0, 20, PLAYER_COLOR[pl], { stride: this.time < this.ready[pl] ? 2 : 0.4, look: { x: c - this.W / 2, y: -160 } })
        if (this.time >= this.ready[pl]) disc(ctx, 25, -8, BALL, C.yellow, 3, false)
      })
      SPOTS.forEach(([dx, row], k) => {
        if (!this.up[pl][k]) return
        const p = this.sp(c + dx * CAN, sy + row * CAN * 0.95, pl)
        this.can(ctx, p, a, pl)
      })
      for (const o of this.loose) if (o.pl === pl) {
        const p = this.sp(o.x, o.y, pl), g = this.sp(o.x, FLOOR - 16, pl), h = Math.min(1, (o.y - FLOOR) / 260)
        ctx.globalAlpha = Math.max(0, Math.min(1, (2.4 - this.time + o.t0) * 3))
        ctx.beginPath()
        ctx.ellipse(g.x, g.y, 16 * (1 - h * 0.5), 5 * (1 - h * 0.5), 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(20,20,50,0.3)'
        ctx.fill()
        if (o.ball) disc(ctx, p.x, p.y, BALL, C.yellow, 3)
        else this.can(ctx, p, a + o.a, pl, true)
        ctx.globalAlpha = 1
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, this.time < this.ready[pl] ? 'Reloading…' : 'Swipe up to throw', t.x, t.y, 18, { angle: a, fill: C.white })
    }
    for (const b of this.balls) {
      const k = Math.min(1, (this.time - b.t0) / FLY)
      const p = this.sp(b.x0 + (b.to - b.x0) * k, b.y0 + (this.shelfY() - b.y0) * k, b.pl)
      const r = BALL * (1 + Math.sin(k * Math.PI) * 0.4)
      disc(ctx, p.x, p.y, r, C.yellow, 3)
      ctx.beginPath()
      ctx.arc(p.x, p.y, r * 0.6, k * 14, k * 14 + 2)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.red
      ctx.stroke()
    }
  }
}

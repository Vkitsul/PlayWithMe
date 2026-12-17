// Bag Toss: each player has a slanted board with a hole near the middle of the table. Pull back and let go to
// lob a bean bag: in the hole scores three, on the board one. Eight bags each, then the higher total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, runner, seg } from '../draw.js'

const BAGS = 8, PULL = 140, FLY = 0.62

/** 3 in the hole, 1 on the board, 0 off it. Points are local; the board is a rectangle with a hole. */
export function scoreAt(p, board) {
  if (Math.hypot(p.x - board.hx, p.y - board.hy) < board.hr) return 3
  return Math.abs(p.x - board.x) < board.w / 2 && Math.abs(p.y - board.y) < board.h / 2 ? 1 : 0
}

export class BagToss extends Scene {
  get hint() { return 'Pull back and let go to toss · hole 3, board 1' }

  build() {
    const bw = Math.min(150, this.W * 0.42), bh = Math.min(this.H * 0.46, bw * 1.7)
    this.board = { x: this.W / 2, y: this.H - 22 - bh / 2, w: bw, h: bh, hx: this.W / 2, hy: this.H - 22 - bh * 0.24, hr: bw * 0.17 }
    this.score = [0, 0]
    this.left = [BAGS, BAGS]
    this.bags = []
    this.aim = new Map()
    this.from = { x: this.W / 2, y: 70 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    const b = this.board
    for (const pl of PLAYERS) {
      const c = this.sp(b.x, b.y, pl), hole = this.sp(b.hx, b.hy, pl)
      box(ctx, c.x - b.w / 2 + 4, c.y - b.h / 2 + 10, b.w, b.h, 'rgba(36,33,59,0.3)', { r: 10 })
      box(ctx, c.x - b.w / 2, c.y - b.h / 2, b.w, b.h, '#E9B872', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, c.x - b.w / 2 + 10, c.y - b.h / 2 + 10, b.w - 20, b.h - 20, PLAYER_COLOR[pl] + '55', { r: 8 })
      for (const x of [-0.17, 0.17]) seg(ctx, c.x + x * b.w, c.y - b.h / 2 + 6, c.x + x * b.w, c.y + b.h / 2 - 6, 'rgba(138,82,48,0.35)', 2.5)
      disc(ctx, hole.x, hole.y, b.hr + 7, C.yellow, 3.5, false)
      circle(ctx, hole.x, hole.y, b.hr)
      ctx.fillStyle = '#2A2140'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  touchDown(id, x, y, pl) { this.aim.set(id, { pl, x, y, nx: x, ny: y }) }
  touchMove(id, x, y) {
    const a = this.aim.get(id)
    if (a) Object.assign(a, { nx: x, ny: y })
  }

  /** Local pull vector, capped. */
  pull(a) {
    const p = this.lp(a.x, a.y, a.pl), q = this.lp(a.nx, a.ny, a.pl)
    let dx = q.x - p.x, dy = q.y - p.y
    const k = Math.hypot(dx, dy)
    if (k > PULL) (dx *= PULL / k), (dy *= PULL / k)
    return { dx, dy, k: Math.min(k, PULL) }
  }

  touchUp(id, x, y) {
    const a = this.aim.get(id)
    this.aim.delete(id)
    if (!a || !this.live || this.over || !this.left[a.pl]) return
    const { dx, dy, k } = this.pull(a)
    // Pulling back toward your own edge throws forward.
    if (k < 20 || dy > -10) return
    const pl = a.pl, dist = (k / PULL) * (this.H - 40) * 1.05, ang = Math.atan2(-dx, -dy)
    const wob = 1 + (Math.random() - 0.5) * 0.12, to = { x: this.from.x + Math.sin(ang) * dist * wob, y: this.from.y + Math.cos(ang) * dist * wob }
    this.left[pl]--
    const bag = { pl, a: { ...this.from }, b: to, t0: this.time, done: false, spin: Math.random() * 6 }
    this.bags.push(bag)
    sfx('shoot')
    buzz(8)
    this.after(FLY, () => this.land(bag))
  }

  land(bag) {
    bag.done = true
    const pts = scoreAt(bag.b, this.board)
    bag.gone = pts === 3
    this.score[bag.pl] += pts
    sfx(pts === 3 ? 'cheer' : pts ? 'pop' : 'thud')
    buzz(pts ? 15 : 5)
    if (pts) this.pop(pts === 3 ? 'In the hole! +3' : 'On the board +1', { players: [bag.pl], size: 26, color: pts === 3 ? C.yellow : C.white, hold: 0.2, at: { x: this.W / 2, y: this.H * 0.4 } })
    if (pts === 3) {
      const h = this.sp(bag.b.x, bag.b.y, bag.pl)
      this.confetti(h.x, h.y, [PLAYER_COLOR[bag.pl], C.yellow], 12)
    }
    if (this.left.every(n => !n) && this.bags.every(b => b.done)) {
      const [s0, s1] = this.score
      this.after(0.6, () => this.finish(s0 === s1 ? null : s0 > s1 ? 0 : 1))
    }
  }

  bag(ctx, x, y, pl, s, spin) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(spin)
    box(ctx, -13 * s, -11 * s, 26 * s, 22 * s, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 7 * s })
    // Stitches down one side and a patch.
    for (const y of [-7, 0, 7]) seg(ctx, -9 * s, y * s, -5 * s, y * s, C.white, 2)
    box(ctx, 0, -5 * s, 8 * s, 9 * s, 'rgba(255,255,255,0.55)', { r: 2 * s })
    ctx.restore()
  }

  draw(ctx) {
    for (const bag of this.bags) {
      if (bag.gone) continue
      const k = bag.done ? 1 : Math.min(1, (this.time - bag.t0) / FLY)
      const x = bag.a.x + (bag.b.x - bag.a.x) * k, y = bag.a.y + (bag.b.y - bag.a.y) * k, p = this.sp(x, y, bag.pl)
      this.bag(ctx, p.x, p.y, bag.pl, 1 + Math.sin(k * Math.PI) * 0.7, bag.spin + k * 5)
    }
    for (const a of this.aim.values()) {
      if (!this.left[a.pl] || this.over) continue
      const { dx, dy, k } = this.pull(a), s = this.sp(this.from.x, this.from.y, a.pl), e = this.sp(this.from.x - dx * 1.6, this.from.y - dy * 1.6, a.pl)
      if (k > 20) seg(ctx, s.x, s.y, e.x, e.y, 'rgba(255,255,255,0.7)', 5)
    }
    for (const pl of PLAYERS) {
      const flying = this.bags.some(b => b.pl === pl && !b.done)
      this.facing(ctx, this.from.x - 46, this.from.y, pl, () => runner(ctx, 0, 0, 18, PLAYER_COLOR[pl], { stride: 0.5, look: { x: 46, y: -200 }, mood: flying ? 'wow' : 'happy' }))
      for (let i = 0; i < this.left[pl]; i++) {
        const p = this.sp(26 + i * 20, 26, pl)
        this.bag(ctx, p.x, p.y, pl, 0.62, 0)
      }
      if (this.left[pl]) {
        const p = this.sp(this.from.x, this.from.y, pl)
        this.bag(ctx, p.x, p.y, pl, 1.1, 0)
      }
    }
    this.drawScore(ctx, this.score, 30, 22, this.W - 44)
  }
}

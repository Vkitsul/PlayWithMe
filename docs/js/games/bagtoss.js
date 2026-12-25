// Bag Toss: each player has a slanted board with a hole near the middle of the table. Pull back and let go to
// lob a bean bag. It lands, slides on up the board and shoves whatever lies in its way: in the hole scores three, on the
// board one, counted where the bags end up. Eight bags each, then the higher total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, runner, seg } from '../draw.js'

const BAGS = 8, PULL = 140, FLY = 0.62, SKID = 190, BAG = 12

/** 3 in the hole, 1 on the board, 0 off it. Points are local; the board is a rectangle with a hole. */
export function scoreAt(p, board) {
  if (Math.hypot(p.x - board.hx, p.y - board.hy) < board.hr) return 3
  return Math.abs(p.x - board.x) < board.w / 2 && Math.abs(p.y - board.y) < board.h / 2 ? 1 : 0
}

export class BagToss extends Scene {
  get hint() { return 'Pull back and let go · bags slide and push each other · hole 3, board 1' }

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
      // A wooden ramp: its side shows below, a painted V points up to the hole.
      box(ctx, c.x - b.w / 2 + 5, c.y - b.h / 2 + 18, b.w, b.h, 'rgba(36,33,59,0.3)', { r: 10 })
      box(ctx, c.x - b.w / 2, c.y - b.h / 2 + 9, b.w, b.h, '#A8713F', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, c.x - b.w / 2, c.y - b.h / 2, b.w, b.h, '#EFC585', { stroke: C.ink, line: 4, r: 10 })
      this.facing(ctx, b.x, b.y, pl, () => {
        const w = b.w / 2 - 7, h = b.h / 2 - 7
        for (const [inset, fill] of [[0, PLAYER_COLOR[pl]], [22, '#FFF6E2'], [34, PLAYER_COLOR[pl]]]) {
          ctx.beginPath()
          ctx.moveTo(-w + inset, h)
          ctx.lineTo(0, -h + inset * 2.6)
          ctx.lineTo(w - inset, h)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
        }
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(ctx, x * (w - 4), y * (h - 4), 3, '#CFD3E2', 1.5, false)
      })
      for (const x of [-0.17, 0.17]) seg(ctx, c.x + x * b.w, c.y - b.h / 2 + 6, c.x + x * b.w, c.y + b.h / 2 - 6, 'rgba(90,50,30,0.25)', 2.5)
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
    // The aim says where the bag comes to rest: it touches down earlier and slides the last stretch.
    const wob = 1 + (Math.random() - 0.5) * 0.12, air = Math.max(30, dist * wob - (SKID * SKID) / (2 * this.drag)), u = Math.sin(ang), w = Math.cos(ang)
    this.left[pl]--
    this.bags.push({ pl, x: this.from.x, y: this.from.y, vx: (u * air) / FLY, vy: (w * air) / FLY, u, w, t0: this.time, air: true, still: false, spin: Math.random() * 6, turn: (Math.random() - 0.5) * 9 })
    sfx('shoot')
    buzz(8)
  }

  /** How fast a bag slows down on the board, in points per second squared. */
  get drag() { return 420 }

  tick(dt) {
    if (this.over || this.counted) return
    for (const bag of this.bags) {
      if (bag.gone || bag.still) continue
      if (bag.air && this.time - bag.t0 >= FLY) {
        // Down it comes: the cloth flops and keeps a little of its speed.
        Object.assign(bag, { air: false, vx: bag.u * SKID, vy: bag.w * SKID, flop: this.time })
        const p = this.sp(bag.x, bag.y, bag.pl)
        this.puff(p.x, p.y, '#F3E3C0', 10, 5)
        sfx('thud')
        buzz(6)
      }
      bag.x += bag.vx * dt
      bag.y += bag.vy * dt
      bag.spin += bag.turn * dt
      if (bag.air) continue
      const v = Math.hypot(bag.vx, bag.vy), on = scoreAt(bag, this.board), left = Math.max(0, v - (on ? 1 : 2.4) * this.drag * dt)
      bag.vx *= v ? left / v : 0
      bag.vy *= v ? left / v : 0
      bag.turn *= Math.exp(-6 * dt)
      // A bag in a hurry skims over the hole unless it is dead center.
      if (on === 3 && (left < 110 || Math.hypot(bag.x - this.board.hx, bag.y - this.board.hy) < this.board.hr * 0.4)) this.sink(bag)
      else if (!left) this.rest(bag, on)
      for (const o of this.bags) if (!bag.gone && o !== bag && o.pl === bag.pl && !o.air && !o.gone) this.shove(bag, o)
    }
    if (this.left.every(n => !n) && this.bags.every(b => b.still || b.gone)) {
      this.counted = true
      const [s0, s1] = this.score
      this.after(0.6, () => this.finish(s0 === s1 ? null : s0 > s1 ? 0 : 1))
    }
  }

  /** Two bags touching: the moving one gives most of its push to the other, which may go down the hole in its turn. */
  shove(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = BAG * 1.8 - d
    if (over <= 0) return
    const nx = dx / d, ny = dy / d, hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
    b.x += nx * over
    b.y += ny * over
    if (hit <= 0) return
    a.vx -= hit * 0.6 * nx
    a.vy -= hit * 0.6 * ny
    b.vx += hit * 0.6 * nx
    b.vy += hit * 0.6 * ny
    b.turn += hit * 0.02
    b.still = false
    if (hit > 40) sfx('tap')
  }

  /** The points a bag is worth now; a bag shoved off the board loses its one. */
  worth(bag, pts) {
    const was = bag.pts ?? 0
    bag.pts = pts
    this.score[bag.pl] += pts - was
    return pts - was
  }

  sink(bag) {
    bag.gone = this.time
    this.worth(bag, 3)
    sfx('cheer')
    buzz(20)
    this.pop('In the hole! +3', { players: [bag.pl], size: 26, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: this.H * 0.4 } })
    const h = this.sp(this.board.hx, this.board.hy, bag.pl)
    this.confetti(h.x, h.y, [PLAYER_COLOR[bag.pl], C.yellow], 12)
  }

  rest(bag, pts) {
    bag.still = true
    const more = this.worth(bag, pts)
    if (more) this.pop(more > 0 ? 'On the board +1' : 'Pushed off −1', { players: [bag.pl], size: 26, color: more > 0 ? C.white : '#FF7A85', hold: 0.2, at: { x: this.W / 2, y: this.H * 0.4 } })
    if (more > 0) sfx('pop')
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
      const p = this.sp(bag.x, bag.y, bag.pl)
      if (bag.gone) {
        // Dropping into the dark: it closes in on the middle of the hole and shrinks away.
        const k = Math.min(1, (this.time - bag.gone) / 0.22), h = this.sp(this.board.hx, this.board.hy, bag.pl)
        if (k < 1) this.bag(ctx, p.x + (h.x - p.x) * k, p.y + (h.y - p.y) * k, bag.pl, 1 - k * 0.7, bag.spin)
        continue
      }
      const up = bag.air ? Math.sin(Math.min(1, (this.time - bag.t0) / FLY) * Math.PI) : 0, flop = bag.air ? 0 : Math.exp(-(this.time - bag.flop) * 9)
      disc(ctx, p.x + up * 16, p.y + 4 + up * 26, 13 * (1 - up * 0.25), `rgba(36,33,59,${0.32 - up * 0.12})`, 0, false)
      this.bag(ctx, p.x, p.y, bag.pl, 1 + up * 0.7 + flop * 0.25, bag.spin)
    }
    for (const a of this.aim.values()) {
      if (!this.left[a.pl] || this.over) continue
      const { dx, dy, k } = this.pull(a), s = this.sp(this.from.x, this.from.y, a.pl), e = this.sp(this.from.x - dx * 1.6, this.from.y - dy * 1.6, a.pl)
      if (k > 20) for (let i = 1; i <= 9; i++) disc(ctx, s.x + ((e.x - s.x) * i) / 9, s.y + ((e.y - s.y) * i) / 9, 5.5 - i * 0.35, 'rgba(255,255,255,0.85)', 0, false)
    }
    for (const pl of PLAYERS) {
      const flying = this.bags.some(b => b.pl === pl && !b.still && !b.gone)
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

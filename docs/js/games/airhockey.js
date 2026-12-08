// Air Hockey: each player moves a mallet around their own half with a finger and hits the puck into the other
// player's goal. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'
import { clampSpeed, speed } from '../physics.js'

const GOAL = 7, PUCK = 17, MALLET = 30, MAX = 1500

export class AirHockey extends Scene {
  get hint() { return 'Drag your mallet · hit the puck into their goal' }

  build() {
    const f = this.field
    this.rink = { x: f.x + 8, y: f.y + 8, w: f.w - 16, h: f.h - 16 }
    const r = this.rink, gw = Math.min(150, r.w * 0.42)
    this.gate = { a: this.w / 2 - gw / 2, b: this.w / 2 + gw / 2 }
    // Walls with a goal gap at each end.
    for (const y of [r.y, r.y + r.h]) {
      this.world.seg(r.x, y, this.gate.a, y)
      this.world.seg(this.gate.b, y, r.x + r.w, y)
    }
    for (const x of [r.x, r.x + r.w]) this.world.seg(x, r.y, x, r.y + r.h)
    this.puck = this.world.body({ r: PUCK, m: 1, e: 0.9, damping: 0.25 })
    this.mallets = PLAYERS.map(pl => Object.assign(this.world.body({ r: MALLET, m: Infinity, e: 0.6 }), { pl, finger: null, ...this.home(pl) }))
    this.score = [0, 0]
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  home(pl) { return this.sp(this.W / 2, this.H * 0.28, pl) }

  /** The puck waits on the side of whoever just conceded. */
  serve(pl) {
    Object.assign(this.puck, { ...this.sp(this.W / 2, this.H * 0.62, pl), vx: 0, vy: 0, on: true })
    this.scored = false
  }

  drawStatic(ctx) {
    const r = this.rink
    this.ground(ctx, 'arcade')
    box(ctx, r.x - 10, r.y - 10, r.w + 20, r.h + 20, '#2F4C8F', { stroke: C.ink, line: 5, r: 34 })
    box(ctx, r.x, r.y, r.w, r.h, '#E9F6FF', { r: 26 })
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,90,107,0.45)'
    ctx.beginPath()
    ctx.moveTo(r.x, this.midY)
    ctx.lineTo(r.x + r.w, this.midY)
    ctx.stroke()
    circle(ctx, this.w / 2, this.midY, 56)
    ctx.stroke()
    // Air holes.
    ctx.fillStyle = 'rgba(80,120,180,0.18)'
    for (let x = r.x + 18; x < r.x + r.w; x += 26) for (let y = r.y + 18; y < r.y + r.h; y += 26) ctx.fillRect(x, y, 2.5, 2.5)
    for (const pl of PLAYERS) {
      const g = this.sp(this.W / 2, 0, pl), y = pl ? r.y : r.y + r.h
      box(ctx, this.gate.a, y - 7, this.gate.b - this.gate.a, 14, C.ink, { r: 7 })
      circle(ctx, g.x, y, 70)
      ctx.lineWidth = 3
      ctx.strokeStyle = PLAYER_COLOR[pl] + '66'
      ctx.stroke()
    }
  }

  touchDown(id, x, y, pl) {
    const m = this.mallets[pl]
    if (m.finger === null) m.finger = { id, x, y }
  }

  touchMove(id, x, y, pl) {
    const m = this.mallets[pl]
    if (m.finger?.id === id) Object.assign(m.finger, { x, y })
  }

  touchUp(id, x, y, pl) {
    const m = this.mallets[pl]
    if (m.finger?.id === id) m.finger = null
  }

  tick(dt) {
    const r = this.rink
    for (const m of this.mallets) {
      const ox = m.x, oy = m.y
      if (m.finger) {
        // The mallet sits a little above the finger so it stays in view, and never leaves its own half.
        const l = this.lp(m.finger.x, m.finger.y, m.pl)
        const p = this.sp(Math.max(MALLET, Math.min(this.W - MALLET, l.x)), Math.max(MALLET, Math.min(this.H - MALLET, l.y + 24)), m.pl)
        m.x = Math.max(r.x + MALLET, Math.min(r.x + r.w - MALLET, p.x))
        m.y = Math.max(r.y + MALLET, Math.min(r.y + r.h - MALLET, p.y))
      }
      m.vx = (m.x - ox) / dt
      m.vy = (m.y - oy) / dt
    }
    clampSpeed(this.puck, MAX)
    const p = this.puck
    if (this.scored || !p.on) return
    // A mallet can squeeze the puck through a wall; put it back and bounce it, except through the goal mouths.
    if (p.x < r.x + PUCK || p.x > r.x + r.w - PUCK) {
      p.x = Math.max(r.x + PUCK, Math.min(r.x + r.w - PUCK, p.x))
      p.vx = (p.x < this.w / 2 ? 1 : -1) * Math.abs(p.vx)
    }
    const mouth = p.x > this.gate.a + PUCK * 0.5 && p.x < this.gate.b - PUCK * 0.5
    if (!mouth && (p.y < r.y + PUCK || p.y > r.y + r.h - PUCK)) {
      p.y = Math.max(r.y + PUCK, Math.min(r.y + r.h - PUCK, p.y))
      p.vy = (p.y < this.midY ? 1 : -1) * Math.abs(p.vy)
    }
    if (p.y < r.y - PUCK || p.y > r.y + r.h + PUCK) this.goal(p.y < r.y ? 0 : 1)
  }

  goal(pl) {
    this.scored = true
    this.puck.on = false
    this.score[pl]++
    this.shake(7)
    sfx('cheer')
    buzz(30)
    const at = { x: this.W / 2, y: this.H * 0.55 }
    this.confetti(this.w / 2, pl ? this.rink.y + this.rink.h : this.rink.y, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
    this.pop('Goal!', { players: [pl], size: 44, color: C.yellow, at, hold: 0.5 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.1, () => this.serve(1 - pl))
  }

  draw(ctx) {
    const p = this.puck
    if (p.on) {
      circle(ctx, p.x, p.y + 4, PUCK)
      ctx.fillStyle = 'rgba(20,20,50,0.25)'
      ctx.fill()
      disc(ctx, p.x, p.y, PUCK, speed(p) > 900 ? '#FF8F3A' : '#2A2850', 3, false)
      circle(ctx, p.x, p.y, PUCK * 0.55)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.stroke()
    }
    for (const m of this.mallets) {
      disc(ctx, m.x, m.y, MALLET, PLAYER_COLOR[m.pl], 4)
      disc(ctx, m.x, m.y, MALLET * 0.45, '#FFFFFF', 3, false)
      circle(ctx, m.x, m.y, MALLET * 0.22)
      ctx.fillStyle = PLAYER_COLOR[m.pl]
      ctx.fill()
    }
    this.drawScore(ctx, this.score, this.H * 0.5, 24, this.W - 40)
    for (const pl of PLAYERS) if (!this.mallets[pl].finger && !this.over) {
      const q = this.sp(this.W / 2, this.H * 0.45, pl)
      label(ctx, 'Drag your mallet', q.x, q.y, 16, { angle: this.angle(pl), alpha: 0.45 })
    }
  }
}

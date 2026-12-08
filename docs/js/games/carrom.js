// Carrom, the board game from South Asia: flick the striker from your baseline to knock your coins into the four
// corner pockets. Pot one of yours and you go again; pot the striker and one of your coins comes back.
// First to clear all nine of their coins wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'
import { speed } from '../physics.js'

const COINS = 9, MAX_PULL = 140, VMAX = 1500

export class Carrom extends Scene {
  get countdown() { return false }
  get hint() { return 'Slide the striker along your line · pull back anywhere and let go' }

  build() {
    const S = Math.min(this.w - 24, this.field.h * 0.6)
    this.S = S
    this.board = { x: this.w / 2 - S / 2, y: this.midY - S / 2 }
    this.cr = S * 0.029
    this.pr = S * 0.046
    const b = this.board
    this.pockets = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ({ x: b.x + this.pr + i * (S - 2 * this.pr), y: b.y + this.pr + j * (S - 2 * this.pr) }))
    for (const [ax, ay, bx, by] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) this.world.seg(b.x + ax * S, b.y + ay * S, b.x + bx * S, b.y + by * S)
    this.coins = []
    const add = (pl, a, d) => this.coins.push(this.world.body({ x: this.w / 2 + Math.cos(a) * d, y: this.midY + Math.sin(a) * d, r: this.cr, m: 1, e: 0.7, damping: 2.6, pl }))
    for (let k = 0; k < 6; k++) add(k % 2, (k * Math.PI) / 3, this.cr * 2.05)
    for (let k = 0; k < 12; k++) add(k % 2, (k * Math.PI) / 6 + Math.PI / 12, this.cr * 4.1)
    this.striker = this.world.body({ r: this.cr * 1.4, m: 2, e: 0.7, damping: 1.9 })
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.rolling = false
    this.aim = null
    this.place()
  }

  /** The baseline, in local coordinates of the player shooting. */
  get line() { return { y: this.H - this.S / 2 + this.S * 0.15, a: this.W / 2 - this.S * 0.32, b: this.W / 2 + this.S * 0.32 } }

  left(pl) { return this.coins.filter(c => c.pl === pl && c.on).length }

  free(p) { return this.coins.every(c => !c.on || Math.hypot(c.x - p.x, c.y - p.y) > c.r + this.striker.r + 1) }

  /** Puts the striker on the shooter's line, in the middle or the nearest free spot. */
  place(lx = this.W / 2) {
    const l = this.line
    for (let d = 0; d < l.b - l.a; d += 4) for (const s of [1, -1]) {
      const x = Math.max(l.a, Math.min(l.b, lx + s * d)), p = this.sp(x, l.y, this.turn)
      if (this.free(p)) return Object.assign(this.striker, { ...p, vx: 0, vy: 0, on: true })
    }
  }

  drawStatic(ctx) {
    const { S } = this, b = this.board
    this.tabletop(ctx, 'room')
    box(ctx, b.x - 16, b.y - 6, S + 32, S + 32, 'rgba(20,20,50,0.4)', { r: 16 })
    box(ctx, b.x - 16, b.y - 16, S + 32, S + 32, '#7A4A26', { stroke: C.ink, line: 5, r: 16 })
    box(ctx, b.x, b.y, S, S, '#F4D9A6', { r: 4 })
    for (const p of this.pockets) {
      circle(ctx, p.x, p.y, this.pr)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    // Baselines with their end circles, and the rosette in the middle.
    for (const pl of PLAYERS) {
      const l = this.line, a = this.sp(l.a, l.y, pl), z = this.sp(l.b, l.y, pl)
      for (const d of [-this.cr * 1.4, this.cr * 1.4]) {
        const o = this.sp(0, l.y + d, pl).y
        seg(ctx, a.x, o, z.x, o, PLAYER_COLOR[pl], 2.5)
      }
      for (const p of [a, z]) {
        circle(ctx, p.x, p.y, this.cr * 1.4)
        ctx.fillStyle = PLAYER_COLOR[pl] + '55'
        ctx.fill()
      }
    }
    for (const r of [this.cr * 6, this.cr * 1.3]) {
      circle(ctx, this.w / 2, this.midY, r)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#B5473A'
      ctx.stroke()
    }
  }

  touchDown(id, x, y) {
    if (this.over || this.rolling || this.aim) return
    const st = this.striker
    this.aim = { id, x0: x, y0: y, x, y, slide: Math.hypot(x - st.x, y - st.y) < st.r * 2.2 }
  }

  touchMove(id, x, y) {
    const a = this.aim
    if (a?.id !== id) return
    Object.assign(a, { x, y })
    if (!a.slide) return
    const l = this.line, lx = Math.max(l.a, Math.min(l.b, this.lp(x, y, this.turn).x)), p = this.sp(lx, l.y, this.turn)
    if (this.free(p)) Object.assign(this.striker, p)
  }

  /** The shot from the current pull: opposite the drag, stronger the longer it is. */
  pull(a) {
    const dx = a.x0 - a.x, dy = a.y0 - a.y, len = Math.hypot(dx, dy)
    return { dx: dx / (len || 1), dy: dy / (len || 1), power: Math.min(1, len / MAX_PULL), len }
  }

  touchUp(id) {
    const a = this.aim
    if (a?.id !== id) return
    this.aim = null
    if (a.slide) return
    const p = this.pull(a)
    if (p.len < 14) return
    const st = this.striker, v = VMAX * (0.15 + 0.85 * p.power)
    st.vx = p.dx * v
    st.vy = p.dy * v
    this.rolling = true
    this.shot = { pl: this.turn, own: 0, theirs: 0, foul: false }
    sfx('shoot')
    buzz(12)
  }

  tick() {
    if (!this.rolling) return
    const all = [...this.coins, this.striker].filter(b => b.on)
    for (const b of all) for (const p of this.pockets) {
      if (Math.hypot(b.x - p.x, b.y - p.y) > this.pr * 0.72) continue
      b.on = false
      this.puff(p.x, p.y, b === this.striker ? '#FFFFFF' : PLAYER_COLOR[b.pl], 8, 4)
      sfx(b === this.striker ? 'splat' : 'pop')
      buzz(10)
      if (b === this.striker) this.shot.foul = true
      else if (b.pl === this.shot.pl) this.shot.own++
      else this.shot.theirs++
    }
    if (all.some(b => b.on && speed(b) > 6)) return
    for (const b of all) b.vx = b.vy = 0
    this.rolling = false
    this.settle()
  }

  settle() {
    const s = this.shot, pl = s.pl
    let again = s.own > 0 && !s.foul
    if (s.foul) {
      // Pay back one potted coin, put on the center spot or close to it.
      const back = this.coins.find(c => c.pl === pl && !c.on)
      if (back) {
        for (let d = 0, a = 0; ; d += 0.5, a += 2.4) {
          const p = { x: this.w / 2 + Math.cos(a) * d, y: this.midY + Math.sin(a) * d }
          if (this.coins.every(c => !c.on || Math.hypot(c.x - p.x, c.y - p.y) > c.r * 2 + 1)) {
            Object.assign(back, p, { vx: 0, vy: 0, on: true })
            break
          }
        }
      }
      this.pop('Striker potted!', { players: [pl], size: 30, color: '#FF7A85', hold: 0.4 })
      again = false
    } else if (s.own) this.pop(s.own > 1 ? `${s.own} in! Go again` : 'In! Go again', { players: [pl], size: 30, color: C.yellow, hold: 0.3 })
    const done = PLAYERS.filter(p => !this.left(p))
    if (done.length) {
      const won = done.includes(pl) ? pl : done[0]
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[won], C.white, C.yellow], 40)
      return this.finish(won)
    }
    if (!again) this.turn = 1 - pl
    this.place()
  }

  draw(ctx) {
    for (const c of this.coins) if (c.on) {
      disc(ctx, c.x, c.y, c.r, PLAYER_COLOR[c.pl], 2.5)
      circle(ctx, c.x, c.y, c.r * 0.55)
      ctx.lineWidth = 1.5
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'
      ctx.stroke()
    }
    const st = this.striker, a = this.aim
    if (a && !a.slide && !this.rolling) {
      const p = this.pull(a), len = 40 + p.power * 160
      ctx.setLineDash([6, 8])
      seg(ctx, st.x, st.y, st.x + p.dx * len, st.y + p.dy * len, 'rgba(255,255,255,0.85)', 4)
      ctx.setLineDash([])
      seg(ctx, a.x0, a.y0, a.x, a.y, 'rgba(36,33,59,0.35)', 3)
    }
    if (st.on) {
      disc(ctx, st.x, st.y, st.r, '#FFF3DE', 3)
      circle(ctx, st.x, st.y, st.r * 0.5)
      ctx.fillStyle = PLAYER_COLOR[this.turn] + 'AA'
      ctx.fill()
    }
    const turn = this.over || this.rolling ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, a?.slide ? 'Slide along your line' : 'Pull back and let go')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 82, pl)
      label(ctx, `${this.left(pl)} of your coins left`, p.x, p.y, 16, { angle: this.angle(pl), alpha: 0.9, fill: this.left(pl) <= 2 ? C.yellow : C.white })
    }
  }
}

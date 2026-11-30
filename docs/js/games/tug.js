// Tug of War: every tap in your half pulls the rope your way. Pull the red ribbon over your line.
// Use as many fingers as you like. First to 2 rounds.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, blob, blinking, circle } from '../draw.js'

const WIN = 2, PULL = 0.032

export class TugOfWar extends Scene {
  get hint() { return 'Tap as fast as you can · pull the ribbon over your line' }

  build() {
    this.pos = 0 // -1 = Blue's line, 1 = Red's line
    this.reach = this.H * 0.55
    this.score = [0, 0]
    this.locked = true
    this.lean = [0, 0]
  }

  begin() { this.locked = false }

  /** Screen y of the ribbon: Blue pulls it down, Red pulls it up. */
  get knotY() { return this.midY - this.pos * this.reach }

  drawStatic(ctx) {
    ctx.fillStyle = '#5DBB63'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0; y < this.h; y += 40) box(ctx, 0, y, this.w, 20, 'rgba(255,255,255,0.06)')
    box(ctx, 0, this.midY - 26, this.w, 52, '#8A5A3B')
    ctx.fillStyle = '#6E4529'
    for (let x = 10; x < this.w; x += 26) {
      circle(ctx, x, this.midY + ((x * 7) % 18) - 9, 4)
      ctx.fill()
    }
    for (const pl of PLAYERS) {
      const a = this.sp(0, this.H - this.reach, pl), b = this.sp(this.W, this.H - this.reach, pl)
      ctx.save()
      ctx.setLineDash([10, 8])
      seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 5)
      ctx.restore()
    }
  }

  draw(ctx) {
    const x = this.field.x + this.W / 2, ky = this.knotY
    // Rope from end to end, moved by the pull.
    const top = this.field.y - 20 - this.pos * this.reach, bottom = this.field.y + this.field.h + 20 - this.pos * this.reach
    seg(ctx, x, top, x, bottom, C.ink, 13)
    seg(ctx, x, top, x, bottom, '#E2B873', 8)
    ctx.strokeStyle = 'rgba(138,90,59,0.6)'
    ctx.lineWidth = 2
    for (let y = top; y < bottom; y += 12) {
      ctx.beginPath()
      ctx.moveTo(x - 4, y)
      ctx.lineTo(x + 4, y + 6)
      ctx.stroke()
    }
    box(ctx, x - 16, ky - 7, 32, 14, C.red, { stroke: C.ink, line: 3, r: 5 })
    // Three blobs on each team, holding the rope near their end and leaning back.
    for (const pl of PLAYERS) {
      for (let k = 0; k < 3; k++) {
        const ly = 40 + k * 46 + this.lean[pl] * 6
        const p = this.sp(this.W / 2 + (k % 2 ? 26 : -26), ly, pl)
        const shift = -this.pos * this.reach
        blob(ctx, p.x, p.y + shift, 20, PLAYER_COLOR[pl], { angle: this.angle(pl), blink: blinking(this.time, k + pl) })
      }
    }
    this.drawScore(ctx, this.score, this.H - 70, 26)
  }

  touchDown(id, x, y, pl) {
    if (this.locked) return
    this.pos += pl === 0 ? -PULL : PULL
    this.lean[pl] = 1
    this.tween(this.lean, pl, 0, 0.15)
    buzz(5)
    this.fx.push({ t0: this.time, dur: 0.3, draw: (ctx, t) => {
      circle(ctx, x, y, 14 + t * 60)
      ctx.strokeStyle = `rgba(255,255,255,${0.6 - t * 2})`
      ctx.lineWidth = 3
      ctx.stroke()
    } })
    if (Math.abs(this.pos) >= 1) this.roundOver(this.pos < 0 ? 0 : 1)
  }

  roundOver(winner) {
    this.locked = true
    this.score[winner]++
    this.pop('Pulled it!', { players: [winner], size: 40, color: C.yellow })
    this.pop('Whoa!', { players: [other(winner)], size: 40 })
    this.confetti(this.field.x + this.W / 2, this.knotY, [PLAYER_COLOR[winner], C.white, C.yellow], 40)
    buzz(50)
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.5, () => {
      this.tween(this, 'pos', 0, 0.4)
      this.pop('Next round…', { size: 34, hold: 0.5 })
      this.after(1.3, () => (this.locked = false))
    })
  }
}

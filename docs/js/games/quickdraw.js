// Quick Draw: wait for the signal, then tap first. Tapping too soon gives the point away. First to 3.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, blob, label } from '../draw.js'

const WIN = 3

export class QuickDraw extends Scene {
  get hint() { return 'Wait for TAP! · then tap first · too soon loses the point' }

  build() {
    this.score = [0, 0]
    this.state = 'idle'
    this.flash = 0
    this.hop = [0, 0]
  }

  begin() { this.arm() }

  arm() {
    this.state = 'wait'
    this.goAt = this.time + 1.5 + Math.random() * 3
  }

  drawStatic(ctx) {}

  draw(ctx) {
    const go = this.state === 'go'
    ctx.fillStyle = go ? '#37B26C' : this.state === 'wait' ? '#2B2D4F' : '#3B3F7A'
    ctx.fillRect(0, 0, this.w, this.h)
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`
      ctx.fillRect(0, 0, this.w, this.h)
    }
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      const t = this.sp(this.W / 2, this.H * 0.62, pl)
      if (this.state === 'wait') label(ctx, 'Wait for it…', t.x, t.y, 34, { angle, fill: 'rgba(255,255,255,0.8)' })
      if (go) label(ctx, 'TAP!', t.x, t.y, 90, { angle, fill: C.yellow })
      const b = this.sp(this.W / 2, this.H * 0.3 + this.hop[pl] * 30, pl)
      blob(ctx, b.x, b.y, 38, PLAYER_COLOR[pl], { angle, mood: this.state === 'result' && this.loser === pl ? 'sad' : 'happy', look: this.sp(this.W / 2, this.H * 2, pl) })
    }
    this.drawScore(ctx, this.score, this.H - 30, 26)
  }

  tick() {
    if (this.state === 'wait' && this.time >= this.goAt) {
      this.state = 'go'
      this.goTime = this.time
      this.flash = 0.8
      this.tween(this, 'flash', 0, 0.25)
      buzz(40)
    }
  }

  touchDown(id, x, y, pl) {
    if (this.state === 'wait') this.award(other(pl), 'Point!', 'Too soon!')
    else if (this.state === 'go') this.award(pl, `${Math.round((this.time - this.goTime) * 1000)} ms`, 'Too slow!')
  }

  award(winner, cheer, jeer) {
    const loser = other(winner)
    this.state = 'result'
    this.loser = loser
    this.score[winner]++
    this.pop(cheer, { players: [winner], size: 40, color: C.yellow })
    this.pop(jeer, { players: [loser], size: 40 })
    this.hop[winner] = 1
    this.tween(this.hop, winner, 0, 0.4)
    buzz(30)
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.6, () => this.arm())
  }
}

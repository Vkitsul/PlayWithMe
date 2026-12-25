// Spin Darts: a log spins in the middle. Take turns tapping to throw a dart into it from your side. Hit a dart
// already stuck in the log and you lose. The log speeds up and turns around as it fills, and with six darts in it
// it starts to turn by fits and starts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, runner, seg } from '../draw.js'

export const GAP = 0.2
const FLY = 0.22, LEN = 34

/** True when a dart landing at angle `a` (log frame) touches one already stuck. */
export function clash(darts, a) {
  return darts.some(d => {
    const diff = Math.abs((((a - d.a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI)
    return diff < GAP
  })
}

export class SpinDarts extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap to throw into the spinning log · hit a dart already there and you lose' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.R = Math.min(this.W * 0.27, 96)
    this.spin = 0
    this.speed = 1.6
    this.darts = []
    this.flying = null
    this.bounce = null
  }

  drawStatic(ctx) { this.ground(ctx, 'western') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.flying || pl !== this.turn) return
    this.flying = { pl, t0: this.time }
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    this.spin += this.speed * dt * (this.darts.length < 6 ? 1 : 1 + 0.6 * Math.sin(this.time * 2.2))
    const f = this.flying
    if (!f || this.time - f.t0 < FLY) return
    this.flying = null
    // Blue hits the bottom of the log, Red the top; store the angle in the log's own frame.
    const a = (f.pl ? -Math.PI / 2 : Math.PI / 2) - this.spin
    if (clash(this.darts, a)) {
      this.bounce = { pl: f.pl, t0: this.time }
      this.shake(8)
      sfx('thud')
      buzz(40)
      return this.after(0.7, () => this.finish(1 - f.pl))
    }
    this.darts.push({ a, pl: f.pl })
    sfx('hit')
    buzz(10)
    const p = this.tip(f.pl)
    this.spark(p.x, p.y, 0.4)
    // Every few darts the log changes speed, sometimes direction.
    if (this.darts.length % 3 === 0) this.speed = (1.6 + this.darts.length * 0.12) * (Math.random() < 0.35 ? -1 : 1) * Math.sign(this.speed)
    this.turn = 1 - f.pl
  }

  tip(pl) { return { x: this.w / 2, y: this.midY + (pl ? -1 : 1) * this.R } }

  drawDart(ctx, x, y, angle, pl) {
    const dx = Math.cos(angle), dy = Math.sin(angle)
    seg(ctx, x, y, x + dx * LEN, y + dy * LEN, C.ink, 7)
    seg(ctx, x, y, x + dx * LEN, y + dy * LEN, '#D7DCE2', 3)
    disc(ctx, x + dx * LEN, y + dy * LEN, 6, PLAYER_COLOR[pl], 2)
  }

  draw(ctx) {
    const cx = this.w / 2, cy = this.midY, R = this.R
    for (const d of this.darts) {
      const a = d.a + this.spin
      this.drawDart(ctx, cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6), a, d.pl)
    }
    // The log end: rings of wood turning with the spin.
    for (let k = 0; k < 24; k++) { const u = this.spin + k * 0.2618; disc(ctx, cx + Math.cos(u) * (R - 1), cy + Math.sin(u) * (R - 1), 8, '#7A4A2A', 3.5, false) }
    disc(ctx, cx, cy, R - 1, '#C98B4F', 4, false)
    for (const k of [0.75, 0.5, 0.25]) {
      circle(ctx, cx, cy, R * k)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#A8632F'
      ctx.stroke()
    }
    const m = this.spin
    seg(ctx, cx + Math.cos(m) * R * 0.2, cy + Math.sin(m) * R * 0.2, cx + Math.cos(m) * R * 0.7, cy + Math.sin(m) * R * 0.7, '#8A5230', 4)
    // The heart of the log has a face that turns with it.
    blob(ctx, cx, cy, R * 0.3, '#E5B073', { angle: this.spin, mood: this.flying ? 'wow' : this.bounce ? 'sad' : 'happy' })
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2 - 46, 78, pl, () => runner(ctx, 0, 0, 18, PLAYER_COLOR[pl], { stride: 0.5, look: { x: 46, y: -200 }, mood: !this.over && this.turn === pl ? 'happy' : 'wow' }))
    const f = this.flying
    if (f) {
      const k = Math.min(1, (this.time - f.t0) / FLY), from = this.sp(this.W / 2, 70, f.pl), to = this.tip(f.pl)
      this.drawDart(ctx, from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, f.pl ? -Math.PI / 2 : Math.PI / 2, f.pl)
    }
    const b = this.bounce
    if (b) {
      const k = Math.min(1, (this.time - b.t0) / 0.6), p = this.tip(b.pl)
      this.drawDart(ctx, p.x + k * 60, p.y + (b.pl ? -1 : 1) * k * 120, (b.pl ? -1 : 1) * Math.PI / 2 + k * 6, b.pl)
    }
    if (!this.flying && !this.over) {
      const p = this.sp(this.W / 2, 70, this.turn)
      this.drawDart(ctx, p.x, p.y, this.turn ? -Math.PI / 2 : Math.PI / 2, this.turn)
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, `Tap to throw · ${this.darts.length} in the log`)
  }
}

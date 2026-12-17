// Dunk Tank: you sit over a tank of water, the other player throws at the target beside you. Tap your side to throw
// from where you tap; the target slides back and forth. Hit it and they splash down. First to three dunks wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, TARGET = 30, BALL = 10, COOL = 1.1
const FLY = 0.6, SEAT = 60, AIM = 170

/** True when a ball at local x `x` (thrower's side) hits a target at `t` (the other side's local x). */
export const hits = (x, t, W) => Math.abs(W - x - t) < TARGET + BALL

export class DunkTank extends Scene {
  get hint() { return 'Tap your side to throw from there · hit the target next to them to dunk them' }

  build() {
    this.score = [0, 0]
    this.ready = [0, 0]
    this.balls = []
    this.wet = [-9, -9]
    this.phase = PLAYERS.map(() => Math.random() * 6)
  }

  /** The target beside each player, sliding faster as the game goes on. */
  target(pl) { return this.W / 2 + Math.sin(this.time * (1.1 + 0.25 * this.score[1 - pl]) + this.phase[pl]) * (this.W / 2 - 50) }

  drawStatic(ctx) { this.ground(ctx, 'pool') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.ready[pl]) return
    const l = this.lp(x, y, pl)
    this.ready[pl] = this.time + COOL
    this.balls.push({ pl, x: l.x, y: l.y, t0: this.time })
    sfx('shoot')
    buzz(6)
  }

  tick() {
    for (const b of this.balls.filter(b => this.time - b.t0 >= FLY)) {
      this.balls.splice(this.balls.indexOf(b), 1)
      const them = 1 - b.pl
      if (!hits(b.x, this.target(them), this.W) || this.over) continue
      this.score[b.pl]++
      this.wet[them] = this.time
      const p = this.sp(this.W / 2, SEAT, them)
      this.puff(p.x, p.y, '#7CC4F0', 18, 12)
      sfx('splash')
      buzz(30)
      this.pop('Dunked!', { players: PLAYERS, size: 34, color: PLAYER_COLOR[b.pl], hold: 0.3 })
      if (this.score[b.pl] >= GOAL) this.finish(b.pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), wet = this.time - this.wet[pl] < 1.2
      // The tank, the seat and the player on it (or in the water).
      const tank = this.sp(this.W / 2, 40, pl)
      box(ctx, tank.x - 70, tank.y - 34, 140, 68, 'rgba(124,196,240,0.75)', { stroke: C.ink, line: 4, r: 12 })
      this.facing(ctx, this.W / 2, 40, pl, () => {
        // Water up to the waist of the tank, waves on it, and the seat that tips.
        box(ctx, -66, wet ? -20 : -6, 132, wet ? 50 : 36, '#4FA8F0', { r: 9 })
        for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-55 + k * 22, (wet ? -20 : -6) + Math.sin(this.time * (wet ? 12 : 3) + k) * 2, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 4; ctx.strokeStyle = C.white; ctx.stroke() }
        for (const side of [-1, 1]) box(ctx, side * 70 - 6, -58, 12, 94, '#8A8FA6', { stroke: C.ink, line: 3, r: 5 })
        ctx.save()
        ctx.translate(-64, -14)
        ctx.rotate(wet ? 0.9 : 0)
        box(ctx, 0, -4, 128 * (wet ? 0.5 : 1), 9, '#C98A4A', { stroke: C.ink, line: 3, r: 4 })
        ctx.restore()
        if (wet) for (let k = 0; k < 7; k++) { const u = this.time - this.wet[pl], x = (k - 3) * 22 * u * 1.6, y = -20 - 90 * u + 120 * u * u; disc(ctx, x + (k - 3) * 8, y, 6, '#BFE6FF', 2.5, false) }
      })
      const me = this.sp(this.W / 2, wet ? 36 : SEAT + 14, pl)
      blob(ctx, me.x, me.y, 26, PLAYER_COLOR[pl], { angle: a, mood: wet ? 'sad' : 'happy' })
      const t = this.sp(this.target(pl), AIM, pl), r0 = this.sp(24, AIM, pl), r1 = this.sp(this.W - 24, AIM, pl)
      for (const [w, col] of [[13, C.ink], [7, '#C9CDD8']]) seg(ctx, r0.x, r0.y, r1.x, r1.y, col, w)
      disc(ctx, t.x, t.y, TARGET, '#FFFFFF', 4)
      disc(ctx, t.x, t.y, TARGET * 0.62, '#FF5A6B', 0)
      disc(ctx, t.x, t.y, TARGET * 0.28, '#FFFFFF', 0)
      if (wet) for (let k = 0; k < 8; k++) seg(ctx, t.x + Math.cos(k * 0.785) * 36, t.y + Math.sin(k * 0.785) * 36, t.x + Math.cos(k * 0.785) * 48, t.y + Math.sin(k * 0.785) * 48, C.yellow, 5)
      const s = this.sp(30, 100, pl)
      label(ctx, `${this.score[pl]}`, s.x, s.y, 26, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    for (const b of this.balls) {
      const k = Math.min(1, (this.time - b.t0) / FLY)
      const from = this.sp(b.x, b.y, b.pl), to = this.sp(this.W - b.x, AIM, 1 - b.pl)
      disc(ctx, from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, BALL * (1 + Math.sin(k * Math.PI) * 0.6), '#FFC93D', 3)
    }
  }
}

// Fly Snack: two frogs, one at each end, and a cloud of flies buzzing between them. Tap where you want your tongue to
// go: it shoots out and grabs the first fly it touches. Golden flies are worth three; a wasp stings and stuns you.
// First to fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, seg } from '../draw.js'

const GOAL = 15, REACH = 1.35, OUT = 0.16, BACK = 0.14, STUN = 1, FLIES = 7

export class FlySnack extends Scene {
  get hint() { return 'Tap to shoot your tongue · grab flies, not wasps' }

  build() {
    this.score = [0, 0]
    this.frogs = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, 46, pl), tongue: null, stun: -9 }))
    this.bugs = []
    for (let k = 0; k < FLIES; k++) this.spawn()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 46, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.scale(1, 0.62)
      disc(ctx, 0, 0, 52, '#6CB54A', 4)
      ctx.restore()
    }
  }

  /** A new bug somewhere in the middle band: mostly flies, a few golden ones and wasps. */
  spawn() {
    const roll = Math.random(), f = this.field
    this.bugs.push({
      kind: roll < 0.12 ? 'gold' : roll < 0.3 ? 'wasp' : 'fly',
      x: f.x + 30 + Math.random() * (f.w - 60), y: this.midY + (Math.random() - 0.5) * this.H * 1.1,
      a: Math.random() * 7, v: 60 + Math.random() * 60, ph: Math.random() * 7,
    })
  }

  touchDown(id, x, y, pl) {
    const f = this.frogs[pl]
    if (!this.live || f.tongue || this.time - f.stun < STUN) return
    const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1
    // The tongue goes the full reach in the direction tapped, so it can cross into the other half.
    f.tongue = { dx: dx / d, dy: dy / d, len: this.H * REACH, t0: this.time, got: null }
    sfx('shoot')
  }

  tip(f) {
    const tg = f.tongue, e = this.time - tg.t0, k = e < OUT ? e / OUT : Math.max(0, 1 - (e - OUT) / BACK)
    const len = tg.got ? tg.hold * Math.max(0, 1 - (this.time - tg.gotAt) / BACK) : tg.len * k
    return { x: f.x + tg.dx * len, y: f.y + tg.dy * len, len }
  }

  tick(dt) {
    const f0 = this.field, t = this.time
    for (const b of this.bugs) {
      if (b.held) continue
      b.a += (Math.sin(t * 2 + b.ph) + (Math.random() - 0.5) * 2) * dt * 2.5
      b.x += Math.cos(b.a) * b.v * dt
      b.y += Math.sin(b.a) * b.v * dt
      if (b.x < f0.x + 20 || b.x > f0.x + f0.w - 20) b.a = Math.PI - b.a
      if (Math.abs(b.y - this.midY) > this.H * 0.62) b.a = -b.a
      b.x = Math.max(f0.x + 20, Math.min(f0.x + f0.w - 20, b.x))
      b.y = Math.max(this.midY - this.H * 0.62, Math.min(this.midY + this.H * 0.62, b.y))
    }
    for (const pl of PLAYERS) {
      const f = this.frogs[pl], tg = f.tongue
      if (!tg) continue
      const e = t - tg.t0, p = this.tip(f)
      if (!tg.got && e < OUT) {
        // The tip moves ~60 px a frame, so test the whole tongue, not just the tip; the nearest bug sticks.
        const along = b => (b.x - f.x) * tg.dx + (b.y - f.y) * tg.dy
        const hit = this.bugs
          .filter(b => !b.held && along(b) > 0 && along(b) <= p.len + 22 && Math.abs((b.y - f.y) * tg.dx - (b.x - f.x) * tg.dy) < 22)
          .sort((a, b) => along(a) - along(b))[0]
        if (hit) {
          tg.got = hit
          tg.gotAt = t
          tg.hold = Math.min(p.len, along(hit))
          hit.held = true
          if (hit.kind === 'wasp') {
            f.stun = t
            this.score[pl] = Math.max(0, this.score[pl] - 2)
            this.pop('Ouch! -2', { players: [pl], size: 30, color: '#FF5A6B', at: { x: this.W / 2, y: this.H * 0.6 }, hold: 0.3 })
            this.shake(4)
            sfx('splat')
            buzz(30)
          } else sfx('pop')
        }
      }
      if (tg.got) {
        tg.got.x = p.x
        tg.got.y = p.y
        if (p.len <= 1) this.swallow(pl)
      } else if (e > OUT + BACK) f.tongue = null
    }
  }

  swallow(pl) {
    const f = this.frogs[pl], b = f.tongue.got
    f.tongue = null
    this.bugs = this.bugs.filter(o => o !== b)
    this.spawn()
    if (b.kind === 'wasp') return
    const gain = b.kind === 'gold' ? 3 : 1
    this.score[pl] += gain
    this.confetti(f.x, f.y, [PLAYER_COLOR[pl], C.yellow, C.white], gain === 3 ? 20 : 8)
    buzz(10)
    if (this.score[pl] >= GOAL) this.finish(pl)
  }

  draw(ctx) {
    const t = this.time
    for (const b of this.bugs) {
      const wing = Math.sin(t * 50 + b.ph) * 3
      for (const s of [-1, 1]) {
        circle(ctx, b.x + s * 7, b.y - 5 + wing * 0.3, 7 + wing * 0.4)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
      }
      if (b.kind === 'wasp') {
        disc(ctx, b.x, b.y, 11, C.yellow, 3, false)
        seg(ctx, b.x - 3, b.y - 10, b.x - 3, b.y + 10, C.ink, 3)
        seg(ctx, b.x + 4, b.y - 9, b.x + 4, b.y + 9, C.ink, 3)
      } else disc(ctx, b.x, b.y, b.kind === 'gold' ? 11 : 9, b.kind === 'gold' ? '#FFB830' : '#4A4060', 2.5, false)
      for (const e of [-1, 1]) disc(ctx, b.x + e * 4, b.y - 3, 3, C.white, 0, false), disc(ctx, b.x + e * 4, b.y - 3, 1.4, C.ink, 0, false)
    }
    for (const pl of PLAYERS) {
      const f = this.frogs[pl]
      if (f.tongue) {
        const p = this.tip(f)
        seg(ctx, f.x, f.y, p.x, p.y, C.ink, 13)
        seg(ctx, f.x, f.y, p.x, p.y, '#FF7FA8', 8)
        disc(ctx, p.x, p.y, 8, '#FF7FA8', 3, false)
      }
      const stunned = t - f.stun < STUN
      this.facing(ctx, this.W / 2, 46, pl, () => {
        // Folded legs at its sides.
        for (const e of [-1, 1]) box(ctx, e * 32 - 13, 2, 26, 20, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 10 })
      })
      blob(ctx, f.x, f.y, 30, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: stunned ? 'sad' : 'happy', blink: stunned || t % 3 > 2.88, look: this.bugs[0] })
      // Eyes that bulge on top of its head.
      this.facing(ctx, this.W / 2, 46, pl, () => { for (const e of [-1, 1]) disc(ctx, e * 17, -26, 10, PLAYER_COLOR[pl], 3.5, false), disc(ctx, e * 17, -27, 6, C.white, 0, false), disc(ctx, e * 17, -28, 3, C.ink, 0, false) })
    }
    this.drawScore(ctx, this.score, 30, 20, this.W - 44)
  }
}

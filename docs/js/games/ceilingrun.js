// Ceiling Run: you run by yourself; tap and you drop to the ceiling, tap again and you are back on the floor. Thorns grow on
// both, and they come faster and faster. The same thorns for both. The last one running takes the round; first to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const GOAL = 3, FLOOR = 84, ROOF = 330, R = 17, FLIP = 820, WIDE = 34, HIGH = 88
const AT = 78

/** Speed after t seconds. */
export const speed = t => 165 + t * 13

/** Room after a thorn. After three quarters of a minute it is too little to get clear of the next one, so every round ends. */
export const room = (t, random = Math.random) => speed(t) * (Math.max(0.02, 0.55 - t * 0.012) + 0.7 * random() * Math.max(0, 1 - t / 40)) + WIDE

/** Whether a runner at height y touches a thorn whose left edge is at x. */
export const hits = (y, thorn) => thorn.x < AT + R - 5 && thorn.x + WIDE > AT - R + 5 && (thorn.up ? y + R > ROOF - HIGH + 6 : y - R < FLOOR + HIGH - 6)

export class CeilingRun extends Scene {
  get hint() { return 'Tap to change between floor and ceiling · mind the thorns · first to three rounds' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.t0 = this.time
    this.thorns = [{ x: this.W + 120, up: false }]
    this.gone = 0
    this.p = PLAYERS.map(() => ({ up: false, y: FLOOR + R, out: false }))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.hold || me.out) return
    me.up = !me.up
    sfx('tap')
    buzz(5)
  }

  tick(dt) {
    if (this.hold) return
    const t = this.time - this.t0, go = speed(t) * dt
    this.gone += go
    for (const th of this.thorns) th.x -= go
    this.thorns = this.thorns.filter(th => th.x > -this.field.x - WIDE - 8)
    const last = this.thorns.at(-1)
    if (!last || last.x < this.W + 90) this.thorns.push({ x: (last?.x ?? this.W) + room(t), up: Math.random() < (last?.up ? 0.3 : 0.7) })
    for (const pl of PLAYERS) {
      const me = this.p[pl], to = me.up ? ROOF - R : FLOOR + R
      me.y += Math.max(-FLIP * dt, Math.min(FLIP * dt, to - me.y))
      if (!this.thorns.some(th => hits(me.y, th))) continue
      me.out = true
      const p = this.sp(AT, me.y, pl)
      this.puff(p.x, p.y, C.cream, 16, 9)
      sfx('splat')
      buzz(30)
    }
    if (!this.p.some(me => me.out)) return
    this.hold = true
    const won = this.p[0].out && this.p[1].out ? null : this.p[0].out ? 1 : 0
    if (won === null) this.pop('Both out!', { size: 34, hold: 0.4 })
    else {
      this.score[won]++
      this.pop('Still running!', { players: [won], size: 34, color: PLAYER_COLOR[won], hold: 0.4 })
      if (this.score[won] >= GOAL) return this.after(0.8, () => this.finish(won))
    }
    this.after(1.6, () => {
      this.hold = false
      this.next()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      this.local(ctx, pl, () => {
        // The castle gallery going by: stones and lit windows further off than the floor, so they pass more slowly.
        const far = this.gone * 0.35, tall = ROOF - FLOOR, left = -this.field.x - 6, wide = this.w + 12, right = left + wide
        box(ctx, left, FLOOR, wide, tall, '#3B3166')
        ctx.save()
        ctx.beginPath()
        ctx.rect(left, FLOOR, wide, tall)
        ctx.clip()
        for (let r = 0; r * 26 < tall; r++) for (let x = -120 - (far % 60) + (r % 2) * 30; x < right; x += 60) box(ctx, x + 2, FLOOR + r * 26 + 2, 56, 22, (r + Math.round((x + far) / 30)) % 5 ? '#443976' : '#4D4186', { r: 5 })
        for (let x = -40 - (far % 170); x < right + 40; x += 170) {
          const y = FLOOR + tall / 2, glow = 0.16 + Math.sin(this.time * 7 + x + far) * 0.04
          disc(ctx, x, y, 44, `rgba(255,205,96,${glow})`, 0, false)
          box(ctx, x - 13, y - 21, 26, 42, '#FFD873', { stroke: C.ink, line: 4, r: 13 })
          seg(ctx, x, y - 19, x, y + 19, C.ink, 3)
          seg(ctx, x - 11, y, x + 11, y, C.ink, 3)
        }
        ctx.restore()
        for (const y of [FLOOR - 14, ROOF]) box(ctx, left, y, wide, 14, '#6B5BA8', { stroke: C.ink, line: 4, r: 5 })
        for (let x = -40 - (this.gone % 40); x < right; x += 40) for (const y of [FLOOR - 10, ROOF + 4]) box(ctx, x, y, 4, 6, '#A99BE0')
        for (const th of this.thorns) {
          const base = th.up ? ROOF : FLOOR, s = th.up ? -1 : 1
          ctx.beginPath()
          ctx.moveTo(th.x, base)
          ctx.lineTo(th.x + WIDE / 2, base + s * HIGH)
          ctx.lineTo(th.x + WIDE, base)
          ctx.closePath()
          ctx.fillStyle = '#57C84D'
          ctx.fill()
          ctx.lineWidth = 4
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          // Smaller thorns at its foot, and a light side.
          for (const dx of [2, WIDE - 12]) {
            ctx.beginPath()
            ctx.moveTo(th.x + dx - 5, base)
            ctx.lineTo(th.x + dx + 5, base + s * HIGH * 0.34)
            ctx.lineTo(th.x + dx + 15, base)
            ctx.closePath()
            ctx.fillStyle = '#3FA53B'
            ctx.fill()
            ctx.lineWidth = 3
            ctx.stroke()
          }
          seg(ctx, th.x + WIDE / 2 - 3, base + s * HIGH * 0.78, th.x + WIDE / 2 - 7, base + s * HIGH * 0.48, 'rgba(255,255,255,0.55)', 3.5)
        }
      })
      const p = this.sp(AT, me.y, pl)
      if (!me.out) runner(ctx, p.x, p.y, R - 2, PLAYER_COLOR[pl], { angle: a + Math.PI * Math.max(0, Math.min(1, (me.y - FLOOR - R) / (ROOF - FLOOR - 2 * R))), stride: this.gone * 0.08 })
      const t = this.sp(this.W / 2, 44, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}

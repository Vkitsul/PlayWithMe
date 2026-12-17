// Sandcastle: hold to drip wet sand onto your tower and it grows. The wetter it gets, the darker it looks; too wet and
// it slumps. Let it dry a moment between drips. Tallest tower after 30 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'

export const TIME = 30, GROW = 22, SOAK = 0.55, DRY = 0.3, SLUMP = 0.6, BASE = 60

/** Height and wetness after dt seconds, dripping or not. */
export function drip(h, wet, dripping, dt) {
  if (!dripping) return [h, Math.max(0, wet - DRY * dt), false]
  h += GROW * dt
  wet += SOAK * dt
  return wet > 1 ? [h * SLUMP, 0.35, true] : [h, wet, false]
}

export class Sandcastle extends Scene {
  get hint() { return 'Hold to drip sand · the darker the sand, the wetter · too wet and it slumps · tallest in 30 s' }

  build() {
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ h: 0, wet: 0, id: null }))
  }

  begin() { this.end = this.time + TIME }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null) me.id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      let slumped
      ;[me.h, me.wet, slumped] = drip(me.h, me.wet, me.id !== null, dt)
      if (slumped) {
        sfx('splat')
        buzz(30)
        this.pop('Slump!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.3 })
      }
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(p => Math.round(p.h))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, -0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], shade = Math.round(235 - me.wet * 130), col = `rgb(${shade},${Math.round(shade * 0.8)},${Math.round(shade * 0.5)})`
      const top = -BASE - me.h, shake = me.wet > SLUMP * 0.75 ? Math.sin(this.time * 40) * 1.5 : 0
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      // A heap of dry sand to build on.
      ctx.beginPath()
      ctx.ellipse(0, -BASE + 4, 112, 17, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#F6D58E'
      ctx.fill()
      ctx.stroke()
      // A lumpy tower: a wide foot narrowing to battlements, a door and windows as it grows.
      const steps = 14, edge = side => Array.from({ length: steps + 1 }, (_, k) => [side * (66 - (40 * k) / steps + Math.sin(k * 2.4 + side) * 4) + (shake * k) / steps, -BASE - (me.h * k) / steps])
      ctx.beginPath()
      for (const [x, y] of edge(-1)) ctx.lineTo(x, y)
      for (const x of [-26, -14, -14, -5, -5, 5, 5, 14, 14, 26]) ctx.lineTo(x + shake, top - (Math.abs(x) === 5 || Math.abs(x) === 14 ? 0 : 9))
      for (const [x, y] of edge(1).reverse()) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = col
      ctx.fill()
      ctx.stroke()
      if (me.h > 34) box(ctx, -11, -BASE - 26, 22, 28, '#6B4A35', { stroke: C.ink, line: 3, r: 9 })
      for (let y = 62; y < me.h - 14; y += 44) for (const x of [-13, 13]) box(ctx, x - 5, -BASE - y - 7, 10, 14, '#6B4A35', { r: 5 })
      const pole = top - 34 + shake
      seg(ctx, shake, top, shake, pole, C.ink, 4)
      ctx.beginPath()
      ctx.moveTo(shake, pole)
      ctx.lineTo(shake + 24, pole + 7 + Math.sin(this.time * 6) * 2)
      ctx.lineTo(shake, pole + 15)
      ctx.closePath()
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
      if (me.id !== null) for (let i = 0; i < 4; i++) {
        circle(ctx, (i % 2 ? 1 : -1) * (4 + i * 3), top - 12 - ((i * 15 + 60 - ((this.time * 130) % 60)) % 60), 5)
        ctx.fillStyle = col
        ctx.fill()
        ctx.stroke()
      }
      // How high the other castle stands.
      const y = -BASE - them.h
      for (let x = -150; x < -80; x += 14) seg(ctx, x, y, x + 6, y, PLAYER_COLOR[1 - pl], 4)
      label(ctx, 'them', -114, y - 12, 13)
      // How wet the sand is: in the red it will slump.
      const gauge = 130, wet = Math.min(1, me.wet / SLUMP)
      box(ctx, 132, -BASE - gauge, 22, gauge, C.cream, { stroke: C.ink, line: 4, r: 11 })
      box(ctx, 135, -BASE - gauge + 3, 16, gauge * 0.22, '#FF9AA5', { r: 8 })
      box(ctx, 135, -BASE - 3 - (gauge - 6) * wet, 16, (gauge - 6) * wet, wet > 0.78 ? '#E0364F' : '#4FB4FF', { r: 8 })
      label(ctx, 'wet', 143, -BASE - gauge - 13, 14)
      const left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `${Math.round(me.h)} cm · them ${Math.round(them.h)} cm · ${Math.ceil(left)} s`, 0, -22, 16)
    })
  }
}

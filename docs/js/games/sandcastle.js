// Sandcastle: hold to drip wet sand onto your tower and it grows. The wetter it gets, the darker it looks; too wet and
// it slumps. Let it dry a moment between drips. Tallest tower after 30 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ h: 0, wet: 0, id: null, top: 0, topV: 0, bits: [] }))
  }

  begin() { this.end = this.time + TIME }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      // The seaside: sky with clouds and a sail far off, the sea, and the foam where it meets the beach.
      const left = -this.field.x - 6, wide = this.w + 12, sea = -BASE - 74
      box(ctx, left, -this.H, wide, this.H + sea, '#A9DDF7')
      for (const [u, v] of [[0.14, 0.78], [0.55, 0.88], [0.86, 0.7]]) for (const [a, b, r] of [[-17, 3, 11], [0, -5, 16], [18, 3, 12], [0, 6, 10]]) disc(ctx, this.W * u + a, -this.H * v + b, r, '#FFFFFF', 0, false)
      box(ctx, left, sea, wide, 58, '#3FA7E0')
      box(ctx, left, sea, wide, 5, '#7CC8EE')
      for (let k = 0; k < 14; k++) seg(ctx, left + 10 + ((k * 89) % wide), sea + 14 + ((k * 17) % 32), left + 26 + ((k * 89) % wide), sea + 14 + ((k * 17) % 32), 'rgba(255,255,255,0.5)', 3)
      const x = this.W * 0.2
      for (const [side, col] of [[-1, '#FFFFFF'], [1, '#FF8FA8']]) {
        ctx.beginPath()
        for (const [a, b] of [[side * 2, -30], [side * 2, -4], [side * 15, -4]]) ctx.lineTo(x + a, sea + 6 + b)
        ctx.closePath()
        ctx.fillStyle = col
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      seg(ctx, x - 13, sea + 6, x + 13, sea + 6, C.ink, 8)
      for (let u = left; u < left + wide; u += 22) disc(ctx, u, sea + 58, 13, '#FFFFFF', 0, false)
      for (let u = left; u < left + wide; u += 22) disc(ctx, u + 9, sea + 66, 14, '#F8DFA6', 0, false)
      box(ctx, left, sea + 64, wide, 24, '#F8DFA6')
    })
  }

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
      const was = me.h
      // The tower as it is seen settles on a spring, so a slump really sinks and wobbles.
      me.topV += ((me.h - me.top) * 170 - me.topV * 11) * dt
      me.top = Math.max(0, me.top + me.topV * dt)
      for (const b of me.bits) { b.vy -= 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 0 && b.vy < 0) (b.y = 0), (b.vy *= -0.2), (b.vx *= 0.4) }
      me.bits = me.bits.filter(b => this.time - b.t < 1.6)
      ;[me.h, me.wet, slumped] = drip(me.h, me.wet, me.id !== null, dt)
      if (slumped) {
        for (let k = 0; k < 22; k++) { const s = Math.random() < 0.5 ? -1 : 1, y = was * (0.4 + Math.random() * 0.6); me.bits.push({ x: s * (20 + Math.random() * 24), y, vx: s * (30 + Math.random() * 110), vy: Math.random() * 90, r: 3 + Math.random() * 6, t: this.time }) }
        this.shake(4)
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
    for (const pl of this.halves(ctx)) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], shade = Math.round(235 - me.wet * 130), col = `rgb(${shade},${Math.round(shade * 0.8)},${Math.round(shade * 0.5)})`
      const high = me.top, top = -BASE - high, shake = me.wet > SLUMP * 0.75 ? Math.sin(this.time * 40) * 1.5 : 0
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      // A heap of dry sand to build on.
      ctx.beginPath()
      ctx.ellipse(0, -BASE + 4, 112, 17, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#F6D58E'
      ctx.fill()
      ctx.stroke()
      // A lumpy tower: a wide foot narrowing to battlements, a door and windows as it grows.
      const steps = 14, edge = side => Array.from({ length: steps + 1 }, (_, k) => [side * (66 - (40 * k) / steps + Math.sin(k * 2.4 + side) * 4) + (shake * k) / steps, -BASE - (high * k) / steps])
      ctx.beginPath()
      for (const [x, y] of edge(-1)) ctx.lineTo(x, y)
      for (const x of [-26, -14, -14, -5, -5, 5, 5, 14, 14, 26]) ctx.lineTo(x + shake, top - (Math.abs(x) === 5 || Math.abs(x) === 14 ? 0 : 9))
      for (const [x, y] of edge(1).reverse()) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = col
      ctx.fill()
      ctx.stroke()
      // Light from the left, shade on the right, and coarse grains all over.
      ctx.save()
      ctx.clip()
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.fillRect(-90, top - 20, 62, high + 40)
      ctx.fillStyle = 'rgba(90,50,20,0.16)'
      ctx.fillRect(22, top - 20, 70, high + 40)
      for (let k = 0; k < 90; k++) disc(ctx, ((k * 47) % 130) - 65, -BASE - ((k * 31) % 260), 1.6, k % 3 ? 'rgba(90,50,20,0.28)' : 'rgba(255,255,255,0.45)', 0, false)
      for (let y = 40; y < high; y += 44) seg(ctx, -70, -BASE - y, 70, -BASE - y, 'rgba(90,50,20,0.2)', 3)
      ctx.restore()
      if (high > 34) box(ctx, -11, -BASE - 26, 22, 28, '#6B4A35', { stroke: C.ink, line: 3, r: 9 })
      for (let y = 62; y < high - 14; y += 44) for (const x of [-13, 13]) box(ctx, x - 5, -BASE - y - 7, 10, 14, '#6B4A35', { r: 5 })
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
      for (const b of me.bits) { ctx.globalAlpha = Math.min(1, (1.6 - this.time + b.t) * 2); disc(ctx, b.x, -BASE - b.y, b.r, '#C99F5C', 2.5, false); ctx.globalAlpha = 1 }
      // The builder looks up at it, spade in hand.
      seg(ctx, 116, -BASE - 26, 116, -BASE + 6, C.ink, 6)
      seg(ctx, 116, -BASE - 26, 116, -BASE + 6, '#C98A4B', 2.5)
      box(ctx, 109, -BASE + 2, 14, 13, '#FF7A6B', { stroke: C.ink, line: 3, r: 4 })
      blob(ctx, 98, -BASE - 8, 14, PLAYER_COLOR[pl], { mood: me.wet > SLUMP * 0.75 || me.bits.length ? 'wow' : 'happy', look: { x: 0, y: top } })
      // How high the other castle stands.
      const y = -BASE - them.top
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

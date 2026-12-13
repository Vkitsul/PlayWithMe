// Planet Shield: stones rain down on your planet from everywhere. Turn the shield to meet each of them. They come quicker and
// quicker, and five that get through are too many. The same stones for both; whoever holds out longer wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label } from '../draw.js'

export const LIVES = 5, HALF = 0.58
const X = 189, Y = 214, PLANET = 40, SHIELD = 76, FAR = 190, TURN = 10

/** The short way round from one angle to another. */
export const turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** Stones: when each appears, from which side, and how fast it flies. */
export function stones(n, random = Math.random) {
  const all = []
  for (let i = 0, t = 0.2, a = random() * 6.28; i < n; i++) {
    t += Math.max(0.2, 1.1 - i * 0.015)
    a += (random() - 0.5) * 5
    all.push({ t, a, v: 85 + i * 2.6 })
  }
  return all
}

export class PlanetShield extends Scene {
  get hint() { return 'Slide round your planet to turn the shield · let no more than four stones through · hold out longer than them' }

  build() {
    this.t = 0
    this.all = stones(400)
    this.p = PLAYERS.map(() => ({ a: Math.PI / 2, to: Math.PI / 2, lives: LIVES, met: new Set(), hit: -9, id: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }
  touchMove(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (this.p[pl].id === id && Math.hypot(l.x - X, l.y - Y) > 14) this.p[pl].to = Math.atan2(l.y - Y, l.x - X)
  }

  far(o) { return FAR - (this.t - o.t) * o.v }

  tick(dt) {
    this.t += dt
    for (const pl of PLAYERS) {
      const me = this.p[pl], by = turned(me.a, me.to)
      me.a += Math.max(-TURN * dt, Math.min(TURN * dt, by))
      this.all.forEach((o, i) => {
        if (o.t > this.t || me.met.has(i)) return
        const r = this.far(o), on = Math.abs(turned(me.a, o.a)) < HALF
        // The shield stops a stone while it is passing; behind it only the planet is left.
        if (r < SHIELD + 10 && r > SHIELD - 8 && on) {
          const p = this.sp(X + Math.cos(o.a) * SHIELD, Y + Math.sin(o.a) * SHIELD, pl)
          me.met.add(i)
          this.puff(p.x, p.y, '#BFE9FF')
          sfx('tap')
        } else if (r < PLANET + 4) {
          me.met.add(i)
          me.lives--
          me.hit = this.time
          sfx('splat')
          buzz(35)
        }
      })
    }
    const [a, b] = this.p.map(me => me.lives)
    if (Math.min(a, b) <= 0) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(X, Y, pl), t = this.sp(this.W / 2, 24, pl), hurt = this.time - me.hit < 0.3
      blob(ctx, c.x + (hurt ? Math.sin(this.time * 70) * 4 : 0), c.y, PLANET, hurt ? '#FF8A7A' : '#6CCB6F', { angle: a, mood: hurt ? 'sad' : 'happy' })
      for (const [w, col] of [[17, C.ink], [10, PLAYER_COLOR[pl]]]) {
        ctx.beginPath()
        // Local y grows upwards on the screen of the bottom player, so angles run the other way there.
        const m = Math.atan2(this.sp(X, Y + Math.sin(me.a), pl).y - c.y, this.sp(X + Math.cos(me.a), Y, pl).x - c.x)
        ctx.arc(c.x, c.y, SHIELD, m - HALF + 0.06, m + HALF - 0.06)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      this.all.forEach((o, i) => {
        const r = this.far(o)
        if (o.t > this.t || me.met.has(i) || r < PLANET) return
        const p = this.sp(X + Math.cos(o.a) * r, Y + Math.sin(o.a) * r, pl), q = this.sp(X + Math.cos(o.a) * (r + 15), Y + Math.sin(o.a) * (r + 15), pl)
        circle(ctx, q.x, q.y, 7)
        ctx.fillStyle = 'rgba(255,190,90,0.6)'
        ctx.fill()
        disc(ctx, p.x, p.y, 10, '#B98A6A', 4, false)
      })
      label(ctx, `${'♥'.repeat(me.lives) || '–'} · them ${this.p[1 - pl].lives}`, t.x, t.y, 19, { angle: a, fill: '#FF9DB0' })
    }
  }
}

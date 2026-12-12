// Planet Hop: your moon circles a planet. Tap to let go: it flies straight on, and if it comes close enough to the next
// planet it circles that one. Miss, and it drifts back to where it was. The same planets for both. First over ten hops.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const HOPS = 10, ORBIT = 36, CATCH = 46, TURN = 2.7, FLY = 270, BACK = 0.5
const COLORS = ['#FFB347', '#7BD88F', '#FF8FB1', '#8FC7FF', '#D7A6FF']

/** A chain of planets in a W by H half, each a good hop away from the one before. */
export function chain(W, H, random = Math.random) {
  const list = [{ x: W / 2, y: 120 }]
  while (list.length <= HOPS) {
    const p = { x: 56 + random() * (W - 112), y: 96 + random() * (H - 150) }, l = list.at(-1), d = Math.hypot(p.x - l.x, p.y - l.y)
    if (d > 130 && d < 230) list.push(p)
  }
  return list
}

/** The moon flying at vx, vy near planet c: which way round it goes once caught. */
export const spin = (m, c) => ((m.x - c.x) * m.vy - (m.y - c.y) * m.vx >= 0 ? 1 : -1)

export class PlanetHop extends Scene {
  get hint() { return 'Tap to let go of the planet and fly to the next · first over ten hops' }

  build() {
    this.chain = chain(this.W, this.H)
    this.p = PLAYERS.map(() => ({ n: 0, a: Math.PI / 2, dir: 1, fly: null, rest: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  moon(me) { const c = this.chain[me.n]; return me.fly ?? { x: c.x + Math.cos(me.a) * ORBIT, y: c.y + Math.sin(me.a) * ORBIT } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.fly || this.time < me.rest) return
    me.fly = { ...this.moon(me), vx: -Math.sin(me.a) * me.dir * FLY, vy: Math.cos(me.a) * me.dir * FLY }
    sfx('tap')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], m = me.fly
      if (!m) {
        me.a += me.dir * TURN * dt
        continue
      }
      m.x += m.vx * dt
      m.y += m.vy * dt
      const next = this.chain[me.n + 1], d = Math.hypot(m.x - next.x, m.y - next.y)
      if (d < CATCH) {
        Object.assign(me, { n: me.n + 1, a: Math.atan2(m.y - next.y, m.x - next.x), dir: spin(m, next), fly: null })
        sfx(`note${me.n % 4}`)
        buzz(10)
        if (me.n >= HOPS) return this.finish(pl)
      } else if (m.x < -10 || m.x > this.W + 10 || m.y < 30 || m.y > this.H - 4) {
        Object.assign(me, { fly: null, rest: this.time + BACK })
        sfx('thud')
        buzz(20)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const k of [me.n + 1, me.n]) {
        const c = this.chain[k]
        if (!c) continue
        const p = this.sp(c.x, c.y, pl)
        if (k > me.n) {
          ctx.globalAlpha = 0.3
          disc(ctx, p.x, p.y, CATCH, C.yellow, 0, false)
          ctx.globalAlpha = 1
        }
        disc(ctx, p.x, p.y, 20, COLORS[k % COLORS.length], 4)
      }
      const m = this.moon(me), q = this.sp(m.x, m.y, pl)
      ctx.globalAlpha = this.time < me.rest ? 0.4 : 1
      disc(ctx, q.x, q.y, 9, PLAYER_COLOR[pl], 3, false)
      ctx.globalAlpha = 1
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Hops ${me.n} of ${HOPS} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a, fill: C.white })
    }
  }
}

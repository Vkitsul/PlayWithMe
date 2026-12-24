// Planet Hop: your moon circles a planet. Tap to let go: it flies straight on, and if it comes close enough to the next
// planet it circles that one. Miss, and it drifts back to where it was. The same planets for both. First over ten hops.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label } from '../draw.js'

export const HOPS = 10, ORBIT = 36, CATCH = 46, TURN = 2.7, FLY = 270, BACK = 0.5, TUG = 520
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
    this.p = PLAYERS.map(() => ({ n: 0, a: Math.PI / 2, dir: 1, fly: null, rest: 0, far: ORBIT, trail: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  moon(me) { const c = this.chain[me.n]; return me.fly ?? { x: c.x + Math.cos(me.a) * me.far, y: c.y + Math.sin(me.a) * me.far } }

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
      me.trail.push(this.moon(me))
      me.trail = me.trail.slice(-26).map(q => ({ x: q.x, y: q.y }))
      if (!m) {
        me.a += me.dir * TURN * dt
        me.far += (ORBIT - me.far) * Math.min(1, dt * 6)
        continue
      }
      const next = this.chain[me.n + 1]
      // The next planet tugs at it once it is near, so a close pass bends round into its orbit.
      const near = Math.hypot(m.x - next.x, m.y - next.y)
      if (near < CATCH * 2.2) (m.vx += ((next.x - m.x) / near) * TUG * dt), (m.vy += ((next.y - m.y) / near) * TUG * dt)
      m.x += m.vx * dt
      m.y += m.vy * dt
      const d = Math.hypot(m.x - next.x, m.y - next.y)
      if (d < CATCH) {
        Object.assign(me, { n: me.n + 1, a: Math.atan2(m.y - next.y, m.x - next.x), dir: spin(m, next), fly: null, far: d })
        const s = this.sp(next.x, next.y, pl)
        this.spark(s.x, s.y, 1.2, C.yellow)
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
      const me = this.p[pl]
      for (const k of [me.n + 1, me.n]) {
        const c = this.chain[k]
        if (!c) continue
        const p = this.sp(c.x, c.y, pl), next = k > me.n
        if (next) {
          circle(ctx, p.x, p.y, CATCH + Math.sin(this.time * 5) * 2)
          ctx.fillStyle = 'rgba(255,214,90,0.18)'
          ctx.fill()
        }
        circle(ctx, p.x, p.y, next ? CATCH : ORBIT)
        ctx.setLineDash([6, 8])
        ctx.lineWidth = 2.5
        ctx.strokeStyle = next ? C.yellow : 'rgba(255,255,255,0.5)'
        ctx.stroke()
        ctx.setLineDash([])
        this.facing(ctx, c.x, c.y, pl, () => {
          const col = COLORS[k % COLORS.length]
          blob(ctx, 0, 0, 21, col, { mood: next ? 'wow' : 'happy' })
          if (k % 3 === 1) {
            // A ring in front of the planet only.
            ctx.beginPath()
            ctx.ellipse(0, 6, 33, 9, -0.2, -0.15, Math.PI + 0.15)
            for (const [col2, w] of [[C.ink, 9], [C.cream, 4.5]]) {
              ctx.lineWidth = w
              ctx.strokeStyle = col2
              ctx.stroke()
            }
          } else for (const [x, y, r] of k % 3 ? [[-11, -13, 3], [13, -11, 2.5], [10, 14, 3.5]] : [[-13, 12, 4], [12, -14, 3]]) disc(ctx, x, y, r, 'rgba(36,33,59,0.28)', 0, false)
        })
      }
      // The rocket points the way it goes, with a flame while it flies.
      me.trail.forEach((q, i) => {
        const s = this.sp(q.x, q.y, pl)
        ctx.globalAlpha = (i / me.trail.length) * 0.6
        disc(ctx, s.x, s.y, 1.5 + (i / me.trail.length) * 5, me.fly ? C.yellow : C.white, 0, false)
      })
      ctx.globalAlpha = 1
      const m = this.moon(me), vx = me.fly ? m.vx : -Math.sin(me.a) * me.dir, vy = me.fly ? m.vy : Math.cos(me.a) * me.dir
      ctx.globalAlpha = this.time < me.rest ? 0.4 : 1
      this.facing(ctx, m.x, m.y, pl, () => {
        ctx.rotate(Math.atan2(vx, vy))
        ctx.scale(1.25, 1.25)
        ctx.lineWidth = 2.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        const shape = (pts, fill) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke() }
        shape([[-5, 9], [0, (me.fly ? 25 : 14) + Math.sin(this.time * 40) * 3], [5, 9]], C.yellow)
        shape([[-6, 2], [-11, 12], [-4, 10]], C.white)
        shape([[6, 2], [11, 12], [4, 10]], C.white)
        ctx.beginPath()
        ctx.moveTo(0, -15)
        ctx.quadraticCurveTo(10, -4, 6, 10)
        ctx.lineTo(-6, 10)
        ctx.quadraticCurveTo(-10, -4, 0, -15)
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.stroke()
        disc(ctx, 0, -2, 3.5, '#BFE6FF', 2, false)
      })
      ctx.globalAlpha = 1
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Hops ${me.n} of ${HOPS} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: this.angle(pl), fill: C.white })
    }
  }
}

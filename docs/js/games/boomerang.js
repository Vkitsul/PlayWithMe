// Boomerang: it flies a round and comes back. Drag to the farthest point of the round and let go; whatever lies on the circle
// comes home with it. Two or three fruits in one throw are worth the thinking. The same fruit for both. First to fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, runner, seg } from '../draw.js'

export const GOAL = 15, MANY = 5, REACH = 330, FLY = 1.3, NEAR = 24
const HOME = { x: 189, y: 62 }, PAINT = ['#E0364F', '#FFD34D', '#FF8A3D', '#A86BF0', '#7BD88F']

/** Where it is after t (0 to 1) of a round whose farthest point lies at v from home. */
export const round = (v, t) => {
  const a = -2 * Math.PI * t, c = Math.cos(a), s = Math.sin(a), x = -v.x / 2, y = -v.y / 2
  return { x: HOME.x + v.x / 2 + x * c - y * s, y: HOME.y + v.y / 2 + x * s + y * c }
}

export class Boomerang extends Scene {
  get hint() { return 'Drag to the farthest point and let go, it flies a round and brings back the fruit on it · first to fifteen' }

  build() {
    this.fruit = []
    this.p = PLAYERS.map(() => ({ score: 0, n: 0, there: [], id: null, v: null, t: -1 }))
    for (const me of this.p) while (me.there.length < MANY) this.grow(me)
  }

  /** The next fruit, the same for both; a place too close to one that still hangs there is moved a little. */
  grow(me) {
    while (this.fruit.length <= me.n) this.fruit.push({ x: 40 + Math.random() * 298, y: 130 + Math.random() * 235, c: this.fruit.length % PAINT.length })
    const f = { ...this.fruit[me.n++], got: false }
    for (let k = 0; k < 20 && me.there.some(g => Math.hypot(g.x - f.x, g.y - f.y) < 46); k++) Object.assign(f, { x: 40 + ((f.x - 40 + 53) % 298), y: 130 + ((f.y - 130 + 31) % 235) })
    me.there.push(f)
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  aim(me, x, y, pl) {
    const l = this.lp(x, y, pl), v = { x: l.x - HOME.x, y: l.y - HOME.y }, d = Math.hypot(v.x, v.y)
    me.v = d < 60 || v.y < 0 ? null : { x: (v.x * Math.min(d, REACH)) / d, y: (v.y * Math.min(d, REACH)) / d }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.t >= 0) return
    me.id = id
    this.aim(me, x, y, pl)
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.aim(this.p[pl], x, y, pl) }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (!me.v || this.over) return (me.v = null)
    me.t = 0
    sfx('shoot')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.t < 0) continue
      me.t = Math.min(1, me.t + dt / FLY)
      const b = round(me.v, me.t)
      for (const f of me.there) if (!f.got && Math.hypot(f.x - b.x, f.y - b.y) < NEAR) (f.got = true, f.at = this.time, sfx('pop'), buzz(5))
      if (me.t < 1) continue
      const got = me.there.filter(f => f.got).length
      me.score += got
      me.there = me.there.filter(f => !f.got)
      while (me.there.length < MANY) this.grow(me)
      Object.assign(me, { t: -1, v: null })
      sfx(got ? 'go' : 'tick')
      if (got > 1) this.pop(`${got} at once!`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.1 })
    }
    const [a, b] = this.p.map(p => p.score)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  /** The boomerang: two painted wings round a bend. */
  boom(ctx, x, y, turn) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const [w, col, r] of [[16, C.ink, 20], [9, '#D9974F', 20]]) {
      ctx.beginPath()
      ctx.moveTo(-r, r * 0.6)
      ctx.quadraticCurveTo(0, -r * 0.9, r, r * 0.6)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
    }
    for (const s of [-1, 1]) seg(ctx, s * 19, 11, s * 14, 4, '#FF5A6B', 8)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], flying = me.t >= 0, b = flying ? round(me.v, me.t) : { x: HOME.x + 30, y: HOME.y + 10 }
      const fruit = (x, y, f, r) => {
        seg(ctx, x, y - r + 2, x + 2, y - r - 6, '#6B4A2B', 4)
        ctx.beginPath()
        ctx.ellipse(x + 9, y - r - 4, 8, 4.5, -0.4, 0, Math.PI * 2)
        ctx.fillStyle = '#5DBB63'
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, x, y, r, PAINT[f.c], 3.5)
      }
      // Each fruit grows on a cactus, which sways when it is plucked.
      if (this.live || this.over) for (const f of me.there) {
        const s = this.time - (f.at ?? -9), lean = Math.sin(s * 22) * Math.exp(-s * 4) * 0.35 + Math.sin(this.time * 1.5 + f.x) * 0.02
        ctx.save()
        ctx.translate(f.x, -f.y + 46)
        ctx.beginPath()
        ctx.ellipse(3, 0, 17, 5, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(120,60,20,0.28)'
        ctx.fill()
        ctx.rotate(lean)
        for (const [w, col] of [[17, C.ink], [10.5, '#5DA85A']]) {
          ctx.beginPath()
          ctx.moveTo(0, -2)
          ctx.lineTo(0, -28)
          const e = f.c % 2 ? 1 : -1
          ctx.moveTo(0, -10)
          ctx.quadraticCurveTo(e * 15, -9, e * 15, -21)
          ctx.lineCap = ctx.lineJoin = 'round'
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
        for (const y of [-7, -15, -23]) seg(ctx, -2.5, y, 2.5, y - 1, '#D9F2B4', 2)
        ctx.restore()
        if (f.got) continue
        fruit(f.x, -f.y + Math.sin(this.time * 2 + f.x) * 2, f, 15)
      }
      // While aiming only the farthest point shows, the round is for the eye to guess.
      if (me.v && !flying) {
        for (const k of [0.2, 0.4, 0.6, 0.8]) disc(ctx, HOME.x + me.v.x * k, -HOME.y - me.v.y * k, 4.5, C.white, 2, false)
        disc(ctx, HOME.x + me.v.x, -HOME.y - me.v.y, 13 + Math.sin(this.time * 8) * 2, 'rgba(255,201,61,0.5)', 4, false)
        disc(ctx, HOME.x + me.v.x, -HOME.y - me.v.y, 4, C.white, 2.5, false)
      }
      runner(ctx, HOME.x, -HOME.y, 25, PLAYER_COLOR[pl], { stride: me.id !== null ? 1.4 : 0, mood: 'happy', look: { x: b.x, y: -b.y } })
      if (flying) {
        // The ribbon of air behind it.
        for (let i = 14; i; i--) {
          const q = round(me.v, Math.max(0, me.t - i * 0.014)), r = round(me.v, Math.max(0, me.t - (i - 1) * 0.014))
          seg(ctx, q.x, -q.y, r.x, -r.y, `rgba(255,255,255,${0.62 - i * 0.042})`, 17 - i)
        }
        // What it picked comes back with it.
        me.there.filter(f => f.got).forEach((f, i) => {
          const q = round(me.v, Math.max(0, me.t - 0.05 * (i + 1)))
          fruit(q.x, -q.y, f, 10)
        })
      }
      this.boom(ctx, b.x, -b.y, flying ? this.time * 22 : 0.5)
      label(ctx, `You ${me.score} · them ${this.p[1 - pl].score} · first to ${GOAL}`, HOME.x, -20, 16)
    })
  }
}

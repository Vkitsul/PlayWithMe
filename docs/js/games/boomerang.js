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
      for (const f of me.there) if (!f.got && Math.hypot(f.x - b.x, f.y - b.y) < NEAR) (f.got = true, sfx('pop'), buzz(5))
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

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), h = this.sp(HOME.x, HOME.y, pl), b = me.t >= 0 ? round(me.v, me.t) : { x: HOME.x + 26, y: HOME.y + 12 }
      if (this.live || this.over) for (const f of me.there) if (!f.got) {
        const p = this.sp(f.x, f.y, pl), s = this.sp(f.x + 5, f.y + 19, pl), r = this.sp(f.x, f.y + 11, pl)
        seg(ctx, r.x, r.y, s.x, s.y, '#4E8A45', 5)
        disc(ctx, p.x, p.y, 14, PAINT[f.c], 4)
      }
      // While aiming only the farthest point shows, the round is for the eye to guess.
      if (me.v && me.t < 0) { const p = this.sp(HOME.x + me.v.x, HOME.y + me.v.y, pl); disc(ctx, p.x, p.y, 9, C.white, 4, false); for (const k of [0.25, 0.5, 0.75]) { const q = this.sp(HOME.x + me.v.x * k, HOME.y + me.v.y * k, pl); disc(ctx, q.x, q.y, 3.5, C.white, 0, false) } }
      runner(ctx, h.x, h.y, 24, PLAYER_COLOR[pl], { angle: a })
      const spin = me.t >= 0 ? this.time * 22 : 0.6, at = (t, d) => this.sp(b.x + Math.cos(spin + t) * d, b.y + Math.sin(spin + t) * d, pl), c = at(0, 0)
      for (const [w, col] of [[11, C.ink], [6, '#C98A4B']]) for (const t of [-0.9, 0.9]) { const q = at(t, 18); seg(ctx, c.x, c.y, q.x, q.y, col, w) }
      const t = this.sp(this.W / 2, 20, pl)
      label(ctx, `${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 18, { angle: a })
    }
  }
}

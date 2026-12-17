// Moon Shot: pull back and let your blob fly. The planets pull at it and bend its way; the star is behind them. Your last try stays
// as a dotted line. The same sky for both; first to the star gets the point. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const GOAL = 5, SPEED = 250
export const HOME = { x: 189, y: 104 }
const HIT = 20, PULL = 42000, COLORS = ['#FF9F6B', '#8BD3C7', '#C79BE8'], DT = 1 / 120

/** One small step. Gives 'star', 'crash', 'lost', or nothing while it still flies. */
export function fly(b, sky) {
  let ax = 0, ay = 0
  for (const p of sky.planets) {
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy)
    if (d < p.r + 8) return 'crash'
    ax += ((PULL * p.r) / d ** 3) * dx
    ay += ((PULL * p.r) / d ** 3) * dy
  }
  b.vx += ax * DT
  b.vy += ay * DT
  b.x += b.vx * DT
  b.y += b.vy * DT
  if (Math.hypot(b.x - sky.star.x, b.y - sky.star.y) < HIT) return 'star'
  return b.x < -50 || b.x > 428 || b.y < 20 || b.y > 440 ? 'lost' : null
}

export const shot = (a, power = 1) => ({ ...HOME, vx: Math.cos(a) * SPEED * power, vy: Math.sin(a) * SPEED * power })

export function outcome(b, sky) {
  for (let k = 0; k < 480; k++) { const o = fly(b, sky); if (o) return o }
  return 'lost'
}

/** Two or three planets and a star: aiming straight at it fails, but some shots at full pull get there. */
export function makeSky(random = Math.random) {
  for (;;) {
    const star = { x: 40 + random() * 298, y: 290 + random() * 85 }, planets = [], many = 2 + Math.floor(random() * 2)
    while (planets.length < many) {
      const p = { x: 45 + random() * 288, y: 175 + random() * 170, r: 19 + random() * 14 }
      if (planets.every(q => Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r + 34) && Math.hypot(p.x - star.x, p.y - star.y) > p.r + 42) planets.push(p)
      else if (random() < 0.05) break
    }
    const sky = { star, planets }, to = a => outcome(shot(a), sky) === 'star', hits = [...Array(90).keys()].filter(k => to((Math.PI * (k + 0.5)) / 90)).length
    if (planets.length === many && hits >= 3 && hits <= 9 && !to(Math.atan2(star.y - HOME.y, star.x - HOME.x))) return sky
  }
}

export class MoonShot extends Scene {
  get hint() { return 'Pull back and let go · planets bend your way · reach the star first · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.sky = makeSky()
    this.won1 = null
    this.p = PLAYERS.map(() => ({ id: null, from: null, to: null, b: null, way: [], rest: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && this.won1 === null && me.id === null && !me.b) { me.from = me.to = this.lp(x, y, pl); me.id = id }
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].to = this.lp(x, y, pl) }

  /** Where it would go: away from the pull, at 60 to 100 per cent. */
  aim(me) {
    const dx = me.from.x - me.to.x, dy = me.from.y - me.to.y, d = Math.hypot(dx, dy)
    return d < 18 ? null : { a: Math.atan2(dy, dx), power: Math.min(1, 0.5 + d / 180) }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    const s = this.aim(me)
    if (!s || this.over || this.won1 !== null) return
    Object.assign(me, { b: { ...shot(s.a, s.power), t: 0 }, way: [] })
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!me.b || this.won1 !== null) continue
      let o = null
      for (let k = Math.round(dt / DT); k > 0 && !o; k--) o = fly(me.b, this.sky)
      me.b.t += dt
      if (!me.way.length || Math.hypot(me.way.at(-1).x - me.b.x, me.way.at(-1).y - me.b.y) > 13) me.way.push({ x: me.b.x, y: me.b.y })
      if (!o && me.b.t < 4) continue
      const p = this.sp(me.b.x, me.b.y, pl)
      if (o === 'star') {
        this.won1 = pl
        sfx('cheer')
        this.confetti(p.x, p.y, [C.yellow, C.white, PLAYER_COLOR[pl]], 14)
        if (++this.score[pl] === GOAL) return this.finish(pl)
        return this.after(1.3, () => this.next())
      }
      if (o === 'crash') this.puff(p.x, p.y, C.white, 8, 6)
      sfx(o === 'crash' ? 'thud' : 'tick')
      me.b = null
    }
  }

  draw(ctx) {
    const on = this.live || this.over
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), at = q => this.sp(q.x, q.y, pl), t = this.sp(this.W / 2, 30, pl), h = at(HOME)
      for (const q of me.way) { const p = at(q); disc(ctx, p.x, p.y, 3, 'rgba(255,255,255,0.55)', 0, false) }
      if (on) {
        this.sky.planets.forEach((q, i) => { const p = at(q); disc(ctx, p.x, p.y, q.r * 1.7, 'rgba(255,255,255,0.08)', 0, false); disc(ctx, p.x, p.y, q.r * 1.35, 'rgba(255,255,255,0.1)', 0, false)
          this.facing(ctx, q.x, q.y, pl, () => {
            // Each planet has a face; the first has craters, the second a ring, the third bands.
            blob(ctx, 0, 0, q.r, COLORS[i], { mood: me.b ? 'wow' : 'happy', look: me.b ? { x: me.b.x - q.x, y: q.y - me.b.y } : null })
            if (i === 1) for (const [w, col] of [[9, C.ink], [4.5, C.cream]]) { ctx.beginPath(); ctx.ellipse(0, q.r * 0.45, q.r * 1.55, q.r * 0.4, -0.15, -0.1, Math.PI + 0.1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
            else for (const [x, y, e] of i ? [[-0.6, -0.5, 0.1], [0.55, 0.6, 0.14]] : [[-0.5, 0.62, 0.15], [0.6, -0.55, 0.12], [0.2, -0.78, 0.08]]) disc(ctx, x * q.r, y * q.r, e * q.r, 'rgba(36,33,59,0.28)', 0, false)
          })
        })
        const s = at(this.sky.star)
        label(ctx, '★', s.x, s.y, 36 + Math.sin(this.time * 4) * 3, { angle: a, fill: C.yellow })
      }
      disc(ctx, h.x, h.y, 24, 'rgba(255,255,255,0.18)', 3, false)
      const s = me.id !== null && this.aim(me)
      if (s) for (let k = 1; k < 6; k++) { const p = this.sp(HOME.x + Math.cos(s.a) * k * 13 * s.power, HOME.y + Math.sin(s.a) * k * 13 * s.power, pl); disc(ctx, p.x, p.y, 6 - k * 0.7, C.yellow, 2, false) }
      const b = me.b ? at(me.b) : h
      // A sling shot under the mascot, its band pulled while aiming.
      this.facing(ctx, HOME.x, HOME.y, pl, () => {
        const pull = s ? { x: -Math.cos(s.a) * 24 * s.power, y: Math.sin(s.a) * 24 * s.power } : { x: 0, y: 4 }
        for (const [w, col] of [[10, C.ink], [5.5, '#A8642F']]) seg(ctx, 0, 24, 0, 44, col, w), seg(ctx, 0, 24, -20, 0, col, w), seg(ctx, 0, 24, 20, 0, col, w)
        if (!me.b) for (const side of [-1, 1]) seg(ctx, side * 20, 0, pull.x, pull.y, C.ink, 6), seg(ctx, side * 20, 0, pull.x, pull.y, C.red, 3)
      })
      blob(ctx, b.x, b.y, 14, PLAYER_COLOR[pl], { angle: a, mood: 'happy' })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}

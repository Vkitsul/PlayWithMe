// Split Even: share the sheep with one straight fence, as many on one side as on the other. It may go any way you like, but not
// through a sheep. Who is first gets the point; a wrong fence stops you for a moment. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const GOAL = 7
const FREEZE = 1.5, R = 13, AREA = { x: 22, y: 78, w: 334, h: 300 }

/** How many are on each side of the line through a and b, and how many it runs over. */
export function sides(dots, a, b) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), off = dots.map(p => ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / d)
  return [off.filter(v => v > R * 0.7).length, off.filter(v => v < -R * 0.7).length, off.filter(v => Math.abs(v) <= R * 0.7).length]
}

/** An even number of sheep that some fence can share. */
export function flock(random = Math.random) {
  for (;;) {
    const dots = [], many = 2 * (5 + Math.floor(random() * 5))
    // Two loose groups, so that the middle of the field is rarely the answer.
    const mid = [0, 1].map(() => ({ x: AREA.x + 60 + random() * (AREA.w - 120), y: AREA.y + 60 + random() * (AREA.h - 120) }))
    for (let tries = 0; dots.length < many && tries < 900; tries++) {
      const m = mid[random() < 0.65 ? 0 : 1], p = { x: m.x + (random() - 0.5) * 290, y: m.y + (random() - 0.5) * 270 }
      if (p.x > AREA.x + 18 && p.x < AREA.x + AREA.w - 18 && p.y > AREA.y + 18 && p.y < AREA.y + AREA.h - 18 && dots.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 34)) dots.push(p)
    }
    if (dots.length === many && [0, 1, 2, 3, 4, 5].some(k => { const u = { x: Math.cos(k / 2), y: Math.sin(k / 2) }, s = dots.map(p => p.x * u.x + p.y * u.y).sort((x, y) => x - y); return s[many / 2] - s[many / 2 - 1] > R * 1.6 })) return dots
  }
}

export class SplitEven extends Scene {
  get hint() { return 'Draw a straight fence with the same number of sheep on both sides · a wrong one stops you · first to seven' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.dots = flock()
    this.won1 = null
    this.p = PLAYERS.map(() => ({ id: null, a: null, b: null, stop: -9, had: [0, 0, 0] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.won1 !== null || me.id !== null || this.time < me.stop || l.y < AREA.y - 20) return
    Object.assign(me, { id, a: l, b: l })
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].b = this.lp(x, y, pl) }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over || this.won1 !== null || Math.hypot(me.a.x - me.b.x, me.a.y - me.b.y) < 60) return (me.a = null)
    me.had = sides(this.dots, me.a, me.b)
    if (me.had[2] || me.had[0] !== me.had[1]) {
      me.stop = this.time + FREEZE
      sfx('splat')
      return buzz(30)
    }
    this.won1 = pl
    sfx('pop')
    buzz(10)
    if (++this.score[pl] === GOAL) return this.finish(pl)
    this.pop(`${me.had[0]} and ${me.had[1]}!`, { players: [pl], size: 38, color: PLAYER_COLOR[pl], hold: 0.2 })
    this.after(1.2, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, AREA.y + AREA.h / 2, pl), t = this.sp(this.W / 2, 48, pl), stop = this.time < me.stop && !this.over, s = this.sp(this.W / 2, 22, pl)
      box(ctx, m.x - AREA.w / 2, m.y - AREA.h / 2, AREA.w, AREA.h, '#A9DC8A', { stroke: C.ink, line: 5, r: 26 })
      if (this.live || this.over) for (const d of this.dots) {
        const p = this.sp(d.x, d.y, pl), f = this.sp(d.x, d.y - 4, pl)
        for (const [dx, dy] of [[-7, 2], [7, 2], [0, -5], [0, 6]]) disc(ctx, p.x + dx, p.y + dy, 8, C.ink, 0, false)
        for (const [dx, dy] of [[-7, 2], [7, 2], [0, -5], [0, 6], [0, 0]]) { circle(ctx, p.x + dx, p.y + dy, 6); ctx.fillStyle = C.white; ctx.fill() }
        disc(ctx, f.x, f.y, 5, C.ink, 0, false)
      }
      if (me.a && Math.hypot(me.a.x - me.b.x, me.a.y - me.b.y) > 8 && (me.id !== null || stop || this.won1 === pl)) {
        // The fence goes on to both edges of the field.
        ctx.save()
        ctx.beginPath()
        ctx.rect(m.x - AREA.w / 2, m.y - AREA.h / 2, AREA.w, AREA.h)
        ctx.clip()
        const d = Math.hypot(me.a.x - me.b.x, me.a.y - me.b.y), u = { x: ((me.b.x - me.a.x) / d) * 600, y: ((me.b.y - me.a.y) / d) * 600 }, p = this.sp(me.a.x - u.x, me.a.y - u.y, pl), q = this.sp(me.a.x + u.x, me.a.y + u.y, pl)
        for (const [w, col] of [[9, C.ink], [5, stop ? '#FF5A5A' : this.won1 === pl ? C.yellow : '#E9B872']]) seg(ctx, p.x, p.y, q.x, q.y, col, w)
        ctx.restore()
      }
      label(ctx, stop ? (me.had[2] ? 'Right through a sheep!' : `${me.had[0]} and ${me.had[1]}`) : 'Same on both sides', t.x, t.y, 23, { angle: a, fill: C.yellow })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 15, { angle: a })
    }
  }
}

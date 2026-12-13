// Sand Timers: two glasses and an egg that needs exactly so many minutes. Turn the glasses you like, then let the sand run until the next
// one is empty. The same three eggs for both; first through them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'

const SAND = ['#4FB4FF', '#FF9F45'], X = [108, 270], Y = 236, RUN = { x: 189, y: 106 }, AGAIN = { x: 189, y: 60 }, FAST = 9

/** Nothing has run yet; `top` is the sand still to fall in each glass. */
export const start = () => ({ t: 0, top: [0, 0] })
export const flip = (s, size, i) => ({ ...s, top: s.top.map((v, k) => (k === i ? size[i] - v : v)) })
/** Until the next glass is empty; null when nothing runs. */
export function run(s) {
  const on = s.top.filter(v => v > 0)
  if (!on.length) return null
  const d = Math.min(...on)
  return { t: s.t + d, top: s.top.map(v => Math.max(0, v - d)) }
}

/** The fewest runs to every moment that can be hit exactly. */
export function reach(size, most = 5) {
  const found = new Map(), seen = new Set()
  let list = [start()]
  for (let k = 1; k <= most; k++) {
    const next = []
    for (const s of list) for (const f of [[], [0], [1], [0, 1]]) {
      const n = run(f.reduce((v, i) => flip(v, size, i), s)), key = n && `${n.t},${n.top}`
      if (!n || seen.has(key)) continue
      seen.add(key)
      next.push(n)
      if (!found.has(n.t)) found.set(n.t, k)
    }
    list = next
  }
  return found
}

/** Two glasses and a time that takes `runs` runs, and is no multiple of either glass. */
export function egg(runs, random = Math.random) {
  for (;;) {
    const a = 2 + Math.floor(random() * 6), b = a + 1 + Math.floor(random() * 5), size = [a, b]
    const goals = [...reach(size)].filter(([t, k]) => k === runs && t % a && t % b && t < 26)
    if (goals.length) return { size, goal: goals[Math.floor(random() * goals.length)][0] }
  }
}

export class SandTimers extends Scene {
  get hint() { return 'Tap a glass to turn it · RUN lets the sand fall until one is empty · hit the minutes exactly · first through three' }

  build() {
    this.all = [2, 3, 4].map(n => egg(n))
    this.p = PLAYERS.map(() => ({ k: 0, s: start(), from: start(), t0: -9, busy: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  /** The glasses as they look now, while the sand is running. */
  look(me) {
    const all = me.s.t - me.from.t, d = Math.min(all, (this.time - me.t0) * FAST)
    return all > 0 && d < all ? { t: me.from.t + d, top: me.from.top.map(v => Math.max(0, v - d)) } : me.s
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { size, goal } = this.all[me.k], on = (b, w) => Math.abs(l.x - b.x) < w && Math.abs(l.y - b.y) < 23
    if (!this.live || this.over || this.time < me.busy) return
    const i = X.findIndex(v => Math.abs(v - l.x) < 70 && Math.abs(Y - l.y) < 92)
    if (i >= 0) { me.s = flip(me.s, size, i); me.from = me.s; sfx('tap'); return buzz(6) }
    if (on(AGAIN, 60)) { me.s = me.from = start(); return sfx('tick') }
    if (!on(RUN, 75)) return
    const n = run(me.s)
    if (!n) return this.pop('Turn a glass first', { players: [pl], size: 24, color: C.white, hold: 0.3 })
    Object.assign(me, { from: me.s, s: n, t0: this.time, busy: this.time + (n.t - me.s.t) / FAST + 0.1 })
    sfx('roll')
    this.after(me.busy - this.time, () => {
      if (this.over || n.t < goal) return
      if (n.t > goal) { sfx('splat'); buzz(25); me.s = me.from = start(); return this.pop('Overcooked!', { players: [pl], size: 30, color: '#FF8A7A', hold: 0.4 }) }
      if (me.k === 2) { sfx('cheer'); return this.finish(pl) }
      me.k++
      me.s = me.from = start()
      sfx('pop')
      this.pop('Just right!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { size, goal } = this.all[me.k], s = this.look(me), t = this.sp(this.W / 2, 28, pl), g = this.sp(this.W / 2, 362, pl)
      if (this.live || this.over) this.local(ctx, pl, () => {
        X.forEach((x, i) => {
          const u = s.top[i] / size[i], half = 64, wide = 42
          // Local y grows towards the middle: the upper bulb is on that side.
          for (const [dir, part] of [[1, u], [-1, 1 - u]]) {
            const at = v => [x - wide * Math.min(1, v * 1.25 + 0.08), x + wide * Math.min(1, v * 1.25 + 0.08)]
            const shape = (lo, hi) => {
              ctx.beginPath()
              const n = 10, pts = [...Array(n + 1).keys()].map(k => lo + ((hi - lo) * k) / n)
              pts.forEach((v, k) => ctx[k ? 'lineTo' : 'moveTo'](at(v)[0], Y + dir * v * half))
              pts.reverse().forEach(v => ctx.lineTo(at(v)[1], Y + dir * v * half))
              ctx.closePath()
            }
            shape(0, 1)
            ctx.fillStyle = '#EAF7FF'
            ctx.fill()
            // Sand lies by the neck above and on the floor below.
            if (part > 0.001) { dir > 0 ? shape(0, part) : shape(1 - part, 1); ctx.fillStyle = SAND[i]; ctx.fill() }
            shape(0, 1)
            ctx.lineWidth = 5
            ctx.strokeStyle = C.ink
            ctx.stroke()
            ctx.beginPath()
            ctx.roundRect(x - 52, Y + dir * (half + 6) - 7, 104, 14, 5)
            ctx.fillStyle = '#B9794A'
            ctx.fill()
            ctx.stroke()
          }
          if (s !== me.s && s.top[i] > 0) { ctx.fillStyle = SAND[i]; ctx.fillRect(x - 2, Y - half + 4, 4, half) }
        })
      })
      if (this.live || this.over) X.forEach((x, i) => {
        const p = this.sp(x, Y + 86, pl), q = this.sp(x, Y + 30, pl)
        label(ctx, `${size[i]} min`, p.x, p.y, 19, { angle: a })
        if (s.top[i] > 0) label(ctx, `${Math.ceil(s.top[i] - 1e-6)}`, q.x, q.y, 22, { angle: a })
      })
      if (this.live || this.over) {
        label(ctx, `Egg ${me.k + 1}: ${goal} minutes · now ${Math.floor(s.t + 1e-6)}`, g.x, g.y, 22, { angle: a, fill: C.yellow })
        this.button(ctx, 'RUN', RUN, pl, C.yellow, 130)
        const p = this.sp(AGAIN.x, AGAIN.y, pl)
        label(ctx, '↺ Start again', p.x, p.y, 16, { angle: a })
      }
      label(ctx, `Egg ${me.k + 1} of 3 · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}

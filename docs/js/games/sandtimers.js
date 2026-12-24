// Sand Timers: two glasses and an egg that needs exactly so many minutes. Turn the glasses you like, then let the sand run until the next
// one is empty. The same three eggs for both; first through them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ k: 0, s: start(), from: start(), t0: -9, busy: 0, spun: [-9, -9] }))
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
    if (i >= 0) { me.s = flip(me.s, size, i); me.from = me.s; me.spun[i] = this.time; sfx('tap'); return buzz(6) }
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { size, goal } = this.all[me.k], s = this.look(me), t = this.sp(this.W / 2, 28, pl), g = this.sp(this.W / 2, 362, pl)
      if (this.live || this.over) {
        X.forEach((x, i) => this.facing(ctx, x, Y, pl, () => {
          // A glass that was turned swings right round.
          const q = Math.min(1, (this.time - me.spun[i]) / 0.4), part = s.top[i] / size[i], running = s !== me.s && s.top[i] > 0
          ctx.save()
          ctx.rotate(Math.PI * (1 - q) ** 3)
          for (const d of [-46, 46]) for (const [w, col] of [[10, C.ink], [5, '#D9A066']]) seg(ctx, d, -64, d, 64, col, w)
          const glass = () => {
            ctx.beginPath()
            ctx.moveTo(-38, -64)
            ctx.bezierCurveTo(-44, -22, -5, -22, -4, 0)
            ctx.bezierCurveTo(-5, 22, -44, 22, -38, 64)
            ctx.lineTo(38, 64)
            ctx.bezierCurveTo(44, 22, 5, 22, 4, 0)
            ctx.bezierCurveTo(5, -22, 44, -22, 38, -64)
            ctx.closePath()
          }
          glass()
          ctx.fillStyle = '#EAF7FF'
          ctx.fill()
          ctx.save()
          ctx.clip()
          ctx.fillStyle = SAND[i]
          // Above, the sand sinks in the middle while it runs; below it grows into a heap.
          const h = 58 * part ** 0.65, low = 64 - 58 * (1 - part) ** 1.3
          if (part > 0.001) { ctx.beginPath(); ctx.moveTo(-50, -h); ctx.quadraticCurveTo(0, -h + (running ? 16 : 5), 50, -h); ctx.lineTo(50, 0); ctx.lineTo(-50, 0); ctx.fill() }
          if (part < 0.999) { ctx.beginPath(); ctx.moveTo(-50, low + 8); ctx.quadraticCurveTo(0, low - 12, 50, low + 8); ctx.lineTo(50, 70); ctx.lineTo(-50, 70); ctx.fill() }
          if (running) {
            ctx.fillRect(-2 + Math.sin(this.time * 30) * 0.6, -6, 4, low + 6)
            for (let k = 0; k < 7; k++) { const u = (this.time * 3 + k / 7) % 1; disc(ctx, Math.sin(k * 2.4) * 16 * u, low - 6 * Math.sin(u * Math.PI) - 1 + u * 5, 2, SAND[i], 0, false) }
          }
          box(ctx, -27, -56, 6, 24, 'rgba(255,255,255,0.75)', { r: 3 })
          box(ctx, -29, 34, 6, 22, 'rgba(255,255,255,0.5)', { r: 3 })
          ctx.restore()
          glass()
          ctx.lineWidth = 4.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const y of [-71, 71]) box(ctx, -55, y - 8, 110, 16, '#B9794A', { stroke: C.ink, line: 4.5, r: 6 }), box(ctx, -47, y - 4, 94, 4, 'rgba(255,255,255,0.3)', { r: 2 })
          ctx.restore()
        }))
        // The egg itself, in its pan; the ring round it fills up to the minute it is done.
        this.facing(ctx, this.W / 2, Y, pl, () => {
          const u = Math.min(1, s.t / goal), hot = s !== me.s
          for (const [w, col, v] of [[11, C.ink, 1], [6, '#5A5470', 1], [6, C.yellow, u]]) { ctx.beginPath(); ctx.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
          disc(ctx, 0, 0, 18, '#8FD3F5', 0, false)
          if (hot) for (let k = 0; k < 5; k++) { const v = (this.time * 1.8 + k * 0.37) % 1; disc(ctx, Math.sin(k * 2.1) * 13, 10 - v * 20, 2.5 * (1 - v) + 1, 'rgba(255,255,255,0.8)', 0, false) }
          ctx.rotate(hot ? Math.sin(this.time * 18) * 0.12 : 0)
          ctx.beginPath()
          ctx.ellipse(0, 1, 9.5, 12, 0, 0, Math.PI * 2)
          ctx.fillStyle = `hsl(36 90% ${97 - u * 22}%)`
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
          disc(ctx, -3, -4, 2, C.white, 0, false)
        })
      }
      if (this.live || this.over) X.forEach((x, i) => {
        const p = this.sp(x, Y + 90, pl), q = this.sp(x, Y + 30, pl)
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

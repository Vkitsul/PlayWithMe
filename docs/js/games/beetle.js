// Beetle Drive, the old party dice game, as a race: tap your side to roll. A 6 draws the body, 5 the head, 4 the
// tail, 3 a leg (six of them), 2 a feeler and 1 an eye (two each). The body comes first; feelers and eyes need the
// head. First to finish the beetle wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, notebook, seg } from '../draw.js'
import { pips } from '../dice3.js'

export const PARTS = { 6: ['body', 1], 5: ['head', 1], 4: ['tail', 1], 3: ['legs', 6], 2: ['feelers', 2], 1: ['eyes', 2] }
const WAIT = 0.75

/** The beetle after rolling `n`, or the same beetle if that part can't be drawn yet. */
export function add(b, n) {
  const [part, most] = PARTS[n]
  const ok = (part === 'body' || b.body) && (n > 2 || b.head) && b[part] < most
  return ok ? { ...b, [part]: b[part] + 1 } : b
}
export const empty = () => ({ body: 0, head: 0, tail: 0, legs: 0, feelers: 0, eyes: 0 })
export const done = b => Object.entries(PARTS).every(([, [part, most]]) => b[part] === most)

export class BeetleDrive extends Scene {
  get hint() { return 'Tap your side to roll · 6 body, 5 head, 4 tail, 3 legs, 2 feelers, 1 eyes' }

  build() {
    this.bugs = [empty(), empty()]
    this.dice = PLAYERS.map(() => ({ n: 6, t0: -9 }))
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    // A sheet of paper each, with the whole beetle drawn faintly on it.
    for (const pl of PLAYERS) {
      this.facing(ctx, this.W / 2, this.H * 0.52, pl, () => notebook(ctx, -104, -132, 208, 246))
      ctx.globalAlpha = 0.14
      this.beetle(ctx, pl, { body: 1, head: 1, tail: 1, legs: 6, feelers: 2, eyes: 2 })
      ctx.globalAlpha = 1
    }
  }

  touchDown(id, x, y, pl) {
    const d = this.dice[pl]
    if (!this.live || this.over || this.time - d.t0 < WAIT) return
    d.t0 = this.time
    d.n = 1 + Math.floor(Math.random() * 6)
    sfx('roll')
    buzz(6)
    this.after(0.35, () => {
      if (this.over) return
      const before = this.bugs[pl]
      this.bugs[pl] = add(before, d.n)
      if (this.bugs[pl] === before) return
      sfx('pop')
      if (done(this.bugs[pl])) {
        this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
        this.finish(pl)
      }
    })
  }

  /** A beetle facing away from its owner (toward the middle), drawn in local coordinates via `sp`. */
  beetle(ctx, pl, b) {
    const o = { x: this.W / 2, y: this.H * 0.52 }, P = (dx, dy) => this.sp(o.x + dx, o.y + dy, pl), c = PLAYER_COLOR[pl]
    if (b.legs) for (let k = 0; k < b.legs; k++) {
      const side = k % 2 ? 1 : -1, row = Math.floor(k / 2), a = P(side * 30, -26 + row * 26), z = P(side * 72, -40 + row * 34)
      seg(ctx, a.x, a.y, z.x, z.y, C.ink, 6)
    }
    if (b.tail) {
      const a = P(0, -60), z = P(0, -88)
      seg(ctx, a.x, a.y, z.x, z.y, C.ink, 7)
    }
    if (b.body) {
      const p = P(0, -10)
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, 46, 60, 0, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const t = P(0, -64), h = P(0, 44)
      seg(ctx, t.x, t.y, h.x, h.y, C.ink, 3)
      for (const [dx, dy] of [[-22, -20], [20, 4], [-18, 26], [22, -36]]) {
        const s = P(dx, dy)
        circle(ctx, s.x, s.y, 7)
        ctx.fillStyle = 'rgba(36,33,59,0.35)'
        ctx.fill()
      }
    }
    if (b.feelers) for (let k = 0; k < b.feelers; k++) {
      const side = k ? 1 : -1, a = P(side * 10, 78), z = P(side * 30, 108)
      seg(ctx, a.x, a.y, z.x, z.y, C.ink, 4)
      disc(ctx, z.x, z.y, 5, C.ink, 0, false)
    }
    if (b.head) {
      const p = P(0, 66)
      disc(ctx, p.x, p.y, 26, '#3A3456', 4)
    }
    for (let k = 0; k < b.eyes; k++) {
      const e = P(k ? 10 : -10, 72)
      disc(ctx, e.x, e.y, 7, C.white, 2, false)
      circle(ctx, e.x, e.y, 3)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
  }

  need(b) {
    if (!b.body) return 'Roll a 6 for the body'
    if (!b.head) return 'Now a 5 for the head'
    const left = Object.entries(PARTS).filter(([, [part, most]]) => b[part] < most).map(([n]) => n)
    return `Still need: ${left.sort().join(', ')}`
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const b = this.bugs[pl], d = this.dice[pl], rolling = this.time - d.t0 < 0.35, a = this.angle(pl)
      this.beetle(ctx, pl, b)
      const q = this.sp(this.W - 50, 60, pl), s = 46
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(a + (rolling ? Math.sin(this.time * 30) * 0.4 : 0))
      box(ctx, -s / 2, -s / 2, s, s, this.time - d.t0 < WAIT ? '#EEE6D6' : '#FFFDF7', { stroke: C.ink, line: 3, r: 9 })
      pips(ctx, rolling ? 1 + (Math.floor(this.time * 20) % 6) : d.n, 0, 0, s)
      ctx.restore()
      const t = this.sp(this.W / 2 - 30, 40, pl)
      label(ctx, this.need(b), t.x, t.y, 15, { angle: a, alpha: 0.9 })
    }
  }
}

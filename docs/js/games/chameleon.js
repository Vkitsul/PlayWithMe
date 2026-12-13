// Chameleon: you sit on a leaf that keeps changing its colour and its pattern. Change your skin to the same before the bird opens its eye.
// Every look that misses you is a point. The bird looks sooner and sooner; the same leaves for both; most points in forty seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, circle, disc, label, seg } from '../draw.js'

export const DURATION = 40
const TINT = ['#FF7F6B', '#5BC46E', '#5AA9F2'], LEAF = { x: 189, y: 262 }, SKIN = { plain: 0, dots: 1, stripes: 2 }

/** The looks of the bird: the leaf turns at `t` to [colour, pattern], the eye opens at `look`. */
export function looks(random = Math.random) {
  const d = k => Math.floor(random() * k), out = []
  let kind = [0, 0]
  for (let t = 0.6; t < DURATION - 1.5;) {
    const u = t / DURATION, old = kind
    // Now and then the leaf stays as it is.
    if (random() > 0.1) while (`${kind}` === `${old}`) kind = [d(3), d(3)]
    const look = t + 1.95 - 1.1 * u + random() * 0.35
    out.push({ t, look, kind })
    t = look + 0.5
  }
  return out
}

export class Chameleon extends Scene {
  get hint() { return 'Pick the colour and the pattern of your leaf before the bird looks · a point for every time it misses you' }

  build() {
    this.timeLeft = DURATION
    this.all = looks()
    this.k = 0
    this.p = PLAYERS.map(() => ({ n: 0, kind: [0, 0], caught: -9 }))
  }

  get now() { return DURATION - this.timeLeft }
  /** The leaf as it is now. */
  get leaf() { return this.all.findLast(l => l.t <= this.now)?.kind ?? [0, 0] }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  /** Button k: 0..2 the colours, 3..5 the patterns. */
  pad(k) { return { x: this.W / 2 + ((k % 3) - 1) * 96, y: k < 3 ? 136 : 76 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), me = this.p[pl], k = [0, 1, 2, 3, 4, 5].find(k => Math.abs(this.pad(k).x - l.x) < 47 && Math.abs(this.pad(k).y - l.y) < 29)
    if (k === undefined) return
    me.kind = k < 3 ? [k, me.kind[1]] : [me.kind[0], k - 3]
    sfx('tap')
    buzz(5)
  }

  tick(dt) {
    this.timeLeft -= dt
    const l = this.all[this.k]
    if (l && this.now >= l.look) {
      this.k++
      for (const pl of PLAYERS) {
        const me = this.p[pl], safe = `${me.kind}` === `${l.kind}`
        if (safe) me.n++
        else { me.caught = this.time; buzz(30) }
        this.pop(safe ? '+1' : 'Seen!', { players: [pl], at: { x: 74, y: 342 }, size: 25, color: safe ? C.yellow : '#FF8A7A', hold: 0.15 })
      }
      sfx('pop')
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** Fill the path drawn by `shape` with a colour and a pattern. */
  skin(ctx, [tint, pattern], m, r, shape, line) {
    ctx.save()
    shape()
    ctx.fillStyle = TINT[tint]
    ctx.fill()
    ctx.clip()
    if (pattern === SKIN.stripes) for (let k = -8; k < 9; k++) seg(ctx, m.x + k * 15 - r, m.y + r, m.x + k * 15 + r, m.y - r, 'rgba(255,255,255,0.75)', 5)
    if (pattern === SKIN.dots) for (let a = -9; a < 10; a++) for (let b = -5; b < 6; b++) disc(ctx, m.x + a * 16 + (b % 2) * 8, m.y + b * 14, 4, 'rgba(255,255,255,0.8)', 0, false)
    ctx.restore()
    shape()
    ctx.lineWidth = line
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    const last = this.all[this.k - 1], open = last && this.now - last.look < 0.42, next = this.all[this.k]
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }, t = this.sp(this.W / 2, 24, pl)
      const m = this.sp(LEAF.x, LEAF.y, pl), shiver = this.time - me.caught < 0.4 ? Math.sin(this.time * 60) * 4 : 0
      if (this.live || this.over) {
        this.skin(ctx, this.leaf, m, 70, () => { ctx.beginPath(); ctx.ellipse(m.x, m.y, 128, 62, 0, 0, Math.PI * 2) }, 5)
        // The chameleon: a curled tail, a body, a head and a big eye.
        const x = LEAF.x - 12 + shiver, y = LEAF.y + 4, b = this.sp(x, y, pl), h = this.sp(x + 46, y + 14, pl)
        for (const [w, col] of [[13, C.ink], [6, TINT[me.kind[0]]]]) { seg(ctx, ...at(x - 34, y - 6), ...at(x - 58, y - 14), col, w); seg(ctx, ...at(x - 58, y - 14), ...at(x - 70, y + 2), col, w); for (const f of [-18, 18]) seg(ctx, ...at(x + f, y - 14), ...at(x + f, y - 32), col, w) }
        this.skin(ctx, me.kind, b, 50, () => { ctx.beginPath(); ctx.ellipse(b.x, b.y, 43, 24, 0, 0, Math.PI * 2) }, 4.5)
        this.skin(ctx, [me.kind[0], 0], h, 24, () => circle(ctx, h.x, h.y, 20), 4.5)
        disc(ctx, ...at(x + 52, y + 20), 9.5, C.white, 3, false)
        disc(ctx, ...at(x + 54, y + 20), 4, C.ink, 0, false)
      }
      // The bird: its eye opens when it looks, and it leans in a little before.
      const lean = next ? Math.max(0, 1 - (next.look - this.now) / 0.5) * 8 : 0, bx = LEAF.x, by = 372 - lean
      disc(ctx, ...at(bx, by), 29, '#FFB648', 4.5)
      for (const [w, col] of [[13, C.ink], [6, '#FF7A4F']]) seg(ctx, ...at(bx, by - 22), ...at(bx, by - 33), col, w)
      for (const s of [-1, 1]) if (open) { disc(ctx, ...at(bx + s * 11, by + 3), 9, C.white, 3, false); disc(ctx, ...at(bx + s * 11, by + 1), 4.5, C.ink, 0, false) } else seg(ctx, ...at(bx + s * 11 - 7, by + 3), ...at(bx + s * 11 + 7, by + 3), C.ink, 3.5)
      for (let k = 0; k < 6; k++) {
        const q = this.pad(k), p = this.sp(q.x, q.y, pl), on = k < 3 ? me.kind[0] === k : me.kind[1] === k - 3
        box(ctx, p.x - 44, p.y - 25, 88, 50, C.ink, { r: 16 })
        this.skin(ctx, k < 3 ? [k, 0] : [me.kind[0], k - 3], p, 26, () => { ctx.beginPath(); ctx.roundRect(p.x - 39, p.y - 20, 78, 40, 12) }, 0.1)
        if (on) { ctx.beginPath(); ctx.roundRect(p.x - 43, p.y - 24, 86, 48, 15); ctx.lineWidth = 5; ctx.strokeStyle = C.yellow; ctx.stroke() }
      }
      label(ctx, `Unseen ${me.n} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a, fill: C.white })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}

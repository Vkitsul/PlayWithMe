// Right Key: four keys, and only one has the teeth of the lock. Look closely: the others are just a little off. One try each;
// the first right key scores. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 7, TEETH = 5

/** The teeth of the lock, and four keys, each wrong one with a single tooth off by one or two teeth swapped. */
export function keys(random = Math.random) {
  const pick = n => Math.floor(random() * n), lock = Array.from({ length: TEETH }, () => 1 + pick(4)), all = [lock]
  while (all.length < 4) {
    const k = [...lock], i = pick(TEETH), j = pick(TEETH)
    if (random() < 0.5) [k[i], k[j]] = [k[j], k[i]]
    else k[i] += random() < 0.5 ? 1 : -1
    if (k[i] > 0 && k[i] < 5 && !all.some(o => `${o}` === `${k}`)) all.push(k)
  }
  const mixed = [...all].sort(() => random() - 0.5)
  return { lock, keys: mixed, right: mixed.indexOf(lock) }
}

export class RightKey extends Scene {
  get hint() { return 'Which key has the teeth of the lock? · one try each · first to seven' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = keys()
    this.done = false
    this.out = [null, null]
  }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  at(i) { return { x: this.W / 2 + (i % 2 ? 91 : -91), y: 180 - Math.floor(i / 2) * 86 } }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [0, 1, 2, 3].find(i => Math.abs(this.at(i).x - l.x) < 88 && Math.abs(this.at(i).y - l.y) < 41)
    if (!this.live || this.over || this.done || i === undefined || this.out[pl] !== null) return
    this.out[pl] = i
    const right = i === this.q.right
    sfx(right ? 'cheer' : 'thud')
    buzz(right ? 10 : 25)
    if (!right && this.out[1 - pl] === null) return
    this.done = true
    if (right) {
      this.score[pl]++
      this.pop('Click!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.2 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
    }
    this.after(1.3, () => this.next())
  }

  /** The blade from its back at the top to the teeth below; s is the size. */
  blade(ctx, teeth, x, y, a, s, fill) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(s, s)
    ctx.beginPath()
    ctx.moveTo(-45, -16)
    teeth.forEach((h, i) => {
      if (!i) ctx.lineTo(-45, -6 + h * 5)
      ctx.lineTo(-45 + i * 18 + 3, -6 + h * 5)
      ctx.lineTo(-45 + i * 18 + 15, -6 + h * 5)
    })
    ctx.lineTo(45, -6 + teeth.at(-1) * 5)
    ctx.lineTo(45, -16)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = 4 / s
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), m = this.sp(this.W / 2, 305, pl)
      box(ctx, m.x - 118, m.y - 56, 236, 112, '#E9B949', { stroke: C.ink, line: 6, r: 26 })
      if (this.live || this.over) this.blade(ctx, this.q.lock, m.x, m.y, a, 1.9, '#3B2A4A')
      if (this.live || this.over) this.q.keys.forEach((k, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), h = this.sp(q.x - 58, q.y + 3, pl), b = this.sp(q.x + 18, q.y, pl)
        box(ctx, p.x - 87, p.y - 39, 174, 78, this.done && i === this.q.right ? '#9BD37E' : this.out[pl] === i ? '#FF9C93' : this.out[pl] !== null ? '#A7A3B8' : C.cream, { stroke: C.ink, line: 4, r: 18 })
        disc(ctx, h.x, h.y, 19, '#C9CEDB', 4, false)
        disc(ctx, h.x, h.y, 7, C.cream, 3, false)
        this.blade(ctx, k, b.x, b.y, a, 1.15, '#C9CEDB')
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}

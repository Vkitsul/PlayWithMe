// Len Choa (rules in rules/lenchoa.js): the tiger and six leopards of Siam, each player the tiger once.

import { C, PLAYER_COLOR, blob, circle, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/lenchoa.js'

const { SPOTS, LINES, HUNT } = rules

export class LenChoa extends TurnBoard {
  get rules() { return rules }
  get count() { return SPOTS.length }
  get hint() { return 'Tiger: step, or jump leopards to take them · leopards: put down all six, then shut it in · then swap' }

  setup() {
    this.kx = this.w / 2 - 50
    this.ky = 104
    this.r = 24
  }

  /** The peak is always on the tiger's side. */
  spot(i) {
    const { x, y } = SPOTS[i], up = this.s.tiger ? 1 : -1
    return { x: this.w / 2 + x * this.kx, y: this.midY + (y - 1.6) * this.ky * up }
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  draw(ctx) {
    const [p, l, r] = [0, 7, 9].map(i => this.spot(i)), up = this.s.tiger ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(p.x, p.y - 34 * up)
    ctx.lineTo(r.x + 22, r.y + 30 * up)
    ctx.lineTo(l.x - 22, l.y + 30 * up)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 40
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 29
    ctx.strokeStyle = ctx.fillStyle = '#F0D49A'
    ctx.stroke()
    ctx.fill()
    for (const [w, col] of [[9, C.ink], [4, '#B98850']]) for (const l of LINES) { const a = this.spot(l[0]), b = this.spot(l.at(-1)); seg(ctx, a.x, a.y, b.x, b.y, col, w) }
    SPOTS.forEach((_, i) => { const q = this.spot(i); disc(ctx, q.x, q.y, 9, '#C98A4B', 3, false) })
    super.draw(ctx)
  }

  piece(ctx, x, y, v, i) {
    const cat = v === this.s.tiger, r = cat ? 29 : 21, a = this.angle(v)
    for (const k of [-1, 1]) disc(ctx, x + Math.cos(a) * k * r * 0.75 + Math.sin(a) * r * 0.75, y - Math.cos(a) * r * 0.75, r * 0.36, cat ? '#FF9F45' : '#E8C766', 3, false)
    blob(ctx, x, y, r, PLAYER_COLOR[v], { angle: a, blink: (this.time + i * 0.37) % 4 > 3.88 })
    const at = (dx, dy) => [x + (dx * Math.cos(a) - dy * Math.sin(a)) * r, y + (dx * Math.sin(a) + dy * Math.cos(a)) * r]
    // Stripes for the tiger, dots for the leopards.
    if (cat) for (const dx of [-0.3, 0, 0.3]) { const p = at(dx, -0.88), q = at(dx * 0.8, -0.5); seg(ctx, ...p, ...q, C.ink, 4) }
    else for (const [dx, dy] of [[-0.3, -0.66], [0.3, -0.66], [0, 0.72]]) { const p = at(dx, dy); circle(ctx, ...p, 3); ctx.fillStyle = C.ink; ctx.fill() }
  }

  played(m, pl, before) {
    if (m.over !== undefined && this.s.tiger === before.tiger) { const p = this.spot(m.over); this.puff(p.x, p.y, C.white, 12, 7) }
    if (before.best === null && this.s.best) this.pop(`${this.s.best.taken} leopards taken! Now swap`, { size: 26, color: C.yellow, hold: 1.2 })
  }

  turnText() { return this.s.turn !== this.s.tiger && this.s.hand ? `Put a leopard down · ${this.s.hand} left` : super.turnText() }

  status(pl) {
    const s = this.s
    return `${pl === s.tiger ? 'You are the tiger' : 'Your leopards'} · ${s.taken} taken${s.best ? ` · ${s.best.taken} to beat` : ''} · ${HUNT - s.used} moves left`
  }
}

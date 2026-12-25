// Bear Hunt (rules in rules/bearhunt.js): three hunters against a bear on a ring with two lines across and four arches.

import { C, PLAYER_COLOR, blob, circle, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/bearhunt.js'

const { EDGES, LIMIT, MID } = rules
// Along its spoke and round the ring, where each of the five points of an end lies.
const PLACE = [null, [0.56, 0], [1, 0], [1, -0.42], [1, 0.42], [1, Math.PI / 4]]

export class BearHunt extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.POINTS }
  get hint() { return 'Three hunters close in on the bear, one step at a time · then you swap · whoever traps it in fewer moves wins' }

  setup() {
    this.R = this.w / 2 - 46
    this.r = 20
  }

  spot(i) {
    if (i === MID) return { x: this.w / 2, y: this.midY }
    const k = Math.floor((i - 1) / 5), [d, a] = PLACE[((i - 1) % 5) + 1], t = -Math.PI / 2 + (k * Math.PI) / 2 + a
    return { x: this.w / 2 + Math.cos(t) * this.R * d, y: this.midY + Math.sin(t) * this.R * d }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    disc(ctx, this.w / 2, this.midY, this.R + 32, '#BDB6A6', 6)
    for (const [w, col] of [[10, C.ink], [5, '#F6EFD9']]) {
      circle(ctx, this.w / 2, this.midY, this.R)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
      for (const [a, b] of EDGES) {
        const p = this.spot(a), q = this.spot(b), far = v => v !== MID && (v - 1) % 5 > 0
        // The ring itself is drawn already.
        if (!(far(a) && far(b))) seg(ctx, p.x, p.y, q.x, q.y, col, w)
      }
    }
    for (let i = 0; i < this.count; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 10, '#8C7B62', 4, false) }
  }

  piece(ctx, x, y, v, i) {
    if (v === this.s.hunters) {
      super.piece(ctx, x, y, v, i)
      // A hunter's felt hat with a feather.
      const r = this.r
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(this.angle(v))
      seg(ctx, r * 0.45, -r * 0.95, r * 0.95, -r * 1.6, C.ink, 6.5)
      seg(ctx, r * 0.45, -r * 0.95, r * 0.95, -r * 1.6, '#FFD75E', 3.5)
      ctx.beginPath()
      ctx.moveTo(-r * 0.6, -r * 0.62)
      ctx.quadraticCurveTo(-r * 0.5, -r * 1.45, 0, -r * 1.25)
      ctx.quadraticCurveTo(r * 0.5, -r * 1.45, r * 0.6, -r * 0.62)
      ctx.closePath()
      ctx.fillStyle = '#4F8A4A'
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.6, r * 0.95, r * 0.2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      return ctx.restore()
    }
    // The bear: bigger, with two round ears and a brown ring in its player's colour.
    const a = this.angle(v)
    for (const k of [-1, 1]) disc(ctx, x + Math.cos(a) * k * 18 + Math.sin(a) * 19, y - Math.cos(a) * 19, 9, '#A8713F', 4, false)
    disc(ctx, x, y, 27, PLAYER_COLOR[v], 4, false)
    blob(ctx, x, y, 22, '#A8713F', { angle: a })
  }

  played(m, pl, before) {
    if (before.best === null && this.s.best !== null) this.pop(this.s.best < LIMIT ? `Trapped in ${this.s.best}! Now swap` : 'It got away! Now swap', { size: 28, color: C.yellow, hold: 1.2 })
  }

  status(pl) {
    const s = this.s, n = `move ${s.used + (s.turn === s.hunters ? 1 : 0)}`
    return `${pl === s.hunters ? 'You hunt' : 'You are the bear'} · ${n}${s.best === null ? '' : ` · ${s.best} to beat`}`
  }
}

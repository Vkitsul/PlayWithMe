// Paint Shop: mix the colour of the sample from red, green and blue light. Slide the three sliders until your pot looks the
// same. When the time is up the nearer pot scores. First to four.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 4, TIME = 10
const LOW = 84, GAP = 52, SIDE = 46, LIGHTS = ['#FF5A5A', '#4FC96B', '#5A8CFF']

const css = c => `rgb(${c.map(v => Math.round(40 + v * 215)).join()})`

/** How alike two colours are, in per cent. */
export const alike = (a, b) => Math.round(100 * (1 - Math.hypot(...a.map((v, i) => v - b[i])) / Math.sqrt(3)))

/** A colour far enough from where the sliders stand. */
export function sample(random = Math.random) {
  for (;;) { const c = [random(), random(), random()]; if (alike(c, [0.5, 0.5, 0.5]) < 72) return c }
}

export class PaintShop extends Scene {
  get hint() { return 'Slide red, green and blue until your pot matches the sample · the nearer one scores · first to four' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.want = sample()
    this.t0 = this.time
    this.shown = false
    this.p = PLAYERS.map(() => ({ mix: [0.5, 0.5, 0.5], hold: new Map(), stir: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const i = Math.round((this.lp(x, y, pl).y - LOW) / GAP)
    if (i < 0 || i > 2) return
    this.p[pl].hold.set(id, i)
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], i = me.hold.get(id)
    if (i === undefined || !this.live || this.over || this.shown) return
    me.stir = this.time
    me.mix[i] = Math.max(0, Math.min(1, (this.lp(x, y, pl).x - SIDE) / (this.W - 2 * SIDE)))
  }

  touchUp(id, x, y, pl) { this.p[pl].hold.delete(id) }

  tick() {
    if (this.shown || this.time - this.t0 < TIME) return
    this.shown = true
    const [a, b] = this.p.map(me => alike(me.mix, this.want)), won = a === b ? null : a > b ? 0 : 1
    sfx(won === null ? 'thud' : 'cheer')
    if (won !== null) {
      this.score[won]++
      this.pop('Nearer!', { players: [won], size: 32, color: PLAYER_COLOR[won], hold: 0.3 })
      if (this.score[won] >= GOAL) return this.after(1.6, () => this.finish(won))
    }
    this.after(2.4, () => this.next())
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over
      for (const [x, col, text] of [[-76, on ? css(this.want) : '#8A8FA3', 'Sample'], [76, css(me.mix), this.shown ? `${alike(me.mix, this.want)} %` : 'Yours']]) {
        const p = this.sp(this.W / 2 + x, 292, pl), t = this.sp(this.W / 2 + x, 238, pl)
        this.facing(ctx, this.W / 2 + x, 292, pl, () => {
          // A glass pot of paint, the surface rippling while it is stirred, a drip over the edge.
          const wild = x > 0 ? Math.max(0.25, 1 - (this.time - me.stir) * 1.6) : 0.25
          box(ctx, -66, 32, 140, 14, 'rgba(36,33,59,0.2)', { r: 7 })
          box(ctx, -70, -34, 140, 74, 'rgba(255,255,255,0.75)', { stroke: C.ink, line: 5, r: 16 })
          ctx.beginPath()
          ctx.moveTo(-63, 22)
          for (let u = -63; u <= 63; u += 7) ctx.lineTo(u, -23 + Math.sin(u * 0.09 + this.time * 5) * 4 * wild)
          ctx.lineTo(63, 22)
          ctx.quadraticCurveTo(63, 34, 51, 34)
          ctx.lineTo(-51, 34)
          ctx.quadraticCurveTo(-63, 34, -63, 22)
          ctx.closePath()
          ctx.fillStyle = col
          ctx.fill()
          for (const [q, h] of [[-44, 20], [34, 31]]) for (const [w, c] of [[13, C.ink], [7, col]]) seg(ctx, q, -34, q, -34 + h, c, w)
          box(ctx, -76, -46, 152, 15, col, { stroke: C.ink, line: 5, r: 7 })
          box(ctx, 48, -20, 7, 44, 'rgba(255,255,255,0.45)', { r: 3 })
        })
        label(ctx, text, t.x, t.y, 18, { angle: a })
      }
      LIGHTS.forEach((col, i) => {
        const l = this.sp(SIDE, LOW + i * GAP, pl), r = this.sp(this.W - SIDE, LOW + i * GAP, pl), k = this.sp(SIDE + me.mix[i] * (this.W - 2 * SIDE), LOW + i * GAP, pl)
        // The groove shows what the pot would turn into with the slider there.
        const g = ctx.createLinearGradient(l.x, 0, r.x, 0)
        for (const v of [0, 1]) g.addColorStop(v, css(me.mix.map((m, k) => (k === i ? v : m))))
        box(ctx, Math.min(l.x, r.x) - 11, l.y - 11, Math.abs(r.x - l.x) + 22, 22, C.ink, { r: 11 })
        ctx.beginPath()
        ctx.roundRect(Math.min(l.x, r.x) - 7, l.y - 7, Math.abs(r.x - l.x) + 14, 14, 7)
        ctx.fillStyle = g
        ctx.fill()
        disc(ctx, k.x, k.y, 19, col, 4)
      })
      const t = this.sp(this.W / 2, 28, pl), left = on && !this.shown ? Math.max(0, Math.ceil(TIME - this.time + this.t0)) : 0
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]}${left ? ` · ${left} s` : ''}`, t.x, t.y, 18, { angle: a })
    }
  }
}

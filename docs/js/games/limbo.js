// Limbo: you shimmy toward the bar. Hold to lean back and let go to straighten up. You must be leaning back far
// enough as you pass under it, but leaning tires you out, and when you run out of strength you fall. The bar drops
// each round; knock it or fall and you are out. Both out in the same round goes again, three times at most.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const WALK = 3, UNDER = 0.45, RISE = 1.1, DROP = 1.6, TIRE = 0.75, REST = 0.3

/** How far back you must lean in round n (0 = upright, 1 = flat). */
export const need = n => Math.min(0.96, 0.45 + 0.08 * n)
/** How fast leaning tires you in round n: lower bars are harder to hold. */
export const tire = n => TIRE * (1 + 0.07 * n)

export class Limbo extends Scene {
  get hint() { return 'Hold to lean back, let go to stand up · be leaning far enough as you pass under the bar · leaning tires you out' }

  build() {
    this.n = 0
    this.ties = 0
    this.p = PLAYERS.map(() => ({}))
    this.go()
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  go() {
    this.t0 = this.time
    for (const me of this.p) Object.assign(me, { lean: 0, strength: 1, held: 0, state: 'walk' })
  }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held++ }
  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  tick(dt) {
    if (this.waiting) return
    const t = this.time - this.t0, under = t >= WALK && t < WALK + UNDER
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.state !== 'walk') continue
      const hold = me.held > 0 && me.strength > 0
      me.lean = Math.max(0, Math.min(1, me.lean + (hold ? RISE : -DROP) * dt))
      me.strength = Math.max(0, Math.min(1, me.strength + (me.lean > 0.05 ? -tire(this.n) * me.lean : REST) * dt))
      if (me.strength <= 0 && me.lean > 0.3) {
        me.state = 'fell'
        sfx('thud')
        buzz(30)
        this.pop('Fell over!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.4 })
      } else if (under && me.lean < need(this.n)) {
        me.state = 'knocked'
        sfx('splat')
        buzz(30)
        this.pop('Knocked the bar!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.4 })
      }
    }
    if (t < WALK + UNDER + 0.6) return
    for (const me of this.p) if (me.state === 'walk') me.state = 'clear'
    const ok = this.p.map(m => m.state === 'clear')
    this.waiting = true
    if (ok[0] !== ok[1]) return this.after(0.6, () => this.finish(ok[0] ? 0 : 1))
    if (ok[0]) this.n++
    // Three rounds in a row where both go out: call it a draw.
    else if (++this.ties >= 3) return this.after(0.6, () => this.finish(null))
    if (ok[0]) this.ties = 0
    this.pop(ok[0] ? 'Lower!' : 'Both out · again!', { players: PLAYERS, size: 32, color: C.yellow, hold: 0.4 })
    this.after(1.2, () => {
      this.waiting = false
      this.go()
    })
  }

  draw(ctx) {
    const t = this.time - this.t0, bx = this.W / 2 + 18, floor = -90, by = -100 - 150 * (1 - need(this.n))
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], knocked = me.state === 'knocked', down = me.state === 'fell', lean = down ? 1 : me.lean
      box(ctx, 12, floor, this.W - 24, 24, '#FF8F3A', { stroke: C.ink, line: 4, r: 10 })
      for (let x = 34; x < this.W - 30; x += 34) disc(ctx, x, floor + 12, 4, '#FFE27A', 0, false)
      // Two poles with a flame on top, pegs for every height, and the bar.
      for (const dx of [-60, 60]) {
        box(ctx, bx + dx - 13, floor - 8, 26, 12, '#8A5A34', { stroke: C.ink, line: 3, r: 4 })
        for (const [w, col] of [[11, C.ink], [5, '#D9A05B']]) seg(ctx, bx + dx, floor - 4, bx + dx, -300, col, w)
        for (let k = 0; k < 6; k++) seg(ctx, bx + dx - 5, -100 - 150 * (1 - need(k)), bx + dx + 5, -100 - 150 * (1 - need(k)), C.ink, 3)
        const lick = Math.sin(this.time * 13 + dx) * 3
        for (const [r, col] of [[1, '#FF8F3A'], [0.55, C.yellow]]) {
          ctx.beginPath()
          ctx.moveTo(bx + dx - 9 * r, -302)
          ctx.quadraticCurveTo(bx + dx - 10 * r, -302 - 14 * r, bx + dx + lick * r, -302 - 26 * r)
          ctx.quadraticCurveTo(bx + dx + 10 * r, -302 - 14 * r, bx + dx + 9 * r, -302)
          ctx.closePath()
          ctx.fillStyle = col
          ctx.fill()
          if (r === 1) (ctx.lineWidth = 3), (ctx.strokeStyle = C.ink), ctx.stroke()
        }
      }
      ctx.save()
      ctx.translate(bx, by)
      if (knocked) (ctx.translate(8, 26), ctx.rotate(0.4))
      for (const [w, col] of [[13, C.ink], [7, '#FF5A6B']]) seg(ctx, -66, 0, 66, 0, col, w)
      for (const x of [-40, 0, 40]) seg(ctx, x - 6, 0, x + 6, 0, C.white, 7)
      ctx.restore()
      // The dancer: shoes on the floor, legs, and a body that leans back as the head drops.
      const x = 40 + (bx - 40 + 80) * Math.min(1.3, t / (WALK + UNDER / 2)), head = [x - (down ? 60 : 50 * lean), down ? -104 : -100 - 150 * (1 - lean)], step = me.state === 'walk' ? Math.sin(t * 9) * 8 : 0, hip = [x - lean * 6, floor - 40 + lean * 12]
      for (const s of [-1, 1]) {
        for (const [w, col] of [[13, C.ink], [7, PLAYER_COLOR[pl]]]) seg(ctx, ...hip, x + s * step + 4, floor - 8, col, w)
        box(ctx, x + s * step - 5, floor - 12, 21, 12, C.white, { stroke: C.ink, line: 3, r: 6 })
      }
      for (const [w, col] of [[30, C.ink], [23, PLAYER_COLOR[pl]]]) seg(ctx, ...hip, ...head, col, w)
      for (const s of [-1, 1]) for (const [w, col] of [[11, C.ink], [5, PLAYER_COLOR[pl]]]) seg(ctx, (hip[0] + head[0]) / 2, (hip[1] + head[1]) / 2, (hip[0] + head[0]) / 2 + s * 26, (hip[1] + head[1]) / 2 - 10 - Math.sin(t * 9) * s * 6, col, w)
      ctx.save()
      ctx.translate(...head)
      ctx.rotate(-lean * 1.2)
      blob(ctx, 0, 0, 21, PLAYER_COLOR[pl], { mood: knocked || down ? 'sad' : lean > 0.2 ? 'wow' : 'happy' })
      ctx.restore()
      // How far back you lean; the green part is enough for this bar.
      const gx = 18, gh = 150, n = need(this.n)
      box(ctx, gx, -300, 28, gh, C.cream, { stroke: C.ink, line: 4, r: 12 })
      box(ctx, gx + 3, -297, 22, (1 - n) * gh, '#9BE37E', { r: 8 })
      box(ctx, gx - 5, -300 + gh - lean * gh - 5, 38, 10, lean >= n ? '#6CCB5F' : C.yellow, { stroke: C.ink, line: 3, r: 5 })
      label(ctx, 'lean', gx + 14, -136, 14)
      box(ctx, this.W / 2 - 80, -366, 160, 18, C.ink, { r: 9 })
      if (me.strength > 0.06) box(ctx, this.W / 2 - 77, -363, 154 * me.strength, 12, me.strength > 0.3 ? '#9BE37E' : '#FF5A6B', { r: 6 })
      label(ctx, 'strength', this.W / 2, -338, 13)
      label(ctx, `Round ${this.n + 1} · hold to lean back`, this.W / 2, -38, 16)
    })
  }
}

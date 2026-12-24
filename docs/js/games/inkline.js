// Short of Ink: one line, and only so much ink. Draw it through as many coins as you can, the big ones first. Let go and the line
// is done. The same coins for both; most money after five sheets.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const SHEETS = 5, INK = 430, TIME = 12
const REACH = 19, SIZE = [0, 12, 16, 20], GOLD = ['', '#E9A06B', '#DDE3EC', '#FFD24A']

/** Twelve coins worth one to three, well apart. */
export function coins(random = Math.random) {
  const all = []
  for (const v of [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3]) for (;;) {
    const c = { x: 40 + random() * 298, y: 100 + random() * 258, v }
    if (all.some(o => Math.hypot(o.x - c.x, o.y - c.y) < 48)) continue
    all.push(c)
    break
  }
  return all
}

export class InkLine extends Scene {
  get hint() { return 'Draw one line through the coins before the ink runs out · big coins count three · most after five sheets' }

  build() {
    this.k = 0
    this.sum = [0, 0]
    this.sheet()
  }

  sheet() {
    this.t = 0
    this.coins = coins()
    this.p = PLAYERS.map(() => ({ line: [], ink: INK, id: null, got: new Set(), done: false }))
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || me.done || me.id !== null || l.y < 72 || l.y > 384) return
    Object.assign(me, { id, line: [l], ink: INK })
    this.take(me, l)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || me.done) return
    const l = this.lp(x, y, pl), e = me.line.at(-1), far = Math.hypot(l.x - e.x, l.y - e.y)
    if (far < 4) return
    // Only as far as the ink goes, in small steps so that no coin is jumped over.
    const go = Math.min(far, me.ink), n = Math.ceil(go / 8)
    for (let i = 1; i <= n; i++) { const f = (go / far) * (i / n), p = { x: e.x + (l.x - e.x) * f, y: e.y + (l.y - e.y) * f }; me.line.push(p); this.take(me, p) }
    me.ink -= go
    if (me.ink < 0.5) this.stop(pl)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || me.done) return
    // A slip of the finger is not a line yet.
    if (me.ink > INK - 25) return Object.assign(me, { id: null, line: [], ink: INK, got: new Set() })
    this.stop(pl)
  }

  take(me, p) {
    this.coins.forEach((c, i) => {
      if (me.got.has(i) || Math.hypot(c.x - p.x, c.y - p.y) > REACH) return
      me.got.add(i)
      ;(me.when ??= {})[i] = this.time
      sfx('tick')
    })
  }

  worth(me) { return [...me.got].reduce((n, i) => n + this.coins[i].v, 0) }

  stop(pl) {
    const me = this.p[pl]
    me.done = true
    me.id = null
    this.sum[pl] += this.worth(me)
    sfx('pop')
    buzz(10)
    if (!this.p.every(o => o.done)) return
    this.after(1.6, () => {
      if (++this.k < SHEETS) return this.sheet()
      const [a, b] = this.sum
      this.finish(a === b ? null : a > b ? 0 : 1)
    })
  }

  tick(dt) {
    this.t += dt
    if (this.t > TIME) for (const pl of PLAYERS) if (!this.p[pl].done) this.stop(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, 228, pl), t = this.sp(this.W / 2, 28, pl), b = this.sp(this.W / 2, 54, pl)
      box(ctx, m.x - 172, m.y - 152, 344, 304, '#FFFDF4', { stroke: C.ink, line: 5, r: 14 })
      for (let y = -118; y < 150; y += 28) seg(ctx, m.x - 166, m.y + y, m.x + 166, m.y + y, 'rgba(120,170,220,0.35)', 2)
      this.facing(ctx, this.W / 2, 228, pl, () => { seg(ctx, -140, -148, -140, 148, 'rgba(230,90,110,0.4)', 2); disc(ctx, 128, 118, 9, 'rgba(60,70,150,0.14)', 0, false); disc(ctx, 141, 106, 4, 'rgba(60,70,150,0.14)', 0, false) })
      if (this.live || this.over) this.coins.forEach((c, i) => {
        // Coins lie on the paper; one the line has touched jumps and is ringed in light.
        const p = this.sp(c.x, c.y, pl), got = me.got.has(i), age = got ? this.time - me.when[i] : 9, r = SIZE[c.v] * (1 + Math.sin(age * 18) * Math.exp(-age * 7) * 0.45)
        disc(ctx, p.x + 2, p.y + 4, r, 'rgba(60,40,20,0.25)', 0, false)
        if (got) disc(ctx, p.x, p.y, r + 6, 'rgba(110,220,110,0.55)', 0, false)
        disc(ctx, p.x, p.y, r, GOLD[c.v], 4, false)
        disc(ctx, p.x, p.y, r * 0.74, 'rgba(255,255,255,0.28)', 0, false)
        shine(ctx, p.x, p.y, r)
        label(ctx, `${c.v}`, p.x, p.y, 8 + c.v * 4, { angle: a })
      })
      if (me.line.length > 1) {
        for (const [w, col] of [[9, C.ink], [5.5, PLAYER_COLOR[pl]], [1.6, 'rgba(255,255,255,0.55)']]) {
          ctx.beginPath()
          for (const q of me.line) { const p = this.sp(q.x, q.y, pl); ctx.lineTo(p.x, p.y) }
          ctx.lineWidth = w
          ctx.lineCap = ctx.lineJoin = 'round'
          ctx.strokeStyle = col
          ctx.stroke()
        }
        const e = me.line.at(-1)
        if (!me.done) this.facing(ctx, e.x, e.y, pl, () => {
          // The pen that is drawing it.
          ctx.rotate(0.6)
          for (const [w, col] of [[15, C.ink], [9, PLAYER_COLOR[pl]]]) seg(ctx, 0, -24, 0, -66, col, w)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(7, -20)
          ctx.lineTo(-7, -20)
          ctx.closePath()
          ctx.fillStyle = '#FFD24A'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          seg(ctx, 0, -5, 0, -13, C.ink, 2)
        })
      }
      // What is left in the bottle.
      box(ctx, b.x - 100, b.y - 8, 200, 16, '#E6DFF2', { stroke: C.ink, line: 4, r: 8 })
      const w = 194 * (me.ink / INK)
      if (w > 4) box(ctx, pl ? b.x + 97 - w : b.x - 97, b.y - 5, w, 10, PLAYER_COLOR[pl], { r: 5 })
      label(ctx, `Sheet ${Math.min(SHEETS, this.k + 1)} of ${SHEETS} · you ${this.sum[pl] + (me.done ? 0 : this.worth(me))} · them ${this.sum[1 - pl]} · ${Math.max(0, Math.ceil(TIME - this.t))} s`, t.x, t.y, 17, { angle: a })
    }
  }
}

// Off You Go: a yard full of geese, each facing one way. Tap a goose and it marches straight off, if no other goose is in
// its way; a blocked one honks and costs a moment. The same flocks for both. First to empty three yards.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 5, FLOCKS = [10, 14, 18], FREEZE = 0.9
const CELL = 58, MID = 216
export const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/** The squares in front of a goose on i that looks way d. */
export function ahead(i, d) {
  const out = []
  for (let x = (i % N) + WAYS[d][0], y = Math.floor(i / N) + WAYS[d][1]; x >= 0 && y >= 0 && x < N && y < N; x += WAYS[d][0], y += WAYS[d][1]) out.push(y * N + x)
  return out
}

/** A yard of n geese: -1 or the way one looks. Put in from the last to leave to the first, so that it can be emptied. */
export function flock(n, random = Math.random) {
  for (;;) {
    const yard = Array(N * N).fill(-1)
    let k = 0
    for (; k < n; k++) {
      const all = yard.flatMap((v, i) => (v < 0 ? [0, 1, 2, 3].filter(d => ahead(i, d).every(j => yard[j] < 0)).map(d => [i, d]) : []))
      if (!all.length) break
      // Geese that have others behind them make the yard harder; take the better of two.
      const some = [0, 1].map(() => all[Math.floor(random() * all.length)]).sort((a, b) => ahead(...a).length - ahead(...b).length)
      yard[some[1][0]] = some[1][1]
    }
    if (k === n) return yard
  }
}

export class OffYouGo extends Scene {
  get hint() { return 'Tap a goose with a free way out · first to empty three yards' }

  build() {
    this.all = FLOCKS.map(n => flock(n))
    this.p = PLAYERS.map(() => ({ k: 0, yard: [...this.all[0]], out: [], wrong: -9, at: -1 }))
  }

  xy(i) { return { x: this.W / 2 + ((i % N) - 2) * CELL, y: MID + (Math.floor(i / N) - 2) * CELL } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL) + 2, r = Math.round((l.y - MID) / CELL) + 2, i = r * N + c
    if (!this.live || this.over || this.time - me.wrong < FREEZE || c < 0 || r < 0 || c >= N || r >= N || me.yard[i] < 0) return
    const d = me.yard[i]
    if (ahead(i, d).some(j => me.yard[j] >= 0)) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    me.yard[i] = -1
    me.out = [...me.out.filter(g => this.time - g.t0 < 1), { i, d, t0: this.time }]
    sfx('pop')
    buzz(5)
    if (me.yard.some(v => v >= 0)) return
    sfx('cheer')
    if (me.k === FLOCKS.length - 1) return this.finish(pl)
    me.k++
    me.yard = [...this.all[me.k]]
    this.pop('All gone!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  goose(ctx, x, y, d, pl, angry, go = false) {
    const p = this.sp(x, y, pl)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl) - (d * Math.PI) / 2)
    // Seen from above: webbed feet that paddle on the way out, a tail, folded or beating wings, a long neck.
    const col = angry ? '#FFB3A7' : C.white, step = go ? Math.sin(this.time * 40) * 6 : 0, idle = Math.sin(this.time * 2 + x + y) * 1.5
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.ellipse(-4, 6, 20, 14, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(90,60,30,0.28)'
    ctx.fill()
    for (const s of [-1, 1]) seg(ctx, -4 + s * step, s * 12, 4 + s * step, s * 16, '#FF8A3D', 6)
    ctx.beginPath()
    ctx.moveTo(-14, -9)
    ctx.lineTo(-28, 0)
    ctx.lineTo(-14, 9)
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(-5, 0, 20, 17, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 4
    ctx.stroke()
    for (const s of [-1, 1]) { ctx.save(); if (go) { ctx.translate(-2, s * 10); ctx.rotate(-s * (1 + Math.sin(this.time * 34) * 0.5)); ctx.beginPath(); ctx.ellipse(-14, 0, 17, 8, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke() } else { ctx.beginPath(); ctx.arc(-8, s * 4, 9.5, s > 0 ? 0.1 : -2.4, s > 0 ? 2.4 : -0.1); ctx.lineCap = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(80,90,130,0.5)'; ctx.stroke(); ctx.strokeStyle = C.ink } ctx.restore() }
    box(ctx, 18 + idle, -5, 14, 10, '#FF8A3D', { stroke: C.ink, line: 3, r: 4 })
    seg(ctx, 6, 0, 14 + idle, 0, C.ink, 15)
    seg(ctx, 4, 0, 14 + idle, 0, col, 8.5)
    disc(ctx, 14 + idle, 0, 10, col, 3.5, false)
    for (const s of [-1, 1]) disc(ctx, 17 + idle, s * 4, 1.8, C.ink, 0, false)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = N * CELL, wrong = this.time - me.wrong < FREEZE
      box(ctx, m.x - s / 2 - 4, m.y - s / 2 - 4, s + 8, s + 8, '#E9D3A2', { stroke: '#8A5A3C', line: 7, r: 18 })
      for (let k = 0; k < 16; k++) { const x = m.x - s / 2 + 16 + ((k * 83) % (s - 32)), y = m.y - s / 2 + 14 + ((k * 59) % (s - 28)); for (const t of [-0.5, 0, 0.5]) seg(ctx, x, y, x + Math.sin(t) * 8, y - Math.cos(t) * 8, 'rgba(150,120,60,0.35)', 2.5) }
      // Fence posts, one between every two gaps.
      for (let k = 0; k <= N; k++) for (const e of [-1, 1]) { const t = -s / 2 + k * CELL; for (const [u, v] of [[t, e * (s / 2 + 4)], [e * (s / 2 + 4), t]]) disc(ctx, m.x + u, m.y + v, 6, '#C98A4B', 3) }
      if (this.live || this.over) me.yard.forEach((d, i) => {
        if (d < 0) return
        const q = this.xy(i), shake = wrong && i === me.at ? Math.sin(this.time * 50) * 3 : 0
        this.goose(ctx, q.x + shake, q.y, d, pl, wrong && i === me.at)
      })
      // A goose on its way out leaves the half only to the sides: it fades before the middle line.
      for (const g of me.out) {
        const q = this.xy(g.i), f = (this.time - g.t0) / 0.42, v = f * f * 170
        if (f > 1) continue
        ctx.globalAlpha = 1 - f
        this.goose(ctx, q.x + WAYS[g.d][0] * v, q.y + WAYS[g.d][1] * v, g.d, pl, false, true)
        ctx.globalAlpha = 1
      }
      const t = this.sp(this.W / 2, 36, pl), left = y => y.yard.filter(v => v >= 0).length, them = this.p[1 - pl]
      label(ctx, `Yard ${me.k + 1} of ${FLOCKS.length}, ${left(me)} left · them ${them.k + 1}, ${left(them)}`, t.x, t.y, 17, { angle: a })
    }
  }
}

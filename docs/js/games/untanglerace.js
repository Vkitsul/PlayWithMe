// Untangle Race: both players get the same tangled web of knots and strings. Drag the knots until no two strings
// cross; the first web undone wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'
import { makeWeb, tangled } from './untangle.js'

const R = 14

export class UntangleRace extends Scene {
  get hint() { return 'Drag the knots until no two strings cross · same web for both · first one undone wins' }

  build() {
    this.web = makeWeb()
    const n = this.web.count, ring = Math.min(this.W / 2 - 30, this.H / 2 - 50), c = { x: this.W / 2, y: this.H / 2 + 10 }
    let place
    do {
      const order = [...Array(n).keys()].sort(() => Math.random() - 0.5)
      place = order.map(k => ({ x: c.x + Math.cos((k / n) * Math.PI * 2) * ring, y: c.y + Math.sin((k / n) * Math.PI * 2) * ring }))
    } while (!tangled(place, this.web.edges).size)
    this.p = PLAYERS.map(() => ({ knots: place.map(q => ({ ...q })), drag: null, id: null, twang: [], bad: tangled(place, this.web.edges) }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    const l = this.lp(x, y, pl)
    let best = -1, d = 34
    me.knots.forEach((k, i) => {
      const e = Math.hypot(k.x - l.x, k.y - l.y)
      if (e < d) (d = e), (best = i)
    })
    if (best < 0) return
    Object.assign(me, { drag: best, id })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    const l = this.lp(x, y, pl)
    me.knots[me.drag] = { x: Math.max(R, Math.min(this.W - R, l.x)), y: Math.max(56, Math.min(this.H - R, l.y)) }
    const was = me.bad
    me.bad = tangled(me.knots, this.web.edges)
    // A string that comes free twangs.
    let free = false
    for (const e of was) if (!me.bad.has(e)) (me.twang[e] = this.time), (free = true)
    if (free) sfx(`note${Math.max(0, 3 - Math.floor(me.bad.size / 5))}`)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    Object.assign(me, { drag: null, id: null })
    if (this.over || me.bad.size) return
    sfx('cheer')
    buzz(20)
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      this.web.edges.forEach(([i, j], e) => {
        const p = this.sp(me.knots[i].x, me.knots[i].y, pl), q = this.sp(me.knots[j].x, me.knots[j].y, pl)
        const s = this.time - (me.twang[e] ?? -9), bow = Math.sin(s * 60) * 14 * Math.exp(-s * 5), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, cx = (p.x + q.x) / 2 - ((q.y - p.y) / d) * bow * 2, cy = (p.y + q.y) / 2 + ((q.x - p.x) / d) * bow * 2
        ctx.lineCap = 'round'
        for (const [w, col] of [[8, C.ink], [4.5, me.bad.has(e) ? '#F2526B' : '#7FD45F']]) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(cx, cy, q.x, q.y); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
      })
      me.knots.forEach((k, i) => {
        const p = this.sp(k.x, k.y, pl)
        // Coat buttons; one whose strings are all free turns green.
        const r = me.drag === i ? R + 5 : R, loose = !this.web.edges.some((e, j) => e.includes(i) && me.bad.has(j))
        disc(ctx, p.x, p.y, r, loose ? '#7FD45F' : PLAYER_COLOR[pl], 3.5)
        disc(ctx, p.x, p.y, r * 0.66, 'rgba(255,255,255,0.28)', 0, false)
        for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(ctx, p.x + u * r * 0.24, p.y + v * r * 0.24, r * 0.14, C.ink, 0, false)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.bad.size ? `${me.bad.size} strings crossing` : 'Untangled! Let go', t.x, t.y, 17, { angle: a, fill: me.bad.size ? C.white : '#9BD37E' })
    }
  }
}

// Untangle Race: both players get the same tangled web of knots and strings. Drag the knots until no two strings
// cross; the first web undone wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'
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
    this.p = PLAYERS.map(() => ({ knots: place.map(q => ({ ...q })), drag: null, id: null, bad: tangled(place, this.web.edges) }))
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
    me.bad = tangled(me.knots, this.web.edges)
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
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      this.web.edges.forEach(([i, j], e) => {
        const p = this.sp(me.knots[i].x, me.knots[i].y, pl), q = this.sp(me.knots[j].x, me.knots[j].y, pl)
        seg(ctx, p.x, p.y, q.x, q.y, me.bad.has(e) ? '#E0364F' : '#9BD37E', 4)
      })
      me.knots.forEach((k, i) => {
        const p = this.sp(k.x, k.y, pl)
        disc(ctx, p.x, p.y, me.drag === i ? R + 3 : R, PLAYER_COLOR[pl], 3)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.bad.size ? `${me.bad.size} strings crossing` : 'Untangled! Let go', t.x, t.y, 17, { angle: a, fill: me.bad.size ? C.white : '#9BD37E' })
    }
  }
}

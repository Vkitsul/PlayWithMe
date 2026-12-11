// Window Wash: every window on your side of the building is grubby. Rub a window with your finger to clean it; the
// more you rub, the cleaner it gets. Now and then a pigeon makes one dirty again, the same one for both. First to
// make every window shine wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const COLS = 3, ROWS = 3, RUB = 1 / 2500, BIRD = [5, 9]

export class WindowWash extends Scene {
  get hint() { return 'Rub each window clean with your finger · pigeons make a mess now and then · first to finish' }

  build() {
    this.p = PLAYERS.map(() => ({ dirt: Array(COLS * ROWS).fill(1), rub: new Map() }))
    this.bird = null
    this.nextBird = BIRD[0] + Math.random() * (BIRD[1] - BIRD[0])
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  pane(k) { return { x: this.W / 2 + ((k % COLS) - 1) * 112, y: 90 + Math.floor(k / COLS) * 108, w: 96, h: 92 } }

  hit(l) { return [...Array(COLS * ROWS).keys()].find(k => { const p = this.pane(k); return Math.abs(l.x - p.x) < p.w / 2 && Math.abs(l.y - p.y) < p.h / 2 }) }

  touchDown(id, x, y, pl) { if (this.live && !this.over) this.p[pl].rub.set(id, this.lp(x, y, pl)) }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], last = me.rub.get(id)
    if (!last || !this.live || this.over) return
    const l = this.lp(x, y, pl), k = this.hit(l)
    me.rub.set(id, l)
    if (k === undefined || me.dirt[k] <= 0) return
    me.dirt[k] = Math.max(0, me.dirt[k] - Math.hypot(l.x - last.x, l.y - last.y) * RUB)
    if (me.dirt[k] <= 0) {
      sfx('pop')
      buzz(6)
      if (me.dirt.every(v => v <= 0)) this.finish(pl)
    }
  }

  touchUp(id, x, y, pl) { this.p[pl].rub.delete(id) }

  tick() {
    if (this.t0 === null) this.t0 = this.time
    if (this.time - this.t0 < this.nextBird) return
    // A pigeon drops by the same window on both sides.
    const k = Math.floor(Math.random() * COLS * ROWS)
    for (const me of this.p) me.dirt[k] = Math.min(1, me.dirt[k] + 0.6)
    this.bird = { k, at: this.time }
    this.nextBird = this.time - this.t0 + BIRD[0] + Math.random() * (BIRD[1] - BIRD[0])
    sfx('splat')
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.dirt.forEach((v, k) => {
        const p = this.pane(k), c = this.sp(p.x, p.y, pl)
        box(ctx, c.x - p.w / 2, c.y - p.h / 2, p.w, p.h, '#BFE6FF', { stroke: C.ink, line: 4, r: 6 })
        if (v > 0) box(ctx, c.x - p.w / 2 + 4, c.y - p.h / 2 + 4, p.w - 8, p.h - 8, `rgba(120,95,60,${0.2 + 0.7 * v})`, { r: 4 })
        else box(ctx, c.x - p.w / 2 + 12, c.y - p.h / 2 + 10, 10, p.h - 30, 'rgba(255,255,255,0.8)', { r: 4 })
      })
      if (this.bird && this.time - this.bird.at < 1) {
        const p = this.pane(this.bird.k), c = this.sp(p.x, p.y - 50, pl)
        disc(ctx, c.x, c.y, 14, '#8A8A9A', 2.5)
      }
      const left = me.dirt.filter(v => v > 0).length
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${left} dirty · them ${this.p[1 - pl].dirt.filter(v => v > 0).length}`, l.x, l.y, 15, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}

// One Stroke, an old pen-and-paper puzzle: draw the whole figure without lifting your finger and without going over a line
// twice. Where you start matters. Lift, and you begin again. The same figure for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const GOAL = 5, N = 3
const GAP = 92, LOW = 116

export const line = (a, b) => (a < b ? a * 9 + b : b * 9 + a)

/** A figure of `long` lines between neighbouring dots, made by drawing it in one stroke. */
export function figure(long, random = Math.random) {
  for (;;) {
    const path = [Math.floor(random() * 9)], lines = new Set()
    while (lines.size < long) {
      const a = path.at(-1), next = [...Array(9).keys()].filter(b => b !== a && Math.abs((b % N) - (a % N)) < 2 && Math.abs(Math.floor(b / N) - Math.floor(a / N)) < 2 && !lines.has(line(a, b)))
      if (!next.length) break
      const b = next[Math.floor(random() * next.length)]
      lines.add(line(a, b))
      path.push(b)
    }
    if (lines.size === long && path[0] !== path.at(-1)) return { lines, path }
  }
}

export class OneStroke extends Scene {
  get hint() { return 'Draw the whole figure in one go, no line twice · first to five' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  next() {
    this.fig = figure(Math.min(12, 6 + this.round))
    this.p = PLAYERS.map(() => ({ id: null, path: [], used: new Set(), x: 0, y: 0 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  at(i) { return { x: this.W / 2 + ((i % N) - 1) * GAP, y: LOW + Math.floor(i / N) * GAP } }

  near(l) { return [...Array(9).keys()].find(i => Math.hypot(this.at(i).x - l.x, this.at(i).y - l.y) < 29) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.near(l)
    if (!this.live || this.over || this.hold || me.id !== null || i === undefined) return
    Object.assign(me, { id, path: [i], used: new Set(), ...l })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.near(l)
    if (me.id !== id || this.hold || this.over) return
    Object.assign(me, l)
    const a = me.path.at(-1), k = line(a, i ?? a)
    if (i === undefined || i === a || !this.fig.lines.has(k) || me.used.has(k)) return
    me.used.add(k)
    me.path.push(i)
    sfx(`note${me.used.size % 4}`)
    buzz(6)
    if (me.used.size < this.fig.lines.size) return
    this.score[pl]++
    this.hold = true
    me.id = null
    sfx('cheer')
    this.pop('One stroke!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.5, () => {
      this.hold = false
      this.round++
      this.next()
    })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, { id: null, path: [], used: new Set() })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), dot = i => this.sp(this.at(i).x, this.at(i).y, pl)
      if (this.live || this.over) {
        for (const k of this.fig.lines) { const p = dot(Math.floor(k / 9)), q = dot(k % 9); seg(ctx, p.x, p.y, q.x, q.y, C.ink, 14); seg(ctx, p.x, p.y, q.x, q.y, C.cream, 8) }
        for (const k of me.used) { const p = dot(Math.floor(k / 9)), q = dot(k % 9); seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 9) }
        if (me.id !== null) { const p = dot(me.path.at(-1)), q = this.sp(me.x, me.y, pl); seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 5) }
      }
      for (let i = 0; i < 9; i++) disc(ctx, dot(i).x, dot(i).y, i === me.path.at(-1) ? 15 : 11, i === me.path.at(-1) ? PLAYER_COLOR[pl] : C.white, 4, false)
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · lines ${me.used.size} of ${this.fig.lines.size}`, t.x, t.y, 17, { angle: a })
    }
  }
}

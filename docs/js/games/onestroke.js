// One Stroke, an old pen-and-paper puzzle: draw the whole figure without lifting your finger and without going over a line
// twice. Where you start matters. Lift, and you begin again. The same figure for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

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

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    // A pin board with a wooden rim for each player.
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, LOW + GAP, pl), s = GAP + 44
      box(ctx, p.x - s, p.y - s + 6, s * 2, s * 2, 'rgba(36,20,10,0.4)', { r: 22 })
      box(ctx, p.x - s, p.y - s, s * 2, s * 2, '#A5693B', { stroke: C.ink, line: 5, r: 22 })
      box(ctx, p.x - s + 11, p.y - s + 11, s * 2 - 22, s * 2 - 22, '#2F6E5A', { stroke: 'rgba(36,33,59,0.6)', line: 3, r: 14 })
    }
  }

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
        for (const k of this.fig.lines) { const p = dot(Math.floor(k / 9)), q = dot(k % 9); seg(ctx, p.x, p.y, q.x, q.y, 'rgba(20,50,40,0.6)', 14); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.setLineDash([1, 11]); ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = C.cream; ctx.stroke(); ctx.setLineDash([]) }
        // The yarn wound so far, twisted, and its loose end up to the finger.
        const yarn = (p, q, sag = 0) => { for (const [w, col, dash] of [[15, C.ink, []], [9.5, PLAYER_COLOR[pl], []], [9.5, 'rgba(255,255,255,0.4)', [3, 7]]]) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo((p.x + q.x) / 2 + sag, (p.y + q.y) / 2 + sag, q.x, q.y); ctx.setLineDash(dash); ctx.lineCap = dash.length ? 'butt' : 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() } ctx.setLineDash([]) }
        for (const k of me.used) yarn(dot(Math.floor(k / 9)), dot(k % 9))
        if (me.id !== null) { const q = this.sp(me.x, me.y, pl); yarn(dot(me.path.at(-1)), q, Math.sin(this.time * 9) * 7); disc(ctx, q.x, q.y, 9, PLAYER_COLOR[pl], 3.5) }
      }
      for (let i = 0; i < 9; i++) { const q = dot(i), end = i === me.path.at(-1), r = end ? 15 + Math.sin(this.time * 9) : 11; disc(ctx, q.x + 2, q.y + 5, r, 'rgba(12,34,28,0.45)', 0, false); disc(ctx, q.x, q.y, r, end ? PLAYER_COLOR[pl] : '#F2E3C6', 4, false); shine(ctx, q.x, q.y, r) }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · lines ${me.used.size} of ${this.fig.lines.size}`, t.x, t.y, 17, { angle: a })
    }
  }
}

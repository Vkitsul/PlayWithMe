// Tube Race: both get the same tubes from Color Tubes (games/tubes.js). Tap a tube, then another, to pour its top
// colour across, onto the same colour or into an empty tube. First to sort every tube wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'
import { deal, pour, solved } from './tubes.js'

const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A'], CAP = 4

export class TubeRace extends Scene {
  get hint() { return 'Tap a tube, then another, to pour the top colour · same colour or an empty tube only · first to sort them all' }

  build() {
    const start = deal()
    this.p = PLAYERS.map(() => ({ tubes: start.map(t => [...t]), pick: -1, pours: 0 }))
    this.tw = Math.min(44, (this.W - 20) / start.length)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  tubeX(k) { return this.W / 2 + (k - (this.p[0].tubes.length - 1) / 2) * this.tw }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || l.y < 80 || l.y > 300) return
    const k = me.tubes.findIndex((_, j) => Math.abs(this.tubeX(j) - l.x) < this.tw / 2)
    if (k < 0) return
    if (me.pick < 0) {
      if (!me.tubes[k].length) return
      me.pick = k
      return sfx('tick')
    }
    if (k === me.pick) return (me.pick = -1)
    const from = me.pick, moved = pour(me.tubes, from, k)
    if (moved) me.flow = { from, to: k, col: me.tubes[k].at(-1), t: this.time }
    me.pick = -1
    if (!moved) {
      sfx('thud')
      return buzz(20)
    }
    me.pours++
    sfx('pop')
    if (solved(me.tubes) && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  /** One glass tube standing on (0, 0): its layers of juice, a lighter surface, bubbles and a gleam. */
  tube(ctx, t, k) {
    const w = this.tw - 8, h = CAP * 28 + 16
    const glass = () => { ctx.beginPath(); ctx.moveTo(-w / 2, -h); ctx.lineTo(-w / 2, -w / 2); ctx.arc(0, -w / 2, w / 2, Math.PI, 0, true); ctx.lineTo(w / 2, -h) }
    glass()
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.fill()
    ctx.save()
    ctx.clip()
    t.forEach((col, j) => {
      ctx.fillStyle = COLORS[col]
      ctx.fillRect(-w / 2, -4 - (j + 1) * 28, w, j ? 28.5 : 34)
      const u = (this.time * 0.35 + j * 0.37 + k * 0.21) % 1
      disc(ctx, Math.sin(k * 3 + j) * w * 0.2, -8 - j * 28 - u * 20, 2.4, 'rgba(255,255,255,0.45)', 0, false)
    })
    if (t.length) { ctx.beginPath(); ctx.ellipse(0, -4 - t.length * 28, w / 2, 4 + Math.sin(this.time * 3 + k) * 0.8, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill() }
    seg(ctx, -w / 2 + 7, -h + 12, -w / 2 + 7, -w / 2, 'rgba(255,255,255,0.4)', 4)
    ctx.restore()
    glass()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    box(ctx, -w / 2 - 4, -h - 4, w + 8, 8, '#E9F3FF', { stroke: C.ink, line: 3, r: 4 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), u = me.flow ? (this.time - me.flow.t) / 0.45 : 1, pouring = u < 1 ? me.flow.from : -1
      // A wooden rack holds them.
      const rack = this.sp(this.W / 2, 104, pl), wide = me.tubes.length * this.tw + 14
      box(ctx, rack.x - wide / 2, rack.y - 11, wide, 26, '#C98A4B', { stroke: C.ink, line: 4, r: 10 })
      me.tubes.forEach((t, k) => {
        if (k === pouring) return
        const up = me.pick === k ? 16 + Math.sin(this.time * 9) * 2 : 0, full = t.length === CAP && t.every(c => c === t[0])
        this.facing(ctx, this.tubeX(k), 104 + up, pl, () => {
          if (full) { ctx.globalAlpha = 0.35 + 0.15 * Math.sin(this.time * 5); box(ctx, -this.tw / 2, -136, this.tw, 144, C.yellow, { r: 18 }); ctx.globalAlpha = 1 }
          this.tube(ctx, t, k)
        })
      })
      // The tube that is being emptied tips over the other, and a stream runs down.
      if (pouring >= 0) {
        const f = me.flow, side = f.from < f.to ? -1 : 1, lean = Math.sin(u * Math.PI)
        this.facing(ctx, this.tubeX(f.to), 104, pl, () => { if (u > 0.2 && u < 0.85) seg(ctx, side * 3, -148, 0, -20 - me.tubes[f.to].length * 26, COLORS[f.col], 9) })
        const x = this.tubeX(f.from) + (this.tubeX(f.to) + side * 92 - this.tubeX(f.from)) * lean
        this.facing(ctx, x, 104 + lean * 92, pl, () => { ctx.rotate(-side * lean * 1.15); this.tube(ctx, me.tubes[f.from], f.from) })
      }
      const done = me.tubes.filter(t => t.length === CAP && t.every(c => c === t[0])).length
      const them = this.p[1 - pl].tubes.filter(t => t.length === CAP && t.every(c => c === t[0])).length
      const tx = this.sp(this.W / 2, 40, pl)
      label(ctx, `${done} of ${COLORS.length} sorted · them ${them}`, tx.x, tx.y, 17, { angle: a })
    }
  }
}

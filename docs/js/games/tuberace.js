// Tube Race: both get the same tubes from Color Tubes (games/tubes.js). Tap a tube, then another, to pour its top
// colour across, onto the same colour or into an empty tube. First to sort every tube wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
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
    const moved = pour(me.tubes, me.pick, k)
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

  draw(ctx) {
    const lh = 30
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.tubes.forEach((t, k) => {
        const up = me.pick === k ? 16 : 0, base = 110 + up
        const c = this.sp(this.tubeX(k), base + (CAP * lh) / 2, pl)
        box(ctx, c.x - this.tw / 2 + 4, c.y - (CAP * lh) / 2 - 6, this.tw - 8, CAP * lh + 12, 'rgba(255,255,255,0.35)', { stroke: C.ink, line: 3, r: 12 })
        t.forEach((col, j) => {
          const p = this.sp(this.tubeX(k), base + 6 + (j + 0.5) * (lh - 2), pl)
          box(ctx, p.x - this.tw / 2 + 8, p.y - (lh - 4) / 2, this.tw - 16, lh - 4, COLORS[col], { r: 6 })
        })
      })
      const done = me.tubes.filter(t => t.length === CAP && t.every(c => c === t[0])).length
      const them = this.p[1 - pl].tubes.filter(t => t.length === CAP && t.every(c => c === t[0])).length
      const tx = this.sp(this.W / 2, 40, pl)
      label(ctx, `${done} of ${COLORS.length} sorted · them ${them}`, tx.x, tx.y, 17, { angle: a })
    }
  }
}

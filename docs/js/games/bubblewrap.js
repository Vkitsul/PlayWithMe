// Bubble Wrap: both get the same sheet. Tap bubbles to pop them; tough ones (darker) need two taps, and a gold one pops
// its whole row. First to pop every bubble wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const COLS = 6, ROWS = 7, TOUGH = 0.25, GOLD = 2

/** The sheet: how many taps each bubble needs (1 or 2), and which are gold. */
export function sheet(random = Math.random) {
  const cells = Array.from({ length: COLS * ROWS }, () => ({ hp: random() < TOUGH ? 2 : 1, gold: false }))
  for (let g = 0; g < GOLD; g++) cells[Math.floor(random() * cells.length)].gold = true
  return cells
}

export class BubbleWrap extends Scene {
  get hint() { return 'Tap to pop · dark bubbles need two taps · a gold bubble pops its whole row · first to pop them all' }

  build() {
    const s = sheet()
    this.p = PLAYERS.map(() => ({ cells: s.map(c => ({ ...c })) }))
    this.k = Math.min(52, (this.W - 30) / COLS, (this.H - 110) / ROWS)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * this.k, y: 80 + Math.floor(i / COLS) * this.k } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const i = me.cells.findIndex((c, j) => c.hp > 0 && Math.hypot(this.at(j).x - l.x, this.at(j).y - l.y) < this.k * 0.48)
    if (i < 0) return
    const c = me.cells[i]
    c.hp--
    if (c.hp > 0) return sfx('tick')
    const s = this.sp(this.at(i).x, this.at(i).y, pl)
    this.puff(s.x, s.y, '#DDEFFF', 5, 3)
    sfx('pop')
    buzz(5)
    if (c.gold) {
      const row = Math.floor(i / COLS)
      for (let j = row * COLS; j < row * COLS + COLS; j++) me.cells[j].hp = 0
      sfx('cheer')
    }
    if (me.cells.every(q => q.hp <= 0) && !this.over) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.cells.forEach((c, i) => {
        const p = this.sp(this.at(i).x, this.at(i).y, pl), r = this.k * 0.42
        if (c.hp <= 0) return disc(ctx, p.x, p.y, r * 0.6, 'rgba(255,255,255,0.25)', 0, false)
        disc(ctx, p.x, p.y, r, c.gold ? '#FFC93D' : c.hp > 1 ? '#8FB8E0' : '#DDEFFF', 2.5, true)
      })
      const left = me.cells.filter(c => c.hp > 0).length, them = this.p[1 - pl].cells.filter(c => c.hp > 0).length
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `${left} left · them ${them}`, t.x, t.y, 17, { angle: a })
    }
  }
}

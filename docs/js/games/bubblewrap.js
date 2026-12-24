// Bubble Wrap: both get the same sheet. Tap bubbles to pop them; tough ones (darker) need two taps, and a gold one pops
// its whole row. First to pop every bubble wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg, shine } from '../draw.js'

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

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    // A clear sheet with welded seams.
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 80 + ((ROWS - 1) * this.k) / 2, pl), w = COLS * this.k + 14, h = ROWS * this.k + 12
      box(ctx, p.x - w / 2, p.y - h / 2, w, h, 'rgba(210,232,255,0.4)', { stroke: 'rgba(255,255,255,0.8)', line: 3, r: 14 })
      for (const s of [-0.3, 0.1, 0.36]) seg(ctx, p.x + w * s, p.y - h / 2 + 8, p.x + w * (s - 0.12), p.y + h / 2 - 8, 'rgba(255,255,255,0.14)', 16)
    }
  }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * this.k, y: 80 + Math.floor(i / COLS) * this.k } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const i = me.cells.findIndex((c, j) => c.hp > 0 && Math.hypot(this.at(j).x - l.x, this.at(j).y - l.y) < this.k * 0.48)
    if (i < 0) return
    const c = me.cells[i]
    c.hp--
    c.hit = this.time
    if (c.hp > 0) return sfx('tick')
    const s = this.sp(this.at(i).x, this.at(i).y, pl)
    this.puff(s.x, s.y, '#DDEFFF', 5, 3)
    sfx('pop')
    buzz(5)
    if (c.gold) {
      const row = Math.floor(i / COLS)
      for (let j = row * COLS; j < row * COLS + COLS; j++) {
        if (me.cells[j].hp > 0) { const q = this.sp(this.at(j).x, this.at(j).y, pl); this.spark(q.x, q.y, 0.5, C.yellow); me.cells[j].hit = this.time }
        me.cells[j].hp = 0
      }
      sfx('cheer')
    }
    if (me.cells.every(q => q.hp <= 0) && !this.over) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.cells.forEach((c, i) => {
        const p = this.sp(this.at(i).x, this.at(i).y, pl), r = this.k * 0.42
        const age = this.time - (c.hit ?? -9)
        if (c.hp <= 0) {
          // Flat and crumpled; a ring jumps off as it goes.
          disc(ctx, p.x, p.y, r * 0.86, 'rgba(60,80,130,0.25)', 0, false)
          for (let q = 0; q < 4; q++) { const t = i * 1.3 + q * 1.6; seg(ctx, p.x + Math.cos(t) * r * 0.25, p.y + Math.sin(t) * r * 0.25, p.x + Math.cos(t + 0.3) * r * 0.75, p.y + Math.sin(t + 0.3) * r * 0.75, 'rgba(255,255,255,0.5)', 2.5) }
          if (age < 0.25) { ctx.beginPath(); ctx.arc(p.x, p.y, r * (1 + age * 3), 0, Math.PI * 2); ctx.lineWidth = 5 * (1 - age * 4); ctx.strokeStyle = C.white; ctx.stroke() }
          return
        }
        const sq = Math.sin(age * 34) * Math.exp(-age * 9) * 0.22
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(1 + sq, 1 - sq)
        disc(ctx, 0, 4, r, 'rgba(30,40,90,0.3)', 0, false)
        disc(ctx, 0, 0, r, c.gold ? '#FFC93D' : c.hp > 1 ? '#7FAEDD' : '#D3EAFF', 2.5, true)
        disc(ctx, 0, 1, r * 0.72, 'rgba(255,255,255,0.22)', 0, false)
        if (c.hp > 1) { ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(36,33,59,0.35)'; ctx.stroke() }
        ctx.beginPath()
        ctx.arc(0, 0, r * 0.68, 0.4, 1.3)
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'
        ctx.stroke()
        shine(ctx, 0, 0, r)
        ctx.restore()
      })
      const left = me.cells.filter(c => c.hp > 0).length, them = this.p[1 - pl].cells.filter(c => c.hp > 0).length
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `${left} left · them ${them}`, t.x, t.y, 17, { angle: a })
    }
  }
}

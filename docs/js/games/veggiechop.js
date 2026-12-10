// Veggie Chop: vegetables pop up on your side; swipe through them to chop them. Carrots and the rest are 1 point,
// a golden pumpkin is 3, and chopping a stone costs 2. Most points when time runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const TIME = 40, R = 22
const G = 760
const KINDS = [
  { pts: 1, c: '#FF8F3A', e: '🥕' }, { pts: 1, c: '#6CCB5F', e: '🥦' }, { pts: 1, c: '#B98CFF', e: '🍆' },
  { pts: 1, c: '#FF5A6B', e: '🍅' }, { pts: 3, c: '#FFC93D', e: '🎃' }, { pts: -2, c: '#8C8C99', e: '🪨' },
]

/** Distance from point (x, y) to the segment a-b. */
export function toSegment(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(a.x + dx * t - x, a.y + dy * t - y)
}

export class VeggieChop extends Scene {
  get hint() { return 'Swipe through the vegetables · golden pumpkins are 3 · never chop a stone' }

  build() {
    this.items = []
    this.score = [0, 0]
    this.cuts = new Map()
    this.trails = []
    this.left = TIME
    this.next = [0, 0]
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) { this.cuts.set(id, { pl, ...this.lp(x, y, pl) }) }
  touchUp(id) { this.cuts.delete(id) }

  touchMove(id, x, y) {
    const c = this.cuts.get(id)
    if (!c || !this.live || this.over) return
    const b = this.lp(x, y, c.pl)
    this.trails.push({ pl: c.pl, a: { x: c.x, y: c.y }, b, t0: this.time })
    for (const it of this.items) {
      if (it.pl !== c.pl || it.cut || toSegment(it.x, it.y, c, b) > R) continue
      it.cut = this.time
      this.score[c.pl] += it.pts
      sfx(it.pts > 0 ? 'pop' : 'thud')
      buzz(it.pts > 0 ? 6 : 30)
      const p = this.sp(it.x, it.y, c.pl)
      this.puff(p.x, p.y, it.c, 10, 6)
    }
    Object.assign(c, b)
  }

  tick(dt) {
    for (const pl of PLAYERS) if (this.time > this.next[pl]) {
      const k = KINDS[Math.floor(Math.random() * KINDS.length)]
      this.items.push({ pl, ...k, x: 40 + Math.random() * (this.W - 80), y: -R, vx: (Math.random() - 0.5) * 120, vy: 620 + Math.random() * 180, cut: 0 })
      this.next[pl] = this.time + 0.45 + Math.random() * 0.4
    }
    for (const it of this.items) {
      it.x += it.vx * dt
      it.y += it.vy * dt
      it.vy -= G * dt
    }
    this.items = this.items.filter(it => it.y > -R * 2 && (!it.cut || this.time - it.cut < 0.4))
    this.trails = this.trails.filter(t => this.time - t.t0 < 0.15)
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.score
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const it of this.items) {
      const p = this.sp(it.x, it.y, it.pl), a = this.angle(it.pl)
      if (it.cut) {
        const k = (this.time - it.cut) * 60
        disc(ctx, p.x - k, p.y, R * 0.6, it.c, 2)
        disc(ctx, p.x + k, p.y, R * 0.6, it.c, 2)
        continue
      }
      disc(ctx, p.x, p.y, R, it.c, 3)
      label(ctx, it.e, p.x, p.y, R * 1.1, { angle: a, outline: null })
    }
    for (const t of this.trails) {
      const a = this.sp(t.a.x, t.a.y, t.pl), b = this.sp(t.b.x, t.b.y, t.pl)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineWidth = 6
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const t = this.sp(40, 30, pl)
      label(ctx, `${this.score[pl]}`, t.x, t.y, 26, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 34)
  }
}

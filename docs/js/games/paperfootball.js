// Paper Football: take turns flicking a folded paper triangle across the table. Stop it hanging over the far edge
// for a touchdown (3), or inside the end zone for 1; off the table scores nothing. Five flicks each; most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const FLICKS = 5, ZONE = 150, EDGE = 34
const FRICTION = 1.9, STOP = 14

/** Points for a paper that stopped `d` px from the far edge (negative: off the table). */
export const points = d => (d < 0 ? 0 : d <= EDGE ? 3 : d <= ZONE ? 1 : 0)

export class PaperFootball extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick the paper toward the far edge · hanging over it is a touchdown' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.score = [0, 0]
    this.flicks = [0, 0]
    this.paper = null
    this.swipe = null
  }

  /** The far edge of the table, in the flicker's own coordinates. */
  get far() { return this.H * 2 }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    // An end zone and an edge line at each end of the table.
    for (const pl of PLAYERS) {
      const z = this.sp(this.W / 2, this.far - ZONE / 2, pl), e = this.sp(this.W / 2, this.far - EDGE / 2, pl)
      box(ctx, this.field.x + 10, z.y - ZONE / 2, this.w - 20, ZONE, 'rgba(255,255,255,0.22)', { stroke: 'rgba(255,255,255,0.5)', line: 2, r: 8 })
      box(ctx, this.field.x + 10, e.y - EDGE / 2, this.w - 20, EDGE, 'rgba(255,201,61,0.55)', { r: 6 })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.paper || pl !== this.turn) return
    this.swipe = { id, x, y, t: this.time }
  }

  touchUp(id, x, y) {
    const s = this.swipe
    if (!s || s.id !== id) return
    this.swipe = null
    const pl = this.turn, dt = Math.max(0.05, this.time - s.t)
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < 100) return
    const k = Math.min(1, 2600 / Math.hypot(vx, vy))
    this.paper = { pl, x: this.W / 2, y: 70, vx: vx * k, vy: vy * k, spin: 0 }
    sfx('tap')
    buzz(8)
  }

  tick(dt) {
    const p = this.paper
    if (!p) return
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.spin += (Math.abs(p.vx) + p.vy) * dt * 0.01
    const f = Math.exp(-FRICTION * dt)
    p.vx *= f
    p.vy *= f
    const off = p.y > this.far + 6 || p.x < 0 || p.x > this.W
    if (!off && Math.hypot(p.vx, p.vy) > STOP) return
    const pts = off ? 0 : points(this.far - p.y)
    this.paper = null
    this.score[p.pl] += pts
    this.flicks[p.pl]++
    sfx(pts === 3 ? 'cheer' : pts ? 'pop' : 'splat')
    this.pop(off ? 'Off the table' : pts === 3 ? 'Touchdown! +3' : pts ? '+1' : 'Short', { players: PLAYERS, size: 30, color: pts ? PLAYER_COLOR[p.pl] : C.white, hold: 0.4 })
    if (this.flicks.every(n => n >= FLICKS)) {
      const [a, b] = this.score
      return this.after(1, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
    this.turn = 1 - p.pl
  }

  draw(ctx) {
    const p = this.paper
    const show = p ?? (this.over ? null : { pl: this.turn, x: this.W / 2, y: 70, spin: 0 })
    if (show) {
      const q = this.sp(show.x, show.y, show.pl)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(show.pl) + show.spin)
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.lineTo(20, 14)
      ctx.lineTo(-20, 14)
      ctx.closePath()
      ctx.fillStyle = '#FFFDF7'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
    }
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 128, pl), a = this.angle(pl)
      label(ctx, `${this.score[pl]} pts · ${FLICKS - this.flicks[pl]} flicks left`, t.x, t.y, 16, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, p ? 'Sliding…' : 'Flick it!')
  }
}

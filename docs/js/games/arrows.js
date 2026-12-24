// Arrow Rush: an arrow pops up on both sides. Swipe the way it points before the other player does; a red arrow
// means swipe the opposite way. A wrong swipe sits you out until the next arrow. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

const GOAL = 7, SWIPE = 36
/** Directions in local coordinates: up is toward the other player. */
const DIRS = [{ x: 0, y: 1, a: -Math.PI / 2 }, { x: 1, y: 0, a: 0 }, { x: 0, y: -1, a: Math.PI / 2 }, { x: -1, y: 0, a: Math.PI }]

/** Local swipe direction index, or -1 if too short. */
export function swipeDir(dx, dy) {
  if (Math.hypot(dx, dy) < SWIPE) return -1
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2
}

export class ArrowRush extends Scene {
  get hint() { return 'Swipe the way the arrow points · red arrow: the other way' }

  build() {
    this.score = [0, 0]
    this.arrow = null
    this.out = [false, false]
    this.starts = new Map()
  }

  begin() { this.next() }

  next() {
    this.arrow = null
    this.out = [false, false]
    this.after(0.7 + Math.random() * 1.1, () => {
      if (this.over) return
      this.arrow = { dir: Math.floor(Math.random() * 4), flip: this.score[0] + this.score[1] > 1 && Math.random() < 0.3, t0: this.time }
      sfx('tick')
    })
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  touchDown(id, x, y, pl) { this.starts.set(id, { x, y, pl }) }

  touchMove(id, x, y) {
    const st = this.starts.get(id)
    if (!st) return
    // Swipes go in local coordinates so each player's "up" points at the other player.
    const a = this.lp(st.x, st.y, st.pl), b = this.lp(x, y, st.pl), d = swipeDir(b.x - a.x, b.y - a.y)
    if (d < 0) return
    this.starts.delete(id)
    this.swipe(st.pl, d)
  }

  touchUp(id) { this.starts.delete(id) }

  swipe(pl, d) {
    const a = this.arrow
    if (!a || this.out[pl] || this.over) return
    const want = a.flip ? (a.dir + 2) % 4 : a.dir
    if (d !== want) {
      this.out[pl] = true
      buzz(25)
      sfx('splat')
      this.pop('Wrong way!', { players: [pl], size: 30, color: '#FF7A85', hold: 0.2, at: { x: this.W / 2, y: this.H * 0.3 } })
      if (this.out[1 - pl]) this.next()
      return
    }
    this.score[pl]++
    this.arrow = null
    buzz(12)
    sfx('pop')
    this.pop('Got it!', { players: [pl], size: 32, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: this.H * 0.3 } })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.next()
  }

  draw(ctx) {
    const a = this.arrow
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.H * 0.6, pl)
      // An arcade screen in its cabinet frame.
      const lit = a && !this.out[pl], rim = lit ? (a.flip ? '#FF5A6B' : '#6CCB5F') : '#6F6A8C'
      box(ctx, p.x - 96, p.y - 88, 192, 192, 'rgba(10,20,40,0.4)', { r: 40 })
      box(ctx, p.x - 96, p.y - 96, 192, 192, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 40 })
      for (let n = 0; n < 28; n++) { const t = (n / 28) * 4, e = Math.floor(t), f = (t - e) * 164 - 82, [x, y] = [[f, -86], [86, f], [-f, 86], [-86, -f]][e], on = (n + Math.floor(this.time * 6)) % 4 === 0; disc(ctx, p.x + x, p.y + y, 3.6, on ? '#FFFBD6' : C.yellow, 1.5, false) }
      box(ctx, p.x - 76, p.y - 76, 152, 152, '#1D1A33', { stroke: C.ink, line: 4, r: 26 })
      box(ctx, p.x - 70, p.y - 70, 140, 140, 'rgba(0,0,0,0)', { stroke: rim, line: 3, r: 22 })
      for (let y = -60; y < 66; y += 12) seg(ctx, p.x - 62, p.y + y, p.x + 62, p.y + y, 'rgba(140,150,255,0.09)', 3)
      if (a && !this.out[pl]) {
        const k = Math.min(1, (this.time - a.t0) / 0.12)
        ctx.save()
        ctx.translate(p.x, p.y)
        // A local direction turned into the screen: Red's half is upside down.
        ctx.rotate(DIRS[a.dir].a + this.angle(pl))
        // It springs out of the screen and leans the way it points.
        const age = this.time - a.t0, big = k * (1 + Math.sin(age * 16) * Math.exp(-age * 6) * 0.25), nod = Math.max(0, Math.sin(age * 7)) * 7
        ctx.scale(big, big)
        ctx.translate(nod, 0)
        ctx.beginPath()
        ctx.moveTo(56, 0)
        ctx.lineTo(4, -44)
        ctx.lineTo(4, -18)
        ctx.lineTo(-52, -18)
        ctx.lineTo(-52, 18)
        ctx.lineTo(4, 18)
        ctx.lineTo(4, 44)
        ctx.closePath()
        const col = a.flip ? '#FF5A6B' : '#6CCB5F'
        ctx.lineJoin = 'round'
        ctx.shadowColor = col
        ctx.shadowBlur = 26
        ctx.fillStyle = col
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.lineWidth = 7
        ctx.strokeStyle = C.ink
        ctx.stroke()
        // Bulbs that run toward the point.
        for (let n = 0; n < 6; n++) { const on = Math.floor(this.time * 12) % 6 === n; disc(ctx, -42 + n * 16, 0, on ? 6 : 4.5, on ? '#FFFBD6' : 'rgba(255,255,255,0.45)', 0, false) }
        ctx.restore()
      }
      if (this.out[pl]) label(ctx, 'Wait for the next one', p.x, p.y, 17, { angle: this.angle(pl) })
      const q = this.sp(this.W / 2, this.H * 0.6 + 112, pl)
      if (a?.flip && !this.out[pl]) label(ctx, 'Other way!', q.x, q.y, 20, { angle: this.angle(pl), fill: '#FFB3BB' })
    }
    this.drawScore(ctx, this.score, this.H * 0.18, 24, this.W - 46)
  }
}

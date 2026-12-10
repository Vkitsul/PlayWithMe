// Arrow Rush: an arrow pops up on both sides. Swipe the way it points before the other player does; a red arrow
// means swipe the opposite way. A wrong swipe sits you out until the next arrow. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'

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
      box(ctx, p.x - 80, p.y - 80, 160, 160, this.out[pl] ? 'rgba(36,33,59,0.5)' : 'rgba(255,255,255,0.12)', { stroke: C.ink, line: 4, r: 34 })
      if (a && !this.out[pl]) {
        const k = Math.min(1, (this.time - a.t0) / 0.12)
        ctx.save()
        ctx.translate(p.x, p.y)
        // A local direction turned into the screen: Red's half is upside down.
        ctx.rotate(DIRS[a.dir].a + this.angle(pl))
        ctx.scale(k, k)
        ctx.beginPath()
        ctx.moveTo(56, 0)
        ctx.lineTo(4, -44)
        ctx.lineTo(4, -18)
        ctx.lineTo(-52, -18)
        ctx.lineTo(-52, 18)
        ctx.lineTo(4, 18)
        ctx.lineTo(4, 44)
        ctx.closePath()
        ctx.fillStyle = a.flip ? '#FF5A6B' : '#6CCB5F'
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
      if (this.out[pl]) label(ctx, 'Wait for the next one', p.x, p.y, 17, { angle: this.angle(pl) })
      const q = this.sp(this.W / 2, this.H * 0.6 + 112, pl)
      if (a?.flip && !this.out[pl]) label(ctx, 'Other way!', q.x, q.y, 20, { angle: this.angle(pl), fill: '#FFB3BB' })
    }
    this.drawScore(ctx, this.score, this.H * 0.18, 24, this.W - 46)
  }
}

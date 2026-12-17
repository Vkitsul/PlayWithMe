// Broom Balance: the broom stands upside down on your hand. Drag left and right to keep the hand under it; the longer it
// lasts, the heavier it pulls. Whose broom falls first loses the round. First to win three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label, runner, seg } from '../draw.js'

export const GOAL = 3, LONG = 200
const HAND = 96, SPEED = 900

/** One step of the broom: its head hangs on a stick of fixed length above the hand at x. */
export function sway(b, x, dt, pull) {
  const vx = (b.x - b.px) * 0.999, vy = (b.y - b.py) * 0.999
  let nx = b.x + vx, ny = b.y + vy - pull * dt * dt
  const d = Math.hypot(nx - x, ny - HAND)
  nx = x + ((nx - x) / d) * LONG
  ny = HAND + ((ny - HAND) / d) * LONG
  Object.assign(b, { px: b.x, py: b.y, x: nx, y: ny })
}

/** Standing nearly straight over x. */
export const stand = (x, lean) => { const y = HAND + Math.sqrt(LONG * LONG - lean * lean); return { x: x + lean, y, px: x + lean, py: y } }
export const fallen = b => b.y < HAND + LONG * 0.35

export class BroomBalance extends Scene {
  get hint() { return 'Drag left and right to keep the broom up · whose broom falls first loses the round · first to three' }

  build() {
    this.score = [0, 0]
    this.p = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, id: null, from: 0 }))
    this.round()
  }

  round() {
    this.t = -1
    const lean = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 5)
    for (const me of this.p) Object.assign(me, { b: stand(me.x, lean), down: false })
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== null) return
    Object.assign(me, { id, from: this.lp(x, y, pl).x - me.want })
  }

  touchMove(id, x, y, pl) { const me = this.p[pl]; if (me.id === id) me.want = Math.max(24, Math.min(this.W - 24, this.lp(x, y, pl).x - me.from)) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    this.t += dt
    for (const me of this.p) {
      const was = me.x
      me.x += Math.max(-SPEED * dt, Math.min(SPEED * dt, me.want - me.x))
      // Until the round starts the broom is held and goes along with the hand.
      if (this.t < 0 && !this.waiting) { me.b.x += me.x - was; me.b.px = me.b.x; continue }
      if (me.down) continue
      for (let k = 1; k <= 4; k++) sway(me.b, was + ((me.x - was) * k) / 4, dt / 4, 260 + 40 * Math.max(0, this.t))
      me.down = fallen(me.b)
    }
    if (this.waiting || !this.p.some(me => me.down)) return
    const [a, b] = this.p.map(me => me.down)
    sfx('thud')
    buzz(20)
    if (a !== b) {
      const w = a ? 1 : 0
      this.score[w]++
      this.pop('Still standing!', { players: [w], size: 30, color: PLAYER_COLOR[w], hold: 0.3 })
      if (this.score[w] >= GOAL) return this.finish(w)
    }
    this.waiting = true
    this.after(1.2, () => { this.waiting = false; this.round() })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), h = this.sp(me.x, HAND - 8, pl), f = this.sp(me.x, HAND, pl), x = me.b.x - me.x, y = me.b.y - HAND, at = (u, v) => this.sp(me.x + (x * u) / LONG - (y * v) / LONG, HAND + (y * u) / LONG + (x * v) / LONG, pl)
      const top = at(LONG - 30, 0)
      for (const [w, col] of [[13, C.ink], [7, '#C98A4B']]) seg(ctx, f.x, f.y, top.x, top.y, col, w)
      for (const v of [-18, -9, 0, 9, 18]) { const p = at(LONG - 34, v * 0.5), q = at(LONG + 18, v); seg(ctx, p.x, p.y, q.x, q.y, C.ink, 13) }
      for (const v of [-18, -9, 0, 9, 18]) { const p = at(LONG - 34, v * 0.5), q = at(LONG + 18, v); seg(ctx, p.x, p.y, q.x, q.y, '#FFD34D', 7) }
      const r1 = at(LONG - 34, -14), r2 = at(LONG - 34, 14)
      seg(ctx, r1.x, r1.y, r2.x, r2.y, '#E0364F', 7)
      // The mascot looks up at the broom it balances on its head.
      runner(ctx, h.x, h.y + (pl ? -12 : 12), 24, PLAYER_COLOR[pl], { angle: a, stride: me.x * 0.1, look: top, mood: Math.abs(x) > LONG * 0.45 ? 'wow' : 'happy' })
      if (Math.abs(x) > LONG * 0.45) for (const v of [26, 36]) { const p = at(LONG - 10, Math.sign(x) * v), q = at(LONG - 46, Math.sign(x) * v); seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,90,107,0.8)', 4) }
      const t = this.sp(this.W / 2, 34, pl), s = this.sp(this.W / 2, 350, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 18, { angle: a })
      if (this.t < 0 && !this.over) label(ctx, 'Get your hand ready…', s.x, s.y, 20, { angle: a, fill: C.yellow })
    }
  }
}

// Ladder Toss: fling a bola (two balls on a string) at the ladder at the far end of your lawn. It wraps round a rung
// if it comes down close enough: the near rung is 1, the middle 2, the far one 3. Hit 21 exactly: go over and you
// drop back to 15.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, runner, seg } from '../draw.js'

export const GOAL = 21, BUST = 15, GRAB = 16, HALF = 56
const RUNGS = [0.62, 0.74, 0.86], DECEL = 900

/** The rung (0, 1 or 2) a bola landing at (x, y) wraps round, or -1; ladder centred at cx, H the lawn's height. */
export const rungAt = (x, y, cx, H) => (Math.abs(x - cx) > HALF ? -1 : RUNGS.findIndex(r => Math.abs(y - r * H) < GRAB))

/** A player's score after a throw worth `pts`. */
export const addScore = (score, pts) => (score + pts > GOAL ? BUST : score + pts)

export class LadderToss extends Scene {
  get hint() { return 'Flick the bola at the ladder · near rung 1, middle 2, far 3 · hit 21 exactly or drop to 15' }

  build() {
    this.l = PLAYERS.map(() => ({ score: 0, bola: null, hung: [] }))
    this.swipe = new Map()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) {
      const a = this.sp(this.W / 2 - HALF, this.H * 0.56, pl), b = this.sp(this.W / 2 - HALF, this.H * 0.92, pl)
      const c = this.sp(this.W / 2 + HALF, this.H * 0.56, pl), d = this.sp(this.W / 2 + HALF, this.H * 0.92, pl)
      for (const [p, q] of [[a, b], [c, d]]) seg(ctx, p.x, p.y, q.x, q.y, C.ink, 15), seg(ctx, p.x, p.y, q.x, q.y, '#D99A5B', 9)
      RUNGS.forEach((r, k) => {
        const p = this.sp(this.W / 2 - HALF, r * this.H, pl), q = this.sp(this.W / 2 + HALF, r * this.H, pl), t = this.sp(this.W / 2 + HALF + 18, r * this.H, pl)
        seg(ctx, p.x, p.y, q.x, q.y, C.ink, 12)
        seg(ctx, p.x, p.y, q.x, q.y, ['#8EE6A5', '#FFD34D', '#FF8A7A'][k], 6.5)
        label(ctx, String(k + 1), t.x, t.y, 16, { angle: this.angle(pl) })
      })
    }
  }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    const me = s && this.l[s.pl]
    if (!s || !this.live || this.over || me.bola) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t), vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < 150) return
    const v = Math.min(1300, vy)
    me.bola = { x: this.W / 2, y: 60, vx: (vx * v) / vy, vy: v, spin: 0 }
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.l[pl], b = me.bola
      if (!b) continue
      const sp = Math.hypot(b.vx, b.vy), k = Math.max(0, sp - DECEL * dt) / sp
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vx *= k
      b.vy *= k
      b.spin += dt * 16
      if (sp > 30 && b.y < this.H) continue
      me.bola = null
      const r = rungAt(b.x, b.y, this.W / 2, this.H)
      if (r < 0) {
        sfx('thud')
        continue
      }
      me.hung.push({ r, x: b.x })
      if (me.hung.length > 6) me.hung.shift()
      const before = me.score
      me.score = addScore(me.score, r + 1)
      sfx(me.score === BUST && before + r + 1 > GOAL ? 'splat' : 'pop')
      buzz(10)
      if (me.score < before) this.pop('Over! Back to 15', { players: [pl], size: 22, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 140 } })
      if (me.score === GOAL && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.l[pl], a = this.angle(pl)
      for (const h of me.hung) {
        const p = this.sp(h.x, RUNGS[h.r] * this.H, pl)
        // The string over the rung, a ball on each side swinging a little.
        this.facing(ctx, h.x, RUNGS[h.r] * this.H, pl, () => { const s = Math.sin(this.time * 3 + h.x) * 2; for (const e of [-1, 1]) { const y = e > 0 ? 19 : 13; seg(ctx, e * 3, -3, e * 8 + s, y, C.ink, 3); disc(ctx, e * 8 + s, y, 7.5, PLAYER_COLOR[pl], 3, false) } })
      }
      const b = me.bola ?? (this.over ? null : { x: this.W / 2, y: 60, spin: 0 })
      if (b) {
        const p = this.sp(b.x, b.y, pl), dx = Math.cos(b.spin) * 14, dy = Math.sin(b.spin) * 14
        seg(ctx, p.x - dx, p.y - dy, p.x + dx, p.y + dy, C.ink, 6)
        seg(ctx, p.x - dx, p.y - dy, p.x + dx, p.y + dy, C.cream, 2.5)
        for (const e of [-1, 1]) disc(ctx, p.x + e * dx, p.y + e * dy, 8.5, PLAYER_COLOR[pl], 3)
      }
      this.facing(ctx, this.W / 2 - 46, 66, pl, () => runner(ctx, 0, 0, 18, PLAYER_COLOR[pl], { stride: 0.5, look: { x: b ? b.x - this.W / 2 + 46 : 46, y: b ? 66 - b.y : -200 }, mood: me.bola ? 'wow' : 'happy' }))
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.score} / ${GOAL}`, s.x, s.y, 20, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}

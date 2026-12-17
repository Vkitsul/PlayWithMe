// Lasso: a calf trots about the field. Hold to swing your rope, the loop grows and shrinks as it spins; let go to
// throw it where your finger is. It lands after a moment and catches the calf only if the loop is wide enough to
// reach it. Both calves run the same way. First to five calves.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, runner, seg } from '../draw.js'

export const GOAL = 5, FLIGHT = 0.45, RECOIL = 0.7, SWING = 1.4, SMALL = 14, WIDE = 44, HAND_Y = 70

/** The loop's size after holding for `held` seconds: it swells and shrinks once every SWING seconds. */
export const loop = held => SMALL + (WIDE - SMALL) * (0.5 - 0.5 * Math.cos((held / SWING) * Math.PI * 2))

/** The calf's path: points to trot between, and when it gets to each. */
export function path(W, random = Math.random) {
  const pts = []
  for (let t = 0; t < 400; t += 0.9 + random() * 1.1) pts.push({ t, x: 40 + random() * (W - 80), y: 170 + random() * 190 })
  return pts
}

export function calfAt(pts, time) {
  const i = Math.max(0, pts.findIndex(p => p.t > time) - 1), a = pts[i], b = pts[i + 1] ?? a, f = b.t > a.t ? (time - a.t) / (b.t - a.t) : 0
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
}

export class Lasso extends Scene {
  get hint() { return 'Hold to swing, let go where the calf will be · a wide loop catches more · first to five' }

  build() {
    this.path = path(this.W)
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ got: 0, id: null, held: 0, at: null, throwAt: 0, size: 0, busy: 0, caught: false }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'western') }

  calf() { return calfAt(this.path, this.time - this.t0) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.at || this.time < me.busy) return
    me.id = id
    me.held = this.time
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over) return
    const l = this.lp(x, y, pl)
    me.size = loop(this.time - me.held)
    me.at = { x: Math.max(20, Math.min(this.W - 20, l.x)), y: Math.max(HAND_Y + 40, Math.min(this.H - 20, l.y)) }
    me.throwAt = this.time
    sfx('shoot')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!me.at || this.time - me.throwAt < FLIGHT) continue
      const c = this.calf()
      me.caught = Math.hypot(c.x - me.at.x, c.y - me.at.y) < me.size
      me.busy = this.time + RECOIL
      if (me.caught) {
        me.got++
        sfx('cheer')
        buzz(20)
        this.pop('Got it!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
        if (me.got >= GOAL) return this.finish(pl)
      } else sfx('thud')
      me.at = null
    }
  }

  draw(ctx) {
    const c = this.calf()
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), cp = this.sp(c.x, c.y, pl), hand = this.sp(this.W / 2, HAND_Y, pl)
      blob(ctx, cp.x, cp.y, 22, '#B57A4A', { angle: a })
      const spot = this.sp(c.x - 8, c.y + 4, pl)
      disc(ctx, spot.x, spot.y, 6, '#FFFDF7', 0, false)
      runner(ctx, hand.x, hand.y, 24, PLAYER_COLOR[pl], { angle: a })
      if (me.id !== null) {
        // The loop spins over your head while you hold.
        const r = loop(this.time - me.held), s = this.time * 10, q = this.sp(this.W / 2 + Math.cos(s) * 10, HAND_Y + 40 + Math.sin(s) * 6, pl)
        this.ring(ctx, q.x, q.y, r)
      }
      if (me.at) {
        const f = Math.min(1, (this.time - me.throwAt) / FLIGHT), x = this.W / 2 + (me.at.x - this.W / 2) * f, y = HAND_Y + (me.at.y - HAND_Y) * f
        const q = this.sp(x, y, pl)
        seg(ctx, hand.x, hand.y, q.x, q.y, '#C9A36B', 3)
        this.ring(ctx, q.x, q.y, me.size)
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Calves ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }

  ring(ctx, x, y, r) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.lineWidth = 6
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#E6C28A'
    ctx.stroke()
  }
}

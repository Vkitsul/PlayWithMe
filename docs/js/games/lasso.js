// Lasso: a calf trots about the field. Hold to swing your rope, the loop grows and shrinks as it spins; let go to
// throw it where your finger is. It lands after a moment and catches the calf only if the loop is wide enough to
// reach it. Both calves run the same way. First to five calves.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, runner, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.ground(ctx, 'western')
    // The fence between the paddock and the ropers.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      for (const y of [-112, -124]) for (const [w, col] of [[10, C.ink], [5, '#C98A4A']]) seg(ctx, 12, y, this.W - 12, y, col, w)
      for (let x = 22; x < this.W; x += (this.W - 44) / 6) box(ctx, x - 6, -136, 12, 34, '#A86F35', { stroke: C.ink, line: 3, r: 4 })
    })
  }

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

  /** The calf, trotting the way it is going. */
  drawCalf(ctx, c, way) {
    ctx.save()
    ctx.translate(c.x, -c.y)
    ctx.beginPath()
    ctx.ellipse(0, 21, 28, 7, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(36,33,59,0.22)'
    ctx.fill()
    ctx.scale(way, 1)
    const trot = Math.sin(this.time * 16) * 5
    for (const [x, d] of [[-17, trot], [-8, -trot], [9, trot], [17, -trot]]) for (const [w, col] of [[10, C.ink], [5, '#B57A4A']]) seg(ctx, x, 8, x + d, 22, col, w)
    for (const [w, col] of [[8, C.ink], [3, '#B57A4A']]) seg(ctx, -26, -6, -35, 4 + trot * 0.6, col, w)
    box(ctx, -28, -16, 54, 31, '#B57A4A', { stroke: C.ink, line: 3.5, r: 14 })
    for (const [x, y, r] of [[-14, -5, 7], [4, 5, 5]]) disc(ctx, x, y, r, '#FFF3DE', 0, false)
    for (const s of [-1, 1]) for (const [w, col] of [[10, C.ink], [5, '#8A5230']]) seg(ctx, 26 + s * 13, -19, 26 + s * 20, -23, col, w)
    for (const s of [-1, 1]) for (const [w, col] of [[8, C.ink], [3.5, '#FFF3DE']]) seg(ctx, 26 + s * 7, -29, 26 + s * 10, -35, col, w)
    blob(ctx, 26, -17, 15, '#B57A4A', { mood: 'happy' })
    ctx.restore()
  }

  draw(ctx) {
    const c = this.calf(), was = calfAt(this.path, this.time - this.t0 - 0.05)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], cx = this.W / 2
      this.drawCalf(ctx, c, c.x < was.x ? -1 : 1)
      runner(ctx, cx, -HAND_Y, 25, PLAYER_COLOR[pl], { stride: me.id !== null || me.at ? 1.5 : 0 })
      // A cowboy hat.
      ctx.beginPath()
      ctx.ellipse(cx, -HAND_Y - 20, 31, 8, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#A86F35'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      box(ctx, cx - 16, -HAND_Y - 42, 32, 22, '#A86F35', { stroke: C.ink, line: 3.5, r: 9 })
      box(ctx, cx - 15, -HAND_Y - 28, 30, 6, '#FF5A6B', { r: 2 })
      if (me.id !== null) {
        // The loop spins over your head while you hold.
        const r = loop(this.time - me.held), s = this.time * 10, x = cx + Math.cos(s) * 10, y = -HAND_Y - 62 - Math.sin(s) * 6
        this.ring(ctx, x, y, r)
        label(ctx, r > WIDE * 0.8 ? 'Wide!' : 'Swinging…', cx + 112, -HAND_Y, 19, { fill: r > WIDE * 0.8 ? C.yellow : C.white })
      }
      if (me.at) {
        const f = Math.min(1, (this.time - me.throwAt) / FLIGHT), x = cx + (me.at.x - cx) * f, y = -HAND_Y - (me.at.y - HAND_Y) * f
        for (const [w, col] of [[8, C.ink], [4, '#E6C28A']]) seg(ctx, cx + 22, -HAND_Y - 10, x, y + me.size, col, w)
        this.ring(ctx, x, y, me.size)
      }
      label(ctx, `Calves ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, cx, -22, 16)
    })
  }

  ring(ctx, x, y, r) {
    for (const [w, col] of [[10, C.ink], [5, '#E6C28A']]) {
      circle(ctx, x, y, r)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
    }
  }
}

// Over the Edge: five planks, one on top of the other, as far out over the edge of the table as they go. What lies on a plank must balance
// on it, or everything comes down and the round is worth nothing. The same planks for both; three rounds, the farthest reach in all wins.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const ROUNDS = 3, PLANKS = 5, TIME = 22
const EDGE = 150, TOP = 112, THICK = 21, CARRY = 292

/** Planks of wood weigh what they are long; stone is three times as heavy. */
export const makePlanks = (random = Math.random) => Array.from({ length: PLANKS }, () => { const len = 80 + Math.round(random() * 5) * 10, stone = random() < 0.2; return { len, stone, w: len * (stone ? 3 : 1) } })

/** The lowest plank, counted from 0, above which the stack tips over; -1 if it stands. Each is {len, w, x}, x its middle; the table ends at 0. */
export function tips(stack) {
  let w = 0, m = 0
  for (let k = stack.length - 1; k >= 0; k--) {
    const p = stack[k], below = stack[k - 1]
    w += p.w
    m += p.w * p.x
    const left = Math.max(p.x - p.len / 2, below ? below.x - below.len / 2 : -Infinity), right = Math.min(p.x + p.len / 2, below ? below.x + below.len / 2 : 0)
    if (left >= right || m / w < left || m / w > right) return k
  }
  return -1
}

export const reach = stack => Math.max(0, ...stack.map(p => Math.round(p.x + p.len / 2)))

export class OverEdge extends Scene {
  get hint() { return 'Drag and let go to lay a plank · what is on top must balance · grey stone is heavy · farthest reach over three rounds' }

  build() {
    this.sum = [0, 0]
    this.round = 0
    this.lay()
  }

  lay() {
    this.planks = makePlanks()
    this.timeLeft = TIME
    this.p = PLAYERS.map(() => ({ stack: [], x: 60, held: null, fell: null, got: 0 }))
  }

  /** This player has laid all planks, or has nothing left to lay them on. */
  done(me) { return !!me.fell || me.stack.length === PLANKS }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    for (const pl of PLAYERS) {
      const at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }
      for (const [w, col] of [[14, C.ink], [7, '#A86B3C']]) { seg(ctx, ...at(EDGE - 24, 42), ...at(EDGE - 24, TOP - 18), col, w); seg(ctx, ...at(26, 42), ...at(26, TOP - 18), col, w) }
      for (const [w, col] of [[26, C.ink], [17, '#D9975A']]) seg(ctx, ...at(-20, TOP - 13), ...at(EDGE - w / 2, TOP - 13), col, w)
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.rest || me.held !== null || this.done(me)) return
    me.held = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.held === id) me.x = Math.max(30, Math.min(this.W - 30, this.lp(x, y, pl).x)) - EDGE
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.held !== id) return
    me.held = null
    if (this.rest || this.over || this.done(me)) return
    me.stack.push({ ...this.planks[me.stack.length], x: me.x })
    const k = tips(me.stack)
    sfx(k < 0 ? 'tap' : 'thud')
    buzz(k < 0 ? 8 : 40)
    if (k >= 0) {
      me.fell = { k, t: this.time, way: me.stack[k].x > 0 ? 1 : -1 }
      this.pop('It tips over!', { players: [pl], size: 32, color: '#FF8A7A', hold: 0.5 })
    }
  }

  tick(dt) {
    if (this.rest) return
    this.timeLeft -= dt
    if (this.timeLeft > 0 && !this.p.every(me => this.done(me))) return
    this.rest = true
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.held = null
      me.got = me.fell ? 0 : reach(me.stack)
      this.sum[pl] += me.got
    }
    this.after(0.7, () => { sfx('pop'); for (const pl of PLAYERS) this.pop(`${this.p[pl].got} cm · them ${this.p[1 - pl].got}`, { players: [pl], size: 30, color: C.yellow, hold: 1 }) })
    this.after(2.6, () => {
      if (++this.round === ROUNDS) return this.finish(leader(this.sum))
      this.rest = false
      this.lay()
    })
  }

  plank(ctx, pl, p, x, y, turn = 0, alpha = 1) {
    const c = this.sp(x, y, pl), dx = Math.cos(turn) * (p.len / 2 - THICK / 2), dy = -Math.sin(turn) * (p.len / 2 - THICK / 2)
    ctx.globalAlpha = alpha
    for (const [w, col] of [[THICK, C.ink], [THICK - 7, p.stone ? '#9AA3B5' : '#F0BC74']]) seg(ctx, c.x - dx, c.y - dy, c.x + dx, c.y + dy, col, w)
    ctx.globalAlpha = 1
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), up = pl ? -1 : 1, t = this.sp(this.W / 2, 22, pl)
      if (this.live || this.over) {
        me.stack.forEach((p, k) => {
          const u = me.fell && k >= me.fell.k ? Math.max(0, this.time - me.fell.t) : 0, y = TOP + (k + 0.5) * THICK - 420 * u * u
          if (y > -40) this.plank(ctx, pl, p, EDGE + p.x + me.fell?.way * u * 60 || EDGE + p.x, y, u * 2.2 * up * (me.fell?.way ?? 1) * up)
        })
        if (!this.done(me) && !this.rest) this.plank(ctx, pl, this.planks[me.stack.length], EDGE + me.x, CARRY, 0, me.held === null ? 0.75 : 1)
        // The ones still to come.
        this.planks.slice(me.stack.length + 1).forEach((p, k) => { const c = this.sp(this.W - 46, 352 - k * 15, pl), h = p.len * 0.2; for (const [w, col] of [[11, C.ink], [6, p.stone ? '#9AA3B5' : '#F0BC74']]) seg(ctx, c.x - h, c.y, c.x + h, c.y, col, w) })
        const far = me.fell ? 0 : reach(me.stack)
        if (far) {
          const p = this.sp(EDGE + far, TOP - 8, pl), q = this.sp(EDGE + far, TOP + me.stack.length * THICK + 6, pl), n = this.sp(EDGE + far + 4, TOP - 24, pl)
          seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 3)
          label(ctx, `${far} cm`, n.x, n.y, 18, { angle: a })
        }
      }
      // The mascot sits on the table end and watches the planks.
      this.facing(ctx, 30, TOP + 10, pl, () => blob(ctx, 0, 0, 16, PLAYER_COLOR[pl], { mood: me.fell ? 'sad' : me.stack.length > 2 ? 'wow' : 'happy', look: { x: 100, y: -60 } }))
      label(ctx, `Round ${Math.min(ROUNDS, this.round + 1)} of ${ROUNDS} · you ${this.sum[pl]} · them ${this.sum[1 - pl]}`, t.x, t.y, 16, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, TIME, 44, 24)
  }
}

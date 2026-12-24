// Bank Shot: a board stands in the way, so play the ball off the side or the far wall. Drag to aim, let go to shoot; only
// the first bit of the way is shown. The same five targets for both. First to hit them all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 5, BALL = 9, TARGET = 19, SPEED = 620, BOUNCES = 3, THICK = 14
const SIDE = 12, TOP = 388, FROM = 74

/** Whether a ball at x, y touches the board. */
const onBoard = (b, x, y) => Math.abs(x - b.x) < b.half + BALL && Math.abs(y - b.y) < THICK / 2 + BALL

/** One short step of a ball; false once it is out of play. */
export function step(m, q, W, dt) {
  m.x += m.vx * dt
  m.y += m.vy * dt
  let hit = false
  if ((m.x < SIDE + BALL && m.vx < 0) || (m.x > W - SIDE - BALL && m.vx > 0)) (m.vx = -m.vx), (hit = true)
  if (m.y > TOP - BALL && m.vy > 0) (m.vy = -m.vy), (hit = true)
  if (hit) m.bounces++
  return m.bounces <= BOUNCES && m.y > 40 && !onBoard(q.board, m.x, m.y)
}

/** Whether a shot at this angle hits the target. */
export function hits(q, W, angle) {
  const m = { x: W / 2, y: FROM, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED, bounces: 0 }
  while (step(m, q, W, 1 / 120)) if (Math.hypot(m.x - q.x, m.y - q.y) < TARGET + BALL) return true
  return false
}

/** A target that cannot be hit straight on, but with a bounce from at least a few angles. */
export function puzzle(W, random = Math.random) {
  for (;;) {
    const x = 44 + random() * (W - 88), y = 230 + random() * 125, t = 0.35 + random() * 0.3
    const q = { x, y, board: { x: W / 2 + (x - W / 2) * t, y: FROM + (y - FROM) * t, half: 42 + random() * 26 } }
    if (onBoard({ ...q.board, half: q.board.half + TARGET }, x, y) || Math.abs(q.board.x - W / 2) + q.board.half > W / 2 - 40) continue
    const straight = Math.atan2(y - FROM, x - W / 2), good = Array.from({ length: 150 }, (_, i) => 0.15 + (i / 149) * (Math.PI - 0.3)).filter(a => hits(q, W, a))
    if (good.length >= 4 && good.every(a => Math.abs(a - straight) > 0.1)) return q
  }
}

export class BankShot extends Scene {
  get hint() { return 'Drag to aim, let go to shoot · bounce the ball round the board · first to hit five' }

  build() {
    this.list = Array.from({ length: GOAL }, () => puzzle(this.W))
    this.p = PLAYERS.map(() => ({ n: 0, id: null, aim: Math.PI / 2, ball: null, trail: [], knocks: [], shot: -9, bonk: -9, gone: null, came: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.ball || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id) me.aim = Math.max(0.1, Math.min(Math.PI - 0.1, Math.atan2(Math.max(4, l.y - FROM), l.x - this.W / 2)))
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over) return
    me.shot = this.time
    me.trail = []
    me.ball = { x: this.W / 2, y: FROM, vx: Math.cos(me.aim) * SPEED, vy: Math.sin(me.aim) * SPEED, bounces: 0 }
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], m = me.ball, q = this.list[me.n]
      for (let left = dt; me.ball && left > 0; left -= 1 / 120) {
        const was = m.bounces, on = step(m, q, this.W, Math.min(left, 1 / 120))
        if (m.bounces > was) { sfx('tap'); buzz(4); me.knocks.push({ x: m.x, y: m.y, flat: m.y > TOP - BALL - 9, t: this.time }) }
        me.trail.push({ x: m.x, y: m.y, t: this.time })
        if (Math.hypot(m.x - q.x, m.y - q.y) < TARGET + BALL) {
          const p = this.sp(q.x, q.y, pl)
          me.ball = null
          this.spark(p.x, p.y, 0.8, C.yellow)
          me.gone = { x: q.x, y: q.y, vx: m.vx, vy: m.vy, t: this.time }
          me.came = this.time
          sfx('cheer')
          if (++me.n < GOAL) continue
          me.n--
          return this.finish(pl)
        }
        if (on) continue
        const p = this.sp(m.x, m.y, pl)
        if (onBoard(q.board, m.x, m.y)) me.bonk = this.time
        me.ball = null
        this.puff(p.x, p.y, C.cream, 8, 5)
        sfx('thud')
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), q = this.list[me.n], shake = Math.max(0, 1 - (this.time - me.bonk) / 0.4)
      me.trail = me.trail.filter(p => this.time - p.t < 0.28)
      me.knocks = me.knocks.filter(k => this.time - k.t < 0.35)
      this.local(ctx, pl, () => {
        for (const x of [SIDE - 5, this.W - SIDE - 5]) box(ctx, x, 40, 10, TOP - 40, '#8A93A8', { stroke: C.ink, line: 3, r: 5 })
        box(ctx, SIDE - 5, TOP - 5, this.W - 2 * SIDE + 10, 10, '#8A93A8', { stroke: C.ink, line: 3, r: 5 })
        if (this.live || this.over) box(ctx, q.board.x - q.board.half + Math.sin(this.time * 60) * 5 * shake, q.board.y - THICK / 2, q.board.half * 2, THICK, '#C98F5A', { stroke: C.ink, line: 4, r: 5 })
        // Rubber cushions along the walls; where the ball struck they bulge and light up.
        for (let y = 62; y < TOP - 10; y += 30) for (const x of [SIDE, this.W - SIDE]) disc(ctx, x, y, 3, '#5FD3D3', 0, false)
        for (let x = 40; x < this.W - 30; x += 30) disc(ctx, x, TOP, 3, '#5FD3D3', 0, false)
        for (const k of me.knocks) { const u = (this.time - k.t) / 0.35; ctx.globalAlpha = 1 - u; disc(ctx, k.flat ? k.x : k.x < this.W / 2 ? SIDE : this.W - SIDE, k.flat ? TOP : k.y, 9 + u * 14, '#7FF0E0', 0, false); ctx.globalAlpha = 1 }
      })
      if (this.live || this.over) {
        const t = this.sp(q.x, q.y, pl)
        // A new target pops up; the one that was hit tumbles away.
        const pop = Math.min(1, (this.time - me.came) / 0.25), size = pop < 1 ? Math.sin(pop * 2.2) * 1.15 : 1 + Math.sin(this.time * 4) * 0.03
        const face = (x, y, k, flat) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k * flat); disc(ctx, 0, 0, TARGET, '#FF7A6B', 4, false); disc(ctx, 0, 0, TARGET * 0.55, C.white, 0, false); disc(ctx, 0, 0, TARGET * 0.25, '#FF7A6B', 0, false); ctx.restore() }
        disc(ctx, t.x + 4, t.y + 6, TARGET * size, 'rgba(36,33,59,0.18)', 0, false)
        face(t.x, t.y, size, 1)
        const g = me.gone, u = g ? this.time - g.t : 9
        if (u < 0.6) { const p = this.sp(g.x + g.vx * u * 0.22, g.y + g.vy * u * 0.22, pl); ctx.globalAlpha = 1 - u / 0.6; face(p.x, p.y, 1 + u * 0.5, Math.max(0.1, Math.abs(Math.cos(u * 16)))); ctx.globalAlpha = 1 }
      }
      if (me.id !== null) for (let k = 2; k < 8; k++) { const p = this.sp(this.W / 2 + Math.cos(me.aim) * k * 16, FROM + Math.sin(me.aim) * k * 16, pl); disc(ctx, p.x, p.y, 4, C.white, 2, false) }
      // A little cannon that turns, kicks back, and shows the next ball in its mouth.
      this.facing(ctx, this.W / 2, FROM, pl, () => {
        const kick = Math.max(0, 1 - (this.time - me.shot) / 0.22) * 9
        box(ctx, -24, 6, 48, 13, '#5B6076', { stroke: C.ink, line: 4, r: 6 })
        ctx.rotate(Math.PI / 2 - me.aim)
        box(ctx, -13, -22 + kick, 26, 34, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 9 })
        box(ctx, -16, -26 + kick, 32, 10, '#E3E5EF', { stroke: C.ink, line: 3.5, r: 4 })
        disc(ctx, 0, 2, 6, C.white, 3, false)
      })
      me.trail.forEach(q => { const p = this.sp(q.x, q.y, pl), k = 1 - (this.time - q.t) / 0.28; disc(ctx, p.x, p.y, BALL * k * 0.8, `rgba(255,226,120,${k * 0.35})`, 0, false) })
      const b = me.ball ? this.sp(me.ball.x, me.ball.y, pl) : this.sp(this.W / 2 + Math.cos(me.aim) * 24, FROM + Math.sin(me.aim) * 24, pl)
      disc(ctx, b.x, b.y, BALL, C.yellow, 3, false)
      disc(ctx, b.x - 3, b.y - 3, 2.4, 'rgba(255,255,255,0.8)', 0, false)
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Target ${me.n + 1} of ${GOAL} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

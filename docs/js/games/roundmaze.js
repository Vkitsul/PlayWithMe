// Round Maze: turn the maze with your finger and let the ball roll down and out, ring by ring. The bars in the rings take it along
// when you turn the wrong way, and from the top it can fall back in. The same mazes for both; first out of five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const RINGS = [3, 4, 4, 5, 5]
const CORE = 34, WIDE = 24, BALL = 8, HOLE = 17, FAST = 5, M = { x: 189, y: 208 }
const norm = a => Math.atan2(Math.sin(a), Math.cos(a)), wall = k => CORE + k * WIDE
/** How far from the middle the ball lies in lane k; lane 0 is the round room in the middle. */
const deep = k => wall(k) - BALL - 3

/** Angles from straight down: `holes[k]` in wall k, `bars[k]` across lane k (none in lane 0). */
export function makeMaze(rings, random = Math.random) {
  const holes = [random() * 2 * Math.PI], bars = [null]
  for (let k = 1; k < rings; k++) {
    const d = (1.1 + random() * 1.6) * (random() < 0.5 ? 1 : -1)
    holes.push(norm(holes[k - 1] + d))
    // Half the time the bar shuts the short way round.
    bars.push(norm(holes[k - 1] + (random() < 0.5 ? d / 2 : d / 2 + Math.PI)))
  }
  return { holes, bars }
}

/** One moment: the maze turns by `spin` a second. Gives true once the ball is out. */
export function roll(me, maze, spin, dt) {
  const bar = maze.bars[me.k], was = bar === null ? 0 : norm(me.at - bar - me.turn)
  me.turn += spin * dt
  me.v += (-Math.sin(me.at) * 34 - me.v * 2.5 + spin * 0.6) * dt
  me.at += me.v * dt
  if (bar !== null) {
    const now = norm(me.at - bar - me.turn), room = (BALL + 4) / deep(me.k)
    if (Math.abs(now) < room || (Math.abs(was) < 1 && was * now < 0)) { me.at = bar + me.turn + Math.sign(was || 1) * room; me.v = spin }
  }
  me.at = norm(me.at)
  const hole = k => Math.abs(norm(me.at - maze.holes[k] - me.turn)) * wall(k) < HOLE - BALL + 2
  if (Math.cos(me.at) > 0.2 && hole(me.k)) { me.k++; me.fell = true }
  else if (me.k && Math.cos(me.at) < -0.2 && hole(me.k - 1)) { me.k--; me.at = norm(me.at); me.fell = true }
  return me.k === maze.holes.length
}

export const fresh = () => ({ k: 0, at: 0, v: 0, turn: 0 })

export class RoundMaze extends Scene {
  get hint() { return 'Turn the maze with your finger · bring the gaps under the ball · first out of five mazes' }

  build() {
    this.all = RINGS.map(n => makeMaze(n))
    this.p = PLAYERS.map(() => ({ ...fresh(), n: 0, id: null, a: 0, want: 0, r: deep(0), out: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  ang(x, y, pl) { const l = this.lp(x, y, pl); return Math.atan2(l.x - M.x, M.y - l.y) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null) Object.assign(me, { id, a: this.ang(x, y, pl) })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const a = this.ang(x, y, pl)
    me.want += norm(a - me.a)
    me.a = a
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.out) { if (this.time > me.out) Object.assign(me, fresh(), { n: me.n + 1, out: 0, want: 0, r: deep(0) }); continue }
      // The maze follows the finger, but only so fast that no bar jumps over the ball.
      const spin = Math.max(-FAST, Math.min(FAST, me.want / dt / 2))
      me.want -= spin * dt
      const gone = roll(me, this.all[me.n], spin, dt)
      me.r += (deep(me.k) - me.r) * Math.min(1, dt * 14)
      if (me.fell) { me.fell = false; sfx('tap'); buzz(8) }
      if (!gone) continue
      sfx('cheer')
      if (me.n + 1 === RINGS.length) return this.finish(pl)
      this.pop('Out!', { players: [pl], size: 40, color: PLAYER_COLOR[pl], hold: 0.2 })
      me.out = this.time + 0.7
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], maze = this.all[me.n], n = maze.holes.length, a = this.angle(pl), c = this.sp(M.x, M.y, pl), t = this.sp(this.W / 2, 34, pl), at = (r, g) => this.sp(M.x + Math.sin(g) * r, M.y - Math.cos(g) * r, pl)
      disc(ctx, c.x, c.y, wall(n - 1) + 9, '#C98A4B', 5, false)
      disc(ctx, c.x, c.y, wall(n - 1), '#F3D9A8', 0, false)
      maze.holes.forEach((h, k) => {
        const r = wall(k), mid = h + me.turn, half = HOLE / r
        // The wall runs the long way round from one side of the gap to the other.
        ctx.beginPath()
        for (let i = 0; i <= 60; i++) { const p = at(r, mid + half + ((2 * Math.PI - 2 * half) * i) / 60); ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y) }
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.lineWidth = 6
        ctx.strokeStyle = '#6B4226'
        ctx.stroke()
        if (maze.bars[k] !== null) { const g = maze.bars[k] + me.turn, p = at(wall(k - 1), g), q = at(r, g); seg(ctx, p.x, p.y, q.x, q.y, '#6B4226', 6) }
      })
      const b = at(me.r, me.at)
      disc(ctx, b.x, b.y, BALL, PLAYER_COLOR[pl], 3)
      label(ctx, `Maze ${me.n + 1} of ${RINGS.length} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

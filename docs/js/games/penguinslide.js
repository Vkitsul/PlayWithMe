// Penguin Slide, for two: swipe and the penguin slides until a rock or the edge stops it. Find the way to the fish. The same rinks for
// both, each a little longer. First through four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const N = 7, MOVES = [3, 4, 5, 6]
const CELL = 47, LOW = 62, WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/** All places slid over from i in direction d; the last one is where it stops. The fish stops it too. */
export function glide(rink, i, [dx, dy]) {
  const path = []
  let x = i % N, y = Math.floor(i / N)
  for (;;) {
    x += dx
    y += dy
    const j = y * N + x
    if (x < 0 || y < 0 || x >= N || y >= N || rink.rocks.includes(j)) return path
    path.push(j)
    if (j === rink.fish) return path
  }
}

/** Fewest swipes to the fish from everywhere one can get to, or null if one could get stuck for good. */
export function shortest(rink) {
  const seen = new Map([[rink.start, []]]), order = [rink.start]
  for (const i of order) if (i !== rink.fish) for (const d of WAYS) {
    const j = glide(rink, i, d).at(-1)
    if (j === undefined) continue
    seen.get(i).push(j)
    if (!seen.has(j)) (seen.set(j, []), order.push(j))
  }
  if (!seen.has(rink.fish)) return null
  const far = new Map([[rink.fish, 0]])
  for (let n = 1; n < 40; n++) for (const [i, to] of seen) if (!far.has(i) && to.some(j => far.get(j) === n - 1)) far.set(i, n)
  return far.size === seen.size ? far.get(rink.start) : null
}

export function rink(moves, random = Math.random) {
  for (;;) {
    const all = [...Array(N * N).keys()].sort(() => random() - 0.5), r = { start: all[0], fish: all[1], rocks: all.slice(2, 10 + Math.floor(random() * 4)) }
    if (shortest(r) === moves) return r
  }
}

export class PenguinSlide extends Scene {
  get hint() { return 'Swipe to slide until something stops you · reach the fish · first through four rinks' }

  build() {
    this.rinks = MOVES.map(m => rink(m))
    this.p = PLAYERS.map(() => ({ k: 0, i: this.rinks[0].start, id: null, until: 0, ...this.xy(this.rinks[0].start) }))
  }

  xy(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * CELL, y: LOW + (Math.floor(i / N) + 0.5) * CELL } }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) { if (this.p[pl].id === null) Object.assign(this.p[pl], { id, from: this.lp(x, y, pl) }) }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id || !this.live || this.over || this.time < me.until) return
    const dx = l.x - me.from.x, dy = l.y - me.from.y
    if (Math.hypot(dx, dy) < 24) return
    // One swipe, one slide: the finger has to come up, or start again from here.
    me.from = l
    const path = glide(this.rinks[me.k], me.i, Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)])
    if (!path.length) return
    const time = 0.06 * path.length + 0.04, to = this.xy(path.at(-1))
    me.i = path.at(-1)
    me.until = this.time + time + 0.08
    this.tween(me, 'x', to.x, time)
    this.tween(me, 'y', to.y, time)
    sfx('roll')
    buzz(5)
    if (me.i !== this.rinks[me.k].fish) return
    me.until = this.time + 9
    this.after(time, () => {
      sfx('cheer')
      if (me.k === MOVES.length - 1) return this.finish(pl)
      this.pop('Yum!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.2 })
      this.after(0.7, () => {
        me.i = this.rinks[++me.k].start
        Object.assign(me, this.xy(me.i), { until: 0 })
      })
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), r = this.rinks[me.k], m = this.sp(this.W / 2, LOW + (N * CELL) / 2, pl), s = N * CELL
      box(ctx, m.x - s / 2 - 5, m.y - s / 2 - 5, s + 10, s + 10, '#CFEFFF', { stroke: C.ink, line: 5, r: 16 })
      if (this.live || this.over) {
        for (let i = 0; i < N * N; i++) {
          const q = this.xy(i), p = this.sp(q.x, q.y, pl)
          if (r.rocks.includes(i)) (disc(ctx, p.x, p.y, 19, '#8A93A8', 4), disc(ctx, p.x - 5, p.y - 5, 6, '#AEB6C8', 0, false))
          else if ((i + Math.floor(i / N) * (N + 1)) % 2) box(ctx, p.x - CELL / 2 + 3, p.y - CELL / 2 + 3, CELL - 6, CELL - 6, 'rgba(255,255,255,0.5)', { r: 8 })
        }
        const q = this.xy(r.fish), f = this.sp(q.x, q.y, pl)
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(4, 0)
        ctx.lineTo(18, -10)
        ctx.lineTo(18, 10)
        ctx.closePath()
        ctx.fillStyle = '#FF8A3D'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, -3, 0, 12, '#FF8A3D', 3.5, false)
        disc(ctx, -8, -3, 2.5, C.ink, 0, false)
        ctx.restore()
      }
      const p = this.sp(me.x, me.y, pl)
      blob(ctx, p.x, p.y, 17, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Rink ${me.k + 1} of ${MOVES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

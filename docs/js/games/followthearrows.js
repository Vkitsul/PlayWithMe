// Follow the Arrows: start on the coloured square and go where each arrow points, in your head. Tap the square where the way leaves the
// board. A wrong one costs a moment. The same boards for both, longer and longer. First to finish six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const N = 5, LONG = [4, 5, 6, 7, 8, 10], FREEZE = 1.5
const CELL = 58, MID = 208, WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/** The squares on the way from `start` until it leaves the board; null when it goes round for ever. */
export function way(arrows, start) {
  const out = [start]
  for (;;) {
    const i = out.at(-1), x = (i % N) + WAYS[arrows[i]][0], y = Math.floor(i / N) + WAYS[arrows[i]][1], to = y * N + x
    if (x < 0 || y < 0 || x >= N || y >= N) return out
    if (out.includes(to)) return null
    out.push(to)
  }
}

/** A board whose way is n or n + 1 squares long. */
export function board(n, random = Math.random) {
  for (;;) {
    const arrows = Array.from({ length: N * N }, () => Math.floor(random() * 4)), start = Math.floor(random() * N * N), w = way(arrows, start)
    if (w && (w.length === n || w.length === n + 1)) return { arrows, start, end: w.at(-1) }
  }
}

export class FollowTheArrows extends Scene {
  get hint() { return 'From the coloured square go where the arrows point, tap the last square before you leave the board · first to finish six' }

  build() {
    this.all = LONG.map(n => board(n))
    this.p = PLAYERS.map(() => ({ k: 0, wrong: -9, at: -1 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    // A clipped hedge all round, with the tufts showing.
    const s = CELL * 2.5 + 12
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, MID, pl)
      box(ctx, p.x - s, p.y - s + 6, s * 2, s * 2, 'rgba(20,60,30,0.35)', { r: 20 })
      box(ctx, p.x - s, p.y - s, s * 2, s * 2, '#3F8F48', { stroke: C.ink, line: 5, r: 20 })
      for (let k = 0; k < 60; k++) { const u = ((k % 15) / 15) * (s * 2 - 12) - s + 6, v = s - 6, [x, y] = [[u, -v], [v, u], [-u, v], [-v, -u]][k >> 4 & 3]; disc(ctx, p.x + x, p.y + y, 4 + (k % 3), k % 2 ? '#5DB35F' : '#2F7A3C', 0, false) }
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL) + 2, r = Math.round((l.y - MID) / CELL) + 2
    if (!this.live || this.over || this.time - me.wrong < FREEZE || c < 0 || r < 0 || c >= N || r >= N) return
    if (r * N + c !== this.all[me.k].end) {
      Object.assign(me, { wrong: this.time, at: r * N + c })
      sfx('splat')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === LONG.length - 1) return this.finish(pl)
    me.k++
    this.pop('Out!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), b = this.all[me.k], wrong = this.time - me.wrong < FREEZE
      for (let i = 0; i < N * N; i++) {
        const x = this.W / 2 + ((i % N) - 2) * CELL, y = MID + (Math.floor(i / N) - 2) * CELL, p = this.sp(x, y, pl)
        box(ctx, p.x - 26, p.y - 23, 52, 52, '#5A5148', { r: 11 })
        box(ctx, p.x - 26, p.y - 27, 52, 52, wrong ? (i === me.at ? '#FFB3A7' : '#C9C6D6') : i === b.start ? PLAYER_COLOR[pl] : (i % 2 ? '#F7EBD0' : '#EADBB8'), { stroke: C.ink, line: 3, r: 11 })
        box(ctx, p.x - 19, p.y - 23, 38, 4, 'rgba(255,255,255,0.55)', { r: 2 })
        if (!(this.live || this.over)) continue
        const [dx, dy] = WAYS[b.arrows[i]], at = (u, v) => this.sp(x + dx * u - dy * v, y + dy * u + dx * v, pl), tip = at(18, 0), col = i === b.start && !wrong ? C.white : C.ink
        for (const [u, v] of [[-16, 0], [6, 11], [6, -11]]) { const q = at(u, v); seg(ctx, q.x, q.y, tip.x, tip.y, col, 6) }
      }
      // The walker waits on its first square, leaning the way it will go.
      if ((this.live || this.over) && !wrong) { const x = this.W / 2 + ((b.start % N) - 2) * CELL, y = MID + (Math.floor(b.start / N) - 2) * CELL, [dx, dy] = WAYS[b.arrows[b.start]], hop = Math.abs(Math.sin(this.time * 4)) * 5, p = this.sp(x - dx * (13 - hop) - dy * 13, y - dy * (13 - hop) + dx * 13, pl); blob(ctx, p.x, p.y, 10, PLAYER_COLOR[pl], { angle: a }) }
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `Board ${me.k + 1} of ${LONG.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

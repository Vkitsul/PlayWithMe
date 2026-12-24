// Dark Maze: the light shows the maze for a moment, then it goes out. Find the way to the star from memory, step by step. A
// wall you bump into stays to be seen, but costs a moment. The same mazes for both. First through three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const SIZES = [4, 5, 5], BUMP = 0.7
const SIDE = 310, MID = 212

/** Seconds a maze of n by n is lit. */
export const lit = n => n * 1.1 - 0.9
export const edge = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`
const near = (i, n) => [i % n > 0 && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * n - n && i + n].filter(j => j !== false)

/** A maze with one way between any two squares: the set of open edges. */
export function maze(n, random = Math.random) {
  const open = new Set(), seen = new Set([0]), way = [0]
  while (way.length) {
    const i = way.at(-1), next = near(i, n).filter(j => !seen.has(j))
    if (!next.length) { way.pop(); continue }
    const j = next[Math.floor(random() * next.length)]
    open.add(edge(i, j))
    seen.add(j)
    way.push(j)
  }
  return open
}

export class DarkMaze extends Scene {
  get hint() { return 'Remember the walls, then walk to the star in the dark: tap the next square · first through three mazes' }

  build() {
    this.all = SIZES.map(n => maze(n))
    this.p = PLAYERS.map(() => ({ k: 0, at: 0, t0: 0, bump: -9, found: new Set(), trail: [0], from: 0, went: -9 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  light(me) { return this.time - me.t0 < lit(SIZES[me.k]) }
  xy(i, n) { const s = SIDE / n; return { x: this.W / 2 + ((i % n) - (n - 1) / 2) * s, y: MID + (Math.floor(i / n) - (n - 1) / 2) * s } }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], n = SIZES[me.k], l = this.lp(x, y, pl), s = SIDE / n
    if (!this.live || this.over || this.light(me) || this.time - me.bump < BUMP) return
    const j = near(me.at, n).find(k => { const q = this.xy(k, n); return Math.max(Math.abs(q.x - l.x), Math.abs(q.y - l.y)) < s / 2 })
    if (j === undefined) return
    if (!this.all[me.k].has(edge(me.at, j))) {
      me.found.add(edge(me.at, j))
      me.bump = this.time
      sfx('thud')
      return buzz(25)
    }
    Object.assign(me, { from: me.at, at: j, went: this.time })
    me.trail.push(j)
    sfx('tap')
    buzz(4)
    if (j !== n * n - 1) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, at: 0, from: 0, t0: this.time + 0.4, found: new Set(), trail: [0] })
    this.pop('Out!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), n = SIZES[me.k], s = SIDE / n, open = this.all[me.k], on = this.live || this.over, light = on && (this.light(me) || this.over), m = this.sp(this.W / 2, MID, pl)
      box(ctx, m.x - SIDE / 2 - 5, m.y - SIDE / 2 - 5, SIDE + 10, SIDE + 10, light ? '#FFF3C4' : '#3B3A5A', { stroke: C.ink, line: 6, r: 12 })
      for (let i = 0; i < n * n; i++) { const q = this.xy(i, n), p = this.sp(q.x, q.y, pl); disc(ctx, p.x, p.y, 3, light ? '#D9C27A' : '#5C5B85', 0, false) }
      const e = this.xy(n * n - 1, n), st = this.sp(e.x, e.y, pl), u0 = this.xy(me.from, n), b0 = this.xy(me.at, n), go = Math.min(1, (this.time - me.went) / 0.18), b = { x: u0.x + (b0.x - u0.x) * go, y: u0.y + (b0.y - u0.y) * go }, hit = this.time - me.bump, shake = hit < 0.3 ? Math.sin(this.time * 60) * 4 : 0, at = this.sp(b.x + shake, b.y, pl)
      // In the dark a lantern lights the floor round the mascot, and the star glows at the far end.
      if (on && !light) for (const [q, r, col] of [[at, s * 1.15 + Math.sin(this.time * 9) * 2, '255,214,120'], [st, s * 0.9 + Math.sin(this.time * 3) * 5, '255,230,140']]) {
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(m.x - SIDE / 2 - 2, m.y - SIDE / 2 - 2, SIDE + 4, SIDE + 4, 9)
        ctx.clip()
        const g = ctx.createRadialGradient(q.x, q.y, 4, q.x, q.y, r)
        g.addColorStop(0, `rgba(${col},0.6)`)
        g.addColorStop(1, `rgba(${col},0)`)
        ctx.fillStyle = g
        ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2)
        ctx.restore()
      }
      me.trail.slice(1).forEach((j, k) => { const u = this.xy(me.trail[k], n), v = this.xy(j, n), p = this.sp(u.x, u.y, pl), q = this.sp(v.x, v.y, pl); seg(ctx, p.x, p.y, q.x, q.y, '#8F8DC7', 5) })
      if (on) for (let i = 0; i < n * n; i++) for (const j of near(i, n)) if (j > i && !open.has(edge(i, j)) && (light || me.found.has(edge(i, j)))) {
        const u = this.xy(i, n), v = this.xy(j, n), mx = (u.x + v.x) / 2, my = (u.y + v.y) / 2, up = j === i + 1 ? 0 : s / 2, side = j === i + 1 ? s / 2 : 0
        const p = this.sp(mx - up, my - side, pl), q = this.sp(mx + up, my + side, pl)
        // Hedges while it is light, a red glow where a wall was bumped into.
        for (const [w, col] of light ? [[13, C.ink], [7, '#5DAA5A'], [2.5, '#9BDB86']] : [[13, 'rgba(255,122,107,0.3)'], [6, '#FF7A6B']]) seg(ctx, p.x, p.y, q.x, q.y, col, w)
      }
      label(ctx, '★', st.x, st.y, 38 + Math.sin(this.time * 4) * 3, { angle: a, fill: C.yellow })
      blob(ctx, at.x, at.y, 20, PLAYER_COLOR[pl], { angle: a, mood: hit < 0.6 ? 'wow' : 'happy', look: st })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Maze ${me.k + 1} of ${SIZES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

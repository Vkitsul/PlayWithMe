// Crate Race: both players get the same little warehouse. Walk by tapping on the side you want to go; walk into a
// crate to push it (one at a time, never pull). Get every crate onto a spot first to win. Stuck? Reset.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const N = 7, CRATES = 3, HARD = 18
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]

/**
 * A puzzle built backwards from the solved state: crates start on their spots and the worker pulls them around at
 * random, so the puzzle can always be solved by undoing those pulls. Cells: 0 floor, 1 wall.
 */
export function level(random = Math.random) {
  for (;;) {
    const cells = Array.from({ length: N * N }, (_, i) => (i % N === 0 || i % N === N - 1 || i < N || i >= N * (N - 1) ? 1 : 0))
    for (let k = 0; k < 3; k++) cells[(1 + Math.floor(random() * (N - 2))) * N + 1 + Math.floor(random() * (N - 2))] = 1
    const free = cells.flatMap((v, i) => (v ? [] : [i]))
    const pick = () => free.splice(Math.floor(random() * free.length), 1)[0]
    const spots = [...Array(CRATES)].map(pick), crates = [...spots]
    let me = pick()
    for (let step = 0; step < 400; step++) {
      const [dx, dy] = DIRS[Math.floor(random() * 4)], to = me + dy * N + dx
      if (cells[to] || crates.includes(to)) continue
      // Pull: a crate right behind the worker follows them.
      const behind = me - dy * N - dx, c = crates.indexOf(behind)
      if (c >= 0 && random() < 0.7) crates[c] = me
      me = to
    }
    const lv = { cells, spots, crates, me }
    if (crates.filter(c => !spots.includes(c)).length >= 2 && steps(lv) >= HARD) return lv
  }
}

/** Fewest steps that solve a level (breadth-first over worker and crate positions), or Infinity. */
export function steps(lv) {
  const key = g => g.me + ':' + [...g.crates].sort((a, b) => a - b).join(',')
  let frontier = [{ me: lv.me, crates: lv.crates }], depth = 0
  const seen = new Set([key(frontier[0])])
  while (frontier.length) {
    if (frontier.some(g => solved(g, lv.spots))) return depth
    const next = []
    for (const g of frontier) for (let d = 0; d < 4; d++) {
      const n = walk(lv.cells, g, d)
      if (n && !seen.has(key(n))) {
        seen.add(key(n))
        next.push(n)
      }
    }
    frontier = next
    depth++
  }
  return Infinity
}

export const solved = (g, spots) => g.crates.every(c => spots.includes(c))

/** One step in direction d: the new { me, crates }, or null if blocked. */
export function walk(cells, g, d) {
  const [dx, dy] = DIRS[d], to = g.me + dy * N + dx
  if (cells[to]) return null
  const c = g.crates.indexOf(to)
  if (c < 0) return { me: to, crates: g.crates }
  const past = to + dy * N + dx
  if (cells[past] || g.crates.includes(past)) return null
  const crates = [...g.crates]
  crates[c] = past
  return { me: to, crates }
}

export class CrateRace extends Scene {
  get hint() { return 'Tap the side to walk that way · walk into a crate to push it · every crate on a spot wins · Reset if stuck' }

  build() {
    this.lv = level()
    this.p = PLAYERS.map(() => ({ me: this.lv.me, crates: [...this.lv.crates], moves: 0 }))
    this.k = Math.min((this.W - 40) / N, (this.H - 130) / N)
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  cell(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * this.k, y: 100 + (N - 1 - Math.floor(i / N) + 0.5) * this.k } }

  touchDown(id, x, y, pl) {
    const g = this.p[pl]
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    if (Math.hypot(l.x - (this.W - 50), l.y - 48) < 40) {
      Object.assign(g, { me: this.lv.me, crates: [...this.lv.crates] })
      return sfx('tick')
    }
    // The direction is the way from the worker to the tap, on the board as this player sees it.
    const at = this.cell(g.me), dx = l.x - at.x, dy = l.y - at.y
    if (Math.hypot(dx, dy) < this.k * 0.4) return
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2
    const next = walk(this.lv.cells, g, d)
    if (!next) return sfx('thud')
    const pushed = next.crates !== g.crates
    Object.assign(g, next, { moves: g.moves + 1 })
    sfx(pushed ? 'roll' : 'tap')
    if (!solved(g, this.lv.spots) || this.over) return
    sfx('cheer')
    buzz(20)
    this.finish(pl)
  }

  draw(ctx) {
    const k = this.k
    for (const pl of PLAYERS) {
      const g = this.p[pl], a = this.angle(pl)
      this.lv.cells.forEach((v, i) => {
        const p = this.sp(this.cell(i).x, this.cell(i).y, pl)
        box(ctx, p.x - k / 2, p.y - k / 2, k, k, v ? '#8A6A55' : '#E9D9BE', { stroke: v ? C.ink : null, line: 2, r: v ? 6 : 0 })
      })
      for (const i of this.lv.spots) {
        const p = this.sp(this.cell(i).x, this.cell(i).y, pl)
        disc(ctx, p.x, p.y, k * 0.22, 'rgba(255,201,61,0.8)', 2, false)
      }
      for (const i of g.crates) {
        const p = this.sp(this.cell(i).x, this.cell(i).y, pl), on = this.lv.spots.includes(i)
        box(ctx, p.x - k * 0.4, p.y - k * 0.4, k * 0.8, k * 0.8, on ? '#FFC93D' : '#C98A4A', { stroke: C.ink, line: 3, r: 6 })
      }
      const m = this.sp(this.cell(g.me).x, this.cell(g.me).y, pl)
      blob(ctx, m.x, m.y, k * 0.36, PLAYER_COLOR[pl], { angle: a })
      const r = this.sp(this.W - 50, 48, pl)
      box(ctx, r.x - 36, r.y - 18, 72, 36, C.white, { stroke: C.ink, line: 3, r: 12 })
      label(ctx, 'Reset', r.x, r.y, 16, { angle: a, outline: null, fill: C.ink })
      const t = this.sp(110, 48, pl), done = g.crates.filter(c => this.lv.spots.includes(c)).length
      label(ctx, `${done} of ${CRATES} on spots`, t.x, t.y, 17, { angle: a })
    }
  }
}

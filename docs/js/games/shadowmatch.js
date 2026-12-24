// Shadow Match: a shape sits above four shadows. One shadow is the same shape turned round; the others are its mirror
// image or a slightly different shape. Tap the true one first for the point; a wrong tap freezes you for a while.
// First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 7, FREEZE = 2.5, SIZE = 6

const norm = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]))
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
export const key = cells => JSON.stringify(norm(cells))
export const turn = cells => cells.map(([x, y]) => [-y, x])
export const flip = cells => cells.map(([x, y]) => [-x, y])
const turns = cells => [cells, turn(cells), turn(turn(cells)), turn(turn(turn(cells)))]
/** Every way a shape can lie without flipping it over. */
export const poses = cells => new Set(turns(cells).map(key))

/** A random joined shape of SIZE squares. */
export function shape(random = Math.random) {
  const cells = [[0, 0]]
  while (cells.length < SIZE) {
    const [x, y] = cells[Math.floor(random() * cells.length)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(random() * 4)]
    if (!cells.some(c => c[0] === x + dx && c[1] === y + dy)) cells.push([x + dx, y + dy])
  }
  return norm(cells)
}

/** A puzzle: the shape, four choices and which one is right. Wrong choices never match a turned copy. */
export function puzzle(random = Math.random) {
  for (;;) {
    const s = shape(random), ok = poses(s)
    // Needs a mirror image that is really different, so the puzzle is about turning, not just counting.
    if (ok.has(key(flip(s)))) continue
    const pick = arr => arr[Math.floor(random() * arr.length)]
    const right = norm(pick(turns(s)))
    const wrong = [norm(pick(turns(flip(s))))]
    for (let n = 0; wrong.length < 3 && n < 200; n++) {
      // Move one square somewhere else next to the shape.
      const gone = Math.floor(random() * SIZE), c = s.filter((_, i) => i !== gone), [x, y] = pick(c), [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (c.some(q => q[0] === x + dx && q[1] === y + dy) || c.length !== SIZE - 1) continue
      const other = [...c, [x + dx, y + dy]]
      if (ok.has(key(other)) || wrong.some(w => poses(w).has(key(other)))) continue
      wrong.push(norm(pick(turns(other))))
    }
    if (wrong.length < 3) continue
    const at = Math.floor(random() * 4), choices = [...wrong]
    choices.splice(at, 0, right)
    return { shape: s, choices, answer: at }
  }
}

export class ShadowMatch extends Scene {
  get hint() { return 'Which shadow is the same shape, only turned round? A flipped one does not count · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.next()
  }

  next() { this.q = puzzle() }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  slot(k) { return { x: this.W / 2 + (k - 1.5) * (this.W / 4.2), y: 120 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time - this.frozen[pl] < FREEZE || this.wait) return
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(l.x - this.slot(k).x) < this.W / 9 && Math.abs(l.y - 120) < 50)
    if (k === undefined) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    buzz(10)
    this.pop('Match!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = { k, pl }
    this.after(0.8, () => {
      this.wait = null
      this.frozen = [-9, -9]
      this.next()
    })
  }

  cells(ctx, cells, cx, cy, u, fill, pl) {
    const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1
    for (const [x, y] of cells) {
      const p = this.sp(cx + (x - w / 2 + 0.5) * u, cy + (y - h / 2 + 0.5) * u, pl)
      const dark = fill === '#24213B'
      if (!dark) box(ctx, p.x - u / 2, p.y - u / 2 + 5, u, u, C.ink, { r: 5 })
      box(ctx, p.x - u / 2, p.y - u / 2, u, u, fill, { stroke: dark ? null : C.ink, line: 3, r: dark ? 2 : 5 })
      if (!dark) { box(ctx, p.x - u / 2 + 4, p.y - u / 2 + 4, u - 8, 4, 'rgba(255,255,255,0.55)', { r: 2 }); box(ctx, p.x - u / 2 + 6, p.y - u / 2 + 11, u - 12, u - 17, 'rgba(255,255,255,0.16)', { r: 3 }) }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      // The solid stands in the light of a lamp.
      const lamp = this.sp(this.W / 2, 262, pl)
      disc(ctx, lamp.x, lamp.y, 88, 'rgba(255,240,180,0.35)', 0, false)
      disc(ctx, lamp.x, lamp.y, 70, 'rgba(255,246,205,0.5)', 0, false)
      this.cells(ctx, this.q.shape, this.W / 2, 268, 27, PLAYER_COLOR[pl], pl)
      this.q.choices.forEach((c, k) => {
        const s = this.slot(k), p = this.sp(s.x, s.y, pl)
        const good = this.wait && k === this.q.answer
        box(ctx, p.x - this.W / 9, p.y - 40, (2 * this.W) / 9, 92, 'rgba(36,33,59,0.35)', { r: 14 })
        box(ctx, p.x - this.W / 9, p.y - 46, (2 * this.W) / 9, 92, good ? '#9BD37E' : frozen ? '#F3B4BC' : '#FFF6DF', { stroke: C.ink, line: 4, r: 14 })
        this.cells(ctx, c, s.x, s.y, 13, '#24213B', pl)
      })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, frozen ? 'Not that one!' : `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 18, { angle: a, fill: frozen ? '#FFB3BB' : C.white })
    }
  }
}

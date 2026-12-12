// X Marks the Spot: start at the ship and follow the old directions in your head, so many squares north, so many east. Tap
// where the treasure must be. The same maps for both, longer and longer. First to dig up six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const N = 7, LONG = [2, 3, 3, 4, 4, 5], FREEZE = 2.5
const CELL = 43, MID = 184, WAYS = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0] }

export const walk = (from, steps) => steps.reduce(([x, y], [n, w]) => [x + n * WAYS[w][0], y + n * WAYS[w][1]], from)

/** A start and n steps, each across the one before, that never leave the map nor end where they began. */
export function map(n, random = Math.random) {
  const pick = k => Math.floor(random() * k)
  for (;;) {
    const from = [pick(N), pick(N)], steps = []
    let at = from
    while (steps.length < n) {
      const way = (steps.length ? 'ns'.includes(steps.at(-1)[1][0]) : random() < 0.5) ? ['east', 'west'][pick(2)] : ['north', 'south'][pick(2)], k = 1 + pick(4), to = walk(at, [[k, way]])
      if (to.some(v => v < 0 || v >= N)) { if (random() < 0.1) break; continue }
      steps.push([k, way])
      at = to
    }
    if (steps.length === n && `${at}` !== `${from}`) return { from, steps, at }
  }
}

export class XMarks extends Scene {
  get hint() { return 'Follow the directions from the ship in your head, tap where they end · first to dig up six' }

  build() {
    this.all = LONG.map(n => map(n))
    this.p = PLAYERS.map(() => ({ k: 0, wrong: -9, at: '' }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL) + 3, r = Math.round((l.y - MID) / CELL) + 3
    if (!this.live || this.over || this.time - me.wrong < FREEZE || c < 0 || r < 0 || c >= N || r >= N) return
    if (`${c},${r}` !== `${this.all[me.k].at}`) {
      Object.assign(me, { wrong: this.time, at: `${c},${r}` })
      sfx('thud')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === LONG.length - 1) return this.finish(pl)
    me.k++
    this.pop('Treasure!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, wrong = this.time - me.wrong < FREEZE
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const p = this.sp(this.W / 2 + (x - 3) * CELL, MID + (y - 3) * CELL, pl), bad = wrong && me.at === `${x},${y}`, ship = on && `${g.from}` === `${x},${y}`
        box(ctx, p.x - 20, p.y - 20, 40, 40, ship ? PLAYER_COLOR[pl] : bad ? '#B98A5E' : wrong ? '#E3D3A8' : '#FFE9B0', { stroke: '#8A5A34', line: 3, r: 7 })
        if (ship) label(ctx, '⚓', p.x, p.y, 24, { angle: a })
        else if (bad) label(ctx, '✗', p.x, p.y, 24, { angle: a })
      }
      const at = (x, y) => this.sp(x, y, pl), t = at(this.W / 2, 17), n = at(this.W / 2, 353), s = at(this.W / 2, 382)
      label(ctx, `Map ${me.k + 1} of ${LONG.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
      if (!on) continue
      const words = g.steps.map(([k, w]) => `${k} ${w}`)
      label(ctx, words.slice(0, 3).join(', ') + (words.length > 3 ? ',' : ''), s.x, words.length > 3 ? s.y : (s.y + n.y) / 2, 20, { angle: a, fill: C.yellow })
      if (words.length > 3) label(ctx, words.slice(3).join(', '), n.x, n.y, 20, { angle: a, fill: C.yellow })
    }
  }
}

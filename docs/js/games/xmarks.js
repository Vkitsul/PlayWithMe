// X Marks the Spot: start at the ship and follow the old directions in your head, so many squares north, so many east. Tap
// where the treasure must be. The same maps for both, longer and longer. First to dig up six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    // An old map with burnt edges, a coast line and a compass rose under the squares.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, MID, pl, () => {
      const s = CELL * 3.5 + 7
      ctx.beginPath()
      for (let k = 0; k <= 72; k++) { const side = Math.floor(k / 18) % 4, t = ((k % 18) / 18) * 2 * s - s, j = s + Math.sin(k * 2.7) * 3; ctx.lineTo(...[[t, -j], [j, t], [-t, j], [-j, -t]][side]) }
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#EBCB8C'
      ctx.fill()
      ctx.lineWidth = 7
      ctx.strokeStyle = '#A5693B'
      ctx.stroke()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
  }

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
    me.won = { k: me.k, t: this.time }
    me.k++
    this.pop('Treasure!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, wrong = this.time - me.wrong < FREEZE
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const p = this.sp(this.W / 2 + (x - 3) * CELL, MID + (y - 3) * CELL, pl), bad = wrong && me.at === `${x},${y}`, ship = on && `${g.from}` === `${x},${y}`
        // Sea round the edge, land inside, a few palms and hills to look at; only the counting matters.
        const edge = !x || !y || x === N - 1 || y === N - 1, z = (x * 5 + y * 11 + x * y) % 9
        box(ctx, p.x - 20.5, p.y - 20.5, 41, 41, bad ? '#8A5A34' : edge ? (wrong ? '#A9C4C9' : '#8FD0E0') : wrong ? '#D3C9A0' : '#C4DE94', { stroke: 'rgba(122,72,34,0.55)', line: 2, r: 6 })
        this.facing(ctx, this.W / 2 + (x - 3) * CELL, MID + (y - 3) * CELL, pl, () => {
          if (ship) {
            ctx.rotate(Math.sin(this.time * 2) * 0.08)
            ctx.beginPath()
            ctx.moveTo(-15, 5)
            ctx.lineTo(15, 5)
            ctx.quadraticCurveTo(10, 16, 0, 16)
            ctx.quadraticCurveTo(-10, 16, -15, 5)
            ctx.closePath()
            ctx.fillStyle = '#A5693B'
            ctx.fill()
            ctx.lineWidth = 3
            ctx.strokeStyle = C.ink
            ctx.stroke()
            seg(ctx, 0, 5, 0, -17, C.ink, 4)
            ctx.beginPath()
            ctx.moveTo(2, -16)
            ctx.quadraticCurveTo(17, -8, 13, 2)
            ctx.lineTo(2, 2)
            ctx.closePath()
            ctx.fillStyle = PLAYER_COLOR[pl]
            ctx.fill()
            ctx.stroke()
          } else if (bad) for (const s of [-1, 1]) seg(ctx, -9, -9 * s, 9, 9 * s, C.white, 5)
          else if (edge) { if (z < 4) { const w = Math.sin(this.time * 1.6 + z + x) * 3; ctx.beginPath(); ctx.moveTo(-9 + w, 0); ctx.quadraticCurveTo(-4 + w, -5, w, 0); ctx.quadraticCurveTo(4 + w, 5, 9 + w, 0); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke() } }
          else if (z === 1) { seg(ctx, 0, 11, 2, -3, '#8A5A34', 4); for (const t of [-2.8, -2, -1.1, -0.3]) seg(ctx, 2, -4, 2 + Math.cos(t) * 11, -4 + Math.sin(t) * 8, '#3F9A4E', 4) }
          else if (z === 4) { ctx.beginPath(); ctx.moveTo(-13, 10); ctx.lineTo(-2, -10); ctx.lineTo(4, 0); ctx.lineTo(8, -5); ctx.lineTo(14, 10); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = '#B99A6B'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(90,54,26,0.7)'; ctx.stroke() }
        })
      }
      // The chest that was just dug up, and the way that led to it.
      const w = me.won, age = w ? this.time - w.t : 9
      if (age < 1.2) {
        const g0 = this.all[w.k], xy = ([x, y]) => [this.W / 2 + (x - 3) * CELL, MID + (y - 3) * CELL]
        ctx.globalAlpha = Math.min(1, (1.2 - age) * 3)
        let from = g0.from
        for (const st of g0.steps) { const to = walk(from, [st]), p = this.sp(...xy(from), pl), q = this.sp(...xy(to), pl); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.setLineDash([7, 8]); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = C.red; ctx.stroke(); ctx.setLineDash([]); from = to }
        this.facing(ctx, ...xy(g0.at), pl, () => {
          const k = 1 + Math.sin(age * 16) * Math.exp(-age * 6) * 0.4
          ctx.scale(k, k)
          box(ctx, -19, -7, 38, 22, '#A5693B', { stroke: C.ink, line: 3.5, r: 4 })
          for (const x of [-9, 0, 9]) disc(ctx, x, -8, 6, C.yellow, 2.5, false)
          box(ctx, -20, -25, 40, 13, '#C98A4B', { stroke: C.ink, line: 3.5, r: 6 })
          box(ctx, -4, -2, 8, 9, C.yellow, { stroke: C.ink, line: 2.5, r: 2 })
        })
        ctx.globalAlpha = 1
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

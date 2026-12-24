// Dice Tumble: swipe to roll a big die from square to square. Round its top you see the four sides, and the side you roll away
// from comes up. Bring the asked number to the top right on the marked square. The same squares for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const N = 4, GOAL = 5
const CELL = 68, MID = 226
export const WAYS = { e: [1, 0], w: [-1, 0], n: [0, 1], s: [0, -1] }
/** A die: top, bottom and the four sides. Opposite faces make seven. */
export const START = { t: 1, b: 6, n: 2, s: 5, e: 3, w: 4 }

export function roll({ t, b, n, s, e, w }, way) {
  if (way === 'e') return { t: w, b: e, n, s, e: t, w: b }
  if (way === 'w') return { t: e, b: w, n, s, e: b, w: t }
  if (way === 'n') return { t: s, b: n, n: t, s: b, e, w }
  return { t: n, b: s, n: b, s: t, e, w }
}

/** Where a roll leads, or -1 off the board. */
export function step(i, way) {
  const x = (i % N) + WAYS[way][0], y = Math.floor(i / N) + WAYS[way][1]
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x
}

/** Fewest rolls until the die lies on `at` with `face` on top. */
export function fewest(i, die, at, face) {
  const seen = new Set([i + Object.values(die).join('')])
  for (let row = [[i, die]], n = 0; row.length; n++) {
    if (row.some(([j, d]) => j === at && d.t === face)) return n
    row = row.flatMap(([j, d]) => Object.keys(WAYS).flatMap(way => {
      const k = step(j, way), e = roll(d, way), key = k + Object.values(e).join('')
      return k < 0 || seen.has(key) ? [] : (seen.add(key), [[k, e]])
    }))
  }
}

export class DiceTumble extends Scene {
  get hint() { return 'Swipe to roll the die · the asked number on top, on the marked square · first to five' }

  build() {
    let at = 5
    this.goals = Array.from({ length: GOAL }, () => {
      const all = [...Array(N * N).keys()].filter(i => Math.abs((i % N) - (at % N)) + Math.abs(Math.floor(i / N) - Math.floor(at / N)) > 1)
      return { at: (at = all[Math.floor(Math.random() * all.length)]), face: 1 + Math.floor(Math.random() * 6) }
    })
    this.p = PLAYERS.map(() => ({ n: 0, i: 5, die: START, id: null, rolls: 0 }))
  }

  xy(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * CELL, y: MID + (Math.floor(i / N) - (N - 1) / 2) * CELL } }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) { if (this.p[pl].id === null) Object.assign(this.p[pl], { id, from: this.lp(x, y, pl) }) }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id || !this.live || this.over) return
    const dx = l.x - me.from.x, dy = l.y - me.from.y
    if (Math.hypot(dx, dy) < 30) return
    me.from = l
    const way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 'n' : 's', to = step(me.i, way)
    if (to < 0) return
    me.turn = { way, was: me.die.t, from: me.i, t: this.time }
    Object.assign(me, { i: to, die: roll(me.die, way), rolls: me.rolls + 1 })
    sfx('tap')
    buzz(5)
    const { at, face } = this.goals[me.n]
    if (to !== at || me.die.t !== face) return
    sfx('cheer')
    if (me.n === GOAL - 1) return this.finish(pl)
    me.n++
    this.pop('There!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = N * CELL, g = this.goals[me.n], on = this.live || this.over
      box(ctx, m.x - s / 2 - 12, m.y - s / 2 - 6, s + 24, s + 24, 'rgba(36,20,10,0.35)', { r: 20 })
      box(ctx, m.x - s / 2 - 12, m.y - s / 2 - 12, s + 24, s + 24, '#A5693B', { stroke: C.ink, line: 5, r: 20 })
      box(ctx, m.x - s / 2 - 2, m.y - s / 2 - 2, s + 4, s + 4, '#2F6E5A', { stroke: C.ink, line: 3, r: 10 })
      for (let i = 0; i < N * N; i++) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl), goal = on && i === g.at
        box(ctx, p.x - 32, p.y - 32, 64, 64, goal ? '#9BE37E' : (i + Math.floor(i / N)) % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.18)', goal ? { stroke: C.ink, line: 3, r: 10 } : { r: 10 })
        if (goal && i !== me.i) label(ctx, `${g.face}`, p.x, p.y, 30, { angle: a })
      }
      // The die rolls over its edge: the old top goes down in front while the new one comes up behind.
      const r = me.turn, u = r ? Math.min(1, (this.time - r.t) / 0.18) : 1, q = this.xy(me.i), o = u < 1 ? this.xy(r.from) : q, [dx, dy] = u < 1 ? WAYS[r.way] : [0, 0]
      this.facing(ctx, o.x + (q.x - o.x) * u, o.y + (q.y - o.y) * u, pl, () => {
        box(ctx, -30, -24, 62, 62, 'rgba(10,30,24,0.45)', { r: 13 })
        const up = 1 + Math.sin(u * Math.PI) * 0.1, face = (v, cx, cy, w, h, col) => {
          if (w < 3 || h < 3) return
          box(ctx, cx - w / 2, cy - h / 2, w, h, col, { stroke: C.ink, line: 4, r: Math.min(12, w / 2, h / 2) })
          ctx.save()
          ctx.translate(cx, cy)
          ctx.scale(w / 62, h / 62)
          box(ctx, -24, -26, 48, 5, 'rgba(255,255,255,0.8)', { r: 2.5 })
          label(ctx, `${v}`, 0, 0, 32, { fill: PLAYER_COLOR[pl], outline: null })
          ctx.restore()
        }
        ctx.scale(up, up)
        if (u < 1) {
          const L = 62, a1 = L * (1 - u), a2 = L * u
          if (dx) { face(r.was, dx * (L - a1) / 2, 0, a1, L, '#C9D1E4'); face(me.die.t, -dx * (L - a2) / 2, 0, a2, L, '#FFFDF7') } else { face(r.was, 0, -dy * (L - a1) / 2, L, a1, '#C9D1E4'); face(me.die.t, 0, dy * (L - a2) / 2, L, a2, '#FFFDF7') }
        } else {
          face(me.die.t, 0, 0, 62, 62, '#FFFDF7')
          for (const [way, [x, y]] of Object.entries(WAYS)) label(ctx, `${me.die[way]}`, x * 23, -y * 23, 13, { fill: '#6B7285', outline: null })
        }
      })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, on ? `${g.face} on top, on the green · ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}` : 'Roll the die', t.x, t.y, 17, { angle: a })
    }
  }
}

// Sight Read: five notes on the lines, seven keys below. Play them from left to right; a wrong key costs a moment. The little
// note in front is a C, the rest is counting up. The same tune for both. First to play four bars.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const BARS = 4, LONG = 5, NAMES = 'CDEFGAB', STUCK = 0.6
const FOOT = 238, STEP = 9.5, KEY = 50

/** Notes as steps above the low C, every bar a little wider than the one before; neighbours are never the same. */
export function tune(random = Math.random) {
  const out = []
  for (let i = 0; i < BARS * LONG; i++) {
    const top = [5, 7, 9, 11][Math.floor(i / LONG)]
    let n
    do n = Math.floor(random() * (top + 1)); while (n === out.at(-1))
    out.push(n)
  }
  return out
}

export class SightRead extends Scene {
  get hint() { return 'Play the notes from left to right · the grey one is a C · first to play four bars' }

  build() {
    this.tune = tune()
    this.p = PLAYERS.map(() => ({ n: 0, wrong: -9, key: -1, at: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), k = Math.round((l.x - this.W / 2) / KEY) + 3
    if (!this.live || this.over || this.time - me.wrong < STUCK || k < 0 || k > 6 || l.y < 44 || l.y > 190) return
    Object.assign(me, { key: k, at: this.time })
    if (k !== this.tune[me.n] % 7) {
      me.wrong = this.time
      sfx('splat')
      return buzz(25)
    }
    sfx(`note${k % 4}`)
    buzz(5)
    me.n++
    if (me.n === this.tune.length) return this.finish(pl)
    if (me.n % LONG === 0) (sfx('cheer'), this.pop('Bravo!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.05 }))
  }

  note(ctx, pl, x, n, color) {
    const y = FOOT + n * STEP, p = this.sp(x, y, pl), up = n < 6 ? 1 : -1, u = this.sp(x + up * 9, y, pl), v = this.sp(x + up * 9, y + up * 42, pl)
    if (!n) { const l = this.sp(x - 18, y, pl), r = this.sp(x + 18, y, pl); seg(ctx, l.x, l.y, r.x, r.y, C.ink, 3) }
    seg(ctx, u.x, u.y, v.x, v.y, C.ink, 3.5)
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 11.5, 8.5, this.angle(pl) - 0.35, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), bar = Math.min(BARS - 1, Math.floor(me.n / LONG)), stuck = this.time - me.wrong < STUCK
      const m = this.sp(this.W / 2, FOOT + 6 * STEP, pl)
      box(ctx, m.x - 178, m.y - 78, 356, 156, C.cream, { stroke: C.ink, line: 5, r: 14 })
      for (const n of [2, 4, 6, 8, 10]) { const l = this.sp(20, FOOT + n * STEP, pl), r = this.sp(this.W - 20, FOOT + n * STEP, pl); seg(ctx, l.x, l.y, r.x, r.y, '#5C5675', 2.5) }
      this.note(ctx, pl, 46, 0, '#A7A3B8')
      const c = this.sp(46, FOOT + 5 * STEP, pl)
      label(ctx, 'C', c.x, c.y, 20, { angle: a })
      if (this.live || this.over) for (let i = 0; i < LONG; i++) {
        const k = bar * LONG + i
        this.note(ctx, pl, 106 + i * 56, this.tune[k], k < me.n ? '#7BD88F' : k === me.n ? C.yellow : C.ink)
      }
      for (let k = 0; k < 7; k++) {
        const p = this.sp(this.W / 2 + (k - 3) * KEY, 116, pl), hit = me.key === k && this.time - me.at < 0.2
        box(ctx, p.x - KEY / 2 + 1, p.y - 68, KEY - 2, 136, hit ? (stuck ? '#FF7A6B' : '#9BD37E') : stuck ? '#C9C6D6' : C.white, { stroke: C.ink, line: 4, r: 8 })
        const n = this.sp(this.W / 2 + (k - 3) * KEY, 70, pl)
        label(ctx, NAMES[k], n.x, n.y, 23, { angle: a })
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Note ${Math.min(me.n + 1, this.tune.length)} of ${this.tune.length} · them ${Math.min(this.p[1 - pl].n + 1, this.tune.length)}`, t.x, t.y, 17, { angle: a })
    }
  }
}

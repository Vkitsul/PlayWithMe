// Dial It: a number shows for a moment, then you dial it from memory. A wrong digit and you see it again from the start. Every
// number is one digit longer. The same numbers for both. First to make five calls.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GOAL = 5
const KEYS = '1234567890', WIDE = 96, HIGH = 50

/** Seconds a number of n digits stays in sight. */
export const sight = n => 0.6 + 0.32 * n

/** n digits, no two neighbours alike. */
export function number(n, random = Math.random) {
  let out = ''
  while (out.length < n) { const d = `${Math.floor(random() * 10)}`; if (d !== out.at(-1)) out += d }
  return out
}

export class DialIt extends Scene {
  get hint() { return 'Remember the number, then dial it · first to make five calls' }

  build() {
    this.all = Array.from({ length: GOAL }, (_, i) => number(4 + i))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, t0: 0, wrong: -9 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  key(i) { return i < 9 ? { x: this.W / 2 + ((i % 3) - 1) * (WIDE + 10), y: 238 - Math.floor(i / 3) * (HIGH + 8) } : { x: this.W / 2, y: 238 - 3 * (HIGH + 8) } }

  showing(me) { return this.time - me.t0 < sight(this.all[me.k].length) }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    // The telephone itself, in its owner's color, with the slits of the speaker.
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 198, pl)
      box(ctx, p.x - 172, p.y - 154, 344, 324, 'rgba(36,33,59,0.35)', { r: 34 })
      box(ctx, p.x - 172, p.y - 163, 344, 324, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 34 })
      box(ctx, p.x - 160, p.y - 151, 320, 300, 'rgba(255,255,255,0.18)', { r: 26 })
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const q = this.sp(this.W / 2 + s * (72 + k * 18), 64, pl); box(ctx, q.x - 4, q.y - 13, 8, 26, 'rgba(36,33,59,0.4)', { r: 4 }) }
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.showing(me)) return
    const i = [...KEYS].findIndex((_, k) => { const q = this.key(k); return Math.abs(q.x - l.x) <= WIDE / 2 + 4 && Math.abs(q.y - l.y) <= HIGH / 2 + 3 })
    if (i < 0) return
    if (KEYS[i] !== this.all[me.k][me.n]) {
      Object.assign(me, { n: 0, t0: this.time, wrong: this.time })
      sfx('splat')
      return buzz(25)
    }
    me.press = { i, t: this.time }
    sfx(`note${i % 4}`)
    buzz(5)
    if (++me.n < this.all[me.k].length) return
    sfx('cheer')
    if (me.k === GOAL - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, n: 0, t0: this.time + 0.5 })
    this.pop('Hello?', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = this.all[me.k], on = this.live || this.over, shows = this.showing(me), s = this.sp(this.W / 2, 312, pl)
      box(ctx, s.x - 150, s.y - 32, 300, 64, this.time - me.wrong < 0.4 ? '#FFB3A7' : '#C9EBB9', { stroke: C.ink, line: 5, r: 14 })
      box(ctx, s.x - 145, s.y - 27, 290, 9, 'rgba(36,60,40,0.2)', { r: 5 })
      if (on) label(ctx, (shows ? [...want] : [...want].map((d, i) => (i < me.n ? d : '·'))).join(' '), s.x, s.y, want.length > 6 ? 31 : 38, { angle: a })
      ;[...KEYS].forEach((d, i) => {
        const q = this.key(i), p = this.sp(q.x, q.y, pl)
        const age = me.press?.i === i ? this.time - me.press.t : 9, down = age < 0.16 ? 5 : 0, lit = Math.max(0, 1 - age / 0.4)
        box(ctx, p.x - WIDE / 2, p.y - HIGH / 2 + 5, WIDE, HIGH - 2, C.ink, { r: 14 })
        box(ctx, p.x - WIDE / 2, p.y - HIGH / 2 + down, WIDE, HIGH - 4, shows ? '#B9C3D9' : lit ? '#FFE58A' : '#FFF9EA', { stroke: C.ink, line: 4, r: 14 })
        box(ctx, p.x - WIDE / 2 + 10, p.y - HIGH / 2 + 5 + down, WIDE - 20, 5, 'rgba(255,255,255,0.7)', { r: 2.5 })
        label(ctx, d, p.x, p.y - 2 + down, 26, { angle: a })
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Call ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

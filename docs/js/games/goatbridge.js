// Goat Bridge, after the old pencil game of Footsteps: both goats have twenty-four strength for the whole game. Each time both spend some in
// secret, and who spends more pushes the other one plank back. Three planks push a goat off the bridge. With no strength left on either side
// the goat that is further ahead wins; if neither is, both rest and get half of it back, twice at most.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const STRENGTH = 24, PLANKS = 3, MOST = 9
const PLANK = 34

export const initial = () => ({ left: [STRENGTH, STRENGTH], at: 0, rests: 2 })
/** Both spend; `at` counts the planks Blue has pushed Red back, below 0 the other way. */
export function push(s, [a, b]) {
  const left = [s.left[0] - a, s.left[1] - b], at = s.at + Math.sign(a - b)
  return at || left[0] || left[1] || !s.rests ? { left, at, rests: s.rests } : { left: [STRENGTH / 2, STRENGTH / 2], at, rests: s.rests - 1, rested: true }
}
/** The winner, -1 for a draw, null while it goes on. */
export const over = s => (s.at >= PLANKS ? 0 : s.at <= -PLANKS ? 1 : s.left[0] || s.left[1] ? null : s.at > 0 ? 0 : s.at < 0 ? 1 : -1)

export class GoatBridge extends Scene {
  get hint() { return 'Spend strength in secret · who spends more pushes one plank · 24 for the whole game · three planks and the other falls' }

  build() {
    this.s = initial()
    this.slide = 0
    this.ask()
  }

  /** A goat with nothing left spends nothing. */
  ask() {
    this.spent = this.s.left.map(n => (n ? null : 0))
    this.shown = false
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (let k = -PLANKS; k <= PLANKS; k++) box(ctx, this.w / 2 - 62, this.midY - k * PLANK - PLANK / 2 + 2, 124, PLANK - 4, Math.abs(k) === PLANKS ? '#C4624F' : '#C98F55', { stroke: C.ink, line: 4, r: 7 })
    for (const s of [-1, 1]) for (const [w, col] of [[9, C.ink], [4, '#F3DDAE']]) seg(ctx, this.w / 2 + s * 74, this.midY - PLANK * 3.6, this.w / 2 + s * 74, this.midY + PLANK * 3.6, col, w)
  }

  key(n) { return { x: this.W / 2 + (((n - 1) % 5) - (n > 5 ? 1.5 : 2)) * 66, y: n > 5 ? 74 : 134 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.shown || this.spent[pl] !== null) return
    const l = this.lp(x, y, pl)
    for (let n = 1; n <= Math.min(MOST, this.s.left[pl]); n++) if (Math.abs(this.key(n).x - l.x) < 32 && Math.abs(this.key(n).y - l.y) < 29) {
      this.spent[pl] = n
      sfx('tap')
      buzz(6)
      if (!this.spent.includes(null)) this.clash()
      return
    }
  }

  clash() {
    this.shown = true
    this.after(0.8, () => {
      const old = this.s.at
      this.s = push(this.s, this.spent)
      sfx(this.s.at === old ? 'tick' : 'thud')
      buzz(20)
      if (this.s.rested) { delete this.s.rested; this.pop('A rest! Strength back', { size: 26, color: C.yellow, hold: 0.5 }) }
      else if (this.s.at === old) this.pop('Nobody moves', { size: 26, color: C.white, hold: 0.4 })
    })
    this.after(2.1, () => {
      const won = over(this.s)
      if (won !== null) return this.finish(won < 0 ? null : won)
      this.ask()
    })
  }

  tick(dt) { this.slide += (this.s.at - this.slide) * Math.min(1, dt * 9) }

  /** A goat seen from above; `up` is 1 for one that pushes up the screen. */
  goat(ctx, x, y, up, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1.5, 1.5 * up)
    for (const [w, col] of [[30, C.ink], [24, '#FFF8EA']]) seg(ctx, 0, 14, 0, 27, col, w)
    disc(ctx, 0, 21, 7, color, 2.5, false)
    for (const s of [-1, 1]) for (const [w, col] of [[8.5, C.ink], [4, '#B9A58A']]) { seg(ctx, s * 7, -4, s * 17, 0, col, w); seg(ctx, s * 17, 0, s * 19, 10, col, w) }
    disc(ctx, 0, 0, 12, '#FFF8EA', 3, false)
    for (const s of [-1, 1]) disc(ctx, s * 5, -1, 1.9, C.ink, 0, false)
    ctx.restore()
  }

  draw(ctx) {
    const y = this.midY - this.slide * PLANK, shake = this.shown && Math.abs(this.s.at - this.slide) < 0.02 ? Math.sin(this.time * 40) * 1.5 : 0
    this.goat(ctx, this.w / 2 + shake, y + 19, 1, PLAYER_COLOR[0])
    this.goat(ctx, this.w / 2 - shake, y - 19, -1, PLAYER_COLOR[1])
    for (const pl of PLAYERS) {
      const a = this.angle(pl), put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }, ask = this.live && !this.over && this.spent[pl] === null
      for (let n = 1; n <= MOST; n++) {
        const q = this.key(n), p = this.sp(q.x, q.y, pl), on = ask && n <= this.s.left[pl]
        box(ctx, p.x - 29, p.y - 25, 58, 50, on ? '#FFF3B8' : '#CBD3DC', { stroke: C.ink, line: 4, r: 13 })
        label(ctx, `${n}`, p.x, p.y, 25, { angle: a, alpha: on ? 1 : 0.5 })
      }
      put(this.shown ? `You ${this.spent[pl]} · them ${this.spent[1 - pl]}` : ask ? 'How much strength?' : 'Ready…', this.W / 2, 184, 22, { fill: C.yellow })
      put(`Strength left: you ${this.s.left[pl]} · them ${this.s.left[1 - pl]}`, this.W / 2, 26, 17)
    }
  }
}

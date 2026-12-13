// Lemonade Stand: you see the weather and so how many will be thirsty. Both set a price from one to five in secret. At the same price half
// the people come to each, otherwise two in three go to the cheaper stand. Seven days; most money wins.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const DAYS = 7
export const WEATHER = [['Rain', 6, '🌧️'], ['Clouds', 12, '⛅'], ['Sun', 18, '☀️'], ['Heat wave', 24, '🥵']]

/** What both earn when `people` are thirsty. */
export const sell = (people, [a, b]) => (a === b ? [a, b].map(p => (p * people) / 2) : [a, b].map((p, k) => (p * people * (p < [b, a][k] ? 2 : 1)) / 3))

export class Lemonade extends Scene {
  get hint() { return 'Pick a price in secret · two in three buy where it is cheaper, at the same price half and half · most money in seven days' }

  build() {
    this.money = [0, 0]
    this.day = 0
    this.wake()
  }

  wake() {
    this.sky = WEATHER[Math.floor(Math.random() * WEATHER.length)]
    this.price = [null, null]
    this.sold = null
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  tag(n) { return { x: this.W / 2 + (n - 3) * 68, y: 82 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.sold || this.price[pl] !== null) return
    const l = this.lp(x, y, pl), n = [1, 2, 3, 4, 5].find(n => Math.abs(this.tag(n).x - l.x) < 33 && Math.abs(this.tag(n).y - l.y) < 32)
    if (!n) return
    this.price[pl] = n
    sfx('tap')
    buzz(6)
    if (this.price.includes(null)) return
    this.sold = sell(this.sky[1], this.price)
    for (const k of PLAYERS) this.money[k] += this.sold[k]
    this.after(0.35, () => {
      sfx('cheer')
      for (const k of PLAYERS) this.pop(`+${this.sold[k]}`, { players: [k], at: { x: this.W / 2 + 110, y: 190 }, size: 36, color: C.yellow, hold: 0.9 })
    })
    this.after(2.6, () => (++this.day === DAYS ? this.finish(leader(this.money)) : this.wake()))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }, at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }
      // The stand, with the jug and the price that was set.
      for (const [w, col] of [[12, C.ink], [6, '#B5713C']]) for (const s of [-72, 72]) seg(ctx, ...at(this.W / 2 + s, 150), ...at(this.W / 2 + s, 262), col, w)
      for (let k = 0; k < 6; k++) { const p = this.sp(this.W / 2 + (k - 2.5) * 29, 262, pl); box(ctx, p.x - 14.5, p.y - 17, 29, 34, k % 2 ? C.white : C.yellow, { stroke: C.ink, line: 3, r: 6 }) }
      const c = this.sp(this.W / 2, 164, pl)
      box(ctx, c.x - 88, c.y - 22, 176, 44, '#E7A462', { stroke: C.ink, line: 4.5, r: 8 })
      disc(ctx, ...at(this.W / 2, 208), 17, PLAYER_COLOR[pl], 4)
      for (const s of [-1, 1]) disc(ctx, ...at(this.W / 2 + s * 6, 211), 2.3, C.ink, 0, false)
      if (this.live || this.over) {
        put(this.sold ? `at ${this.price[pl]}` : this.price[pl] === null ? 'Your price?' : 'Price set', this.W / 2, 163, 21, { fill: C.white })
        put(this.sky[2], this.W / 2 - 74, 342, 42, { outline: null })
        put(`${this.sky[0]}`, this.W / 2 + 28, 354, 22)
        put(`${this.sky[1]} thirsty people`, this.W / 2 + 28, 328, 17)
        if (this.sold) put(`They: ${this.sold[1 - pl]} at ${this.price[1 - pl]}`, this.W / 2, 300, 18, { fill: PLAYER_COLOR[1 - pl] })
      }
      for (let n = 1; n <= 5; n++) {
        const q = this.tag(n), p = this.sp(q.x, q.y, pl), ask = this.live && this.price[pl] === null && !this.sold
        box(ctx, p.x - 29, p.y - 27, 58, 54, ask ? '#FFF3B8' : '#D9D5C4', { stroke: C.ink, line: 4, r: 13 })
        label(ctx, `${n}`, p.x, p.y, 28, { angle: a, alpha: ask ? 1 : 0.6 })
      }
      put(`Day ${Math.min(DAYS, this.day + 1)} of ${DAYS} · you ${this.money[pl]} · them ${this.money[1 - pl]}`, this.W / 2, 28, 17)
    }
  }
}

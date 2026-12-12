// Book Order: eight books to put back in alphabetical order. Tap them from first to last; a wrong one costs a moment. Every
// shelf is harder: other letters, then the same first letter, then the same two. First to fill three shelves.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const ON = 8, SHELVES = 3, FREEZE = 0.8
const SPINES = ['#E8603F', '#3D7DD8', '#37B26C', '#8A5CC9', '#D98E28', '#16A085', '#C9456B', '#5B6FD0']
export const WORDS = [
  ['apple bread cloud drum eagle fox goose hat igloo jam kite lemon mouse nest owl piano queen river snow tiger umbrella violin whale yarn zebra'],
  ['bacon beach bell bike blanket boat bridge bucket butter', 'paint pear pepper phone pillow plate pocket pretzel puddle', 'sand school seal shell sink sled smoke snail soap spoon square sugar swan'],
  ['stair stamp star steam stick stone stool storm straw street stump', 'cabin cactus cake camel candle candy cane carrot castle cat', 'paddle page paint palace pancake panda paper parrot pasta path'],
].map(level => level.map(s => s.split(' ')))

const mix = (a, random) => a.map(v => [random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1])

/** Eight words of the level in any order but the right one. */
export function shelf(level, random = Math.random) {
  const all = mix(WORDS[level][Math.floor(random() * WORDS[level].length)], random).slice(0, ON)
  return all.every((w, i) => !i || all[i - 1] < w) ? all.reverse() : all
}

export class BookOrder extends Scene {
  get hint() { return 'Tap the books in alphabetical order · first to fill three shelves' }

  build() {
    this.all = Array.from({ length: SHELVES }, (_, i) => { const words = shelf(i); return { words, order: [...words].sort() } })
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, wrong: -9, at: -1 }))
  }

  xy(i) { return { x: this.W / 2 + (i % 2 ? 84 : -84), y: 296 - Math.floor(i / 2) * 60 } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { words, order } = this.all[me.k]
    if (!this.live || this.over || this.time - me.wrong < FREEZE) return
    const i = words.findIndex((_, k) => { const q = this.xy(k); return Math.abs(q.x - l.x) < 82 && Math.abs(q.y - l.y) < 29 })
    if (i < 0 || order.indexOf(words[i]) < me.n) return
    if (words[i] !== order[me.n]) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    sfx('tap')
    buzz(5)
    if (++me.n < ON) return
    sfx('cheer')
    if (me.k === SHELVES - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, n: 0 })
    this.pop('In order!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { words, order } = this.all[me.k], wrong = this.time - me.wrong < FREEZE
      if (this.live || this.over) words.forEach((w, i) => {
        const q = this.xy(i), done = order.indexOf(w) < me.n, p = this.sp(q.x + (wrong && i === me.at ? Math.sin(this.time * 50) * 4 : 0), q.y, pl)
        ctx.globalAlpha = done ? 0.25 : 1
        box(ctx, p.x - 78, p.y - 24, 156, 48, wrong && i === me.at ? '#8A8FA3' : SPINES[i], { stroke: C.ink, line: 4, r: 8 })
        label(ctx, w, p.x, p.y, 21, { angle: a })
        ctx.globalAlpha = 1
      })
      const t = this.sp(this.W / 2, 36, pl), them = this.p[1 - pl]
      label(ctx, `Shelf ${me.k + 1} of ${SHELVES}, ${me.n} books · them ${them.k + 1}, ${them.n}`, t.x, t.y, 17, { angle: a })
    }
  }
}

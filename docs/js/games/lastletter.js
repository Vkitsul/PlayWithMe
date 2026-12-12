// Last Letter: a handful of words that make one chain, each beginning with the letter the one before ended with. Tap them in
// the right order; tap the chain to take the last one back. The same words for both. First to make three chains.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const SIZES = [5, 6, 8], FREEZE = 1
export const WORDS = 'apple egg grape elephant tiger rabbit table ear rocket tractor rose eagle engine nose eye earth hat train night tea arm moon needle nest tent tooth hand dog goat king garden net toast tree island door robot tail lemon nut teapot pen neck kite olive window wolf frog glove eel lion nail leaf fish hammer rain lamp panda ant turtle snail ladder ring gate pear road desk kettle snake swan star roof foot sun north heart thumb bread drum milk knee ship pencil lizard duck key yogurt yard dragon orange otter river rope spoon pizza acorn owl'.split(' ')

/** n words in a chain, shuffled, and the letter it begins with. */
export function words(n, random = Math.random) {
  for (;;) {
    const all = [WORDS[Math.floor(random() * WORDS.length)]]
    while (all.length < n) {
      const next = WORDS.filter(w => w[0] === all.at(-1).at(-1) && !all.includes(w))
      if (!next.length) break
      all.push(next[Math.floor(random() * next.length)])
    }
    // Ending on a letter that every other word begins with would leave nothing to think about.
    if (all.length === n && new Set(all.map(w => w[0])).size > n / 2) return { open: all[0][0], words: all.map(w => [random(), w]).sort((a, b) => a[0] - b[0]).map(w => w[1]) }
  }
}

/** The letter the next word needs. */
export const need = (g, chain) => (chain.length ? g.words[chain.at(-1)].at(-1) : g.open)

export class LastLetter extends Scene {
  get hint() { return 'Each word begins with the last letter of the one before · tap the chain to take one back · first to make three' }

  build() {
    this.all = SIZES.map(n => words(n))
    this.p = PLAYERS.map(() => ({ k: 0, chain: [], wrong: -9, at: -1 }))
  }

  xy(i) { return { x: this.W / 2 + (i % 2 ? 84 : -84), y: 228 - Math.floor(i / 2) * 52 } }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k]
    if (!this.live || this.over || this.time - me.wrong < FREEZE) return
    if (l.y > 262 && l.y < 380) {
      if (me.chain.length) (me.chain.pop(), sfx('tick'))
      return
    }
    const i = g.words.findIndex((_, k) => { const q = this.xy(k); return Math.abs(q.x - l.x) < 80 && Math.abs(q.y - l.y) < 25 })
    if (i < 0 || me.chain.includes(i)) return
    if (g.words[i][0] !== need(g, me.chain)) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    me.chain.push(i)
    sfx('tap')
    buzz(5)
    if (me.chain.length < g.words.length) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, chain: [] })
    this.pop('All aboard!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, wrong = this.time - me.wrong < FREEZE
      g.words.forEach((w, i) => {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl), used = me.chain.includes(i)
        box(ctx, p.x - 78, p.y - 22, 156, 44, used ? '#9BD37E' : wrong && me.at === i ? '#FFB3A7' : C.cream, { stroke: C.ink, line: 4, r: 12 })
        if (on) label(ctx, w, p.x, p.y, 23, { angle: a, alpha: used ? 0.45 : 1 })
      })
      const m = this.sp(this.W / 2, 318, pl), last = me.chain.length ? g.words[me.chain.at(-1)] : '', b = this.sp(this.W / 2 + 92, 318, pl), v = this.sp(this.W / 2 - 40, 318, pl)
      box(ctx, m.x - 150, m.y - 34, 300, 68, '#B98A5E', { stroke: C.ink, line: 5, r: 14 })
      box(ctx, b.x - 28, b.y - 26, 56, 52, C.yellow, { stroke: C.ink, line: 4, r: 10 })
      if (on) label(ctx, need(g, me.chain).toUpperCase(), b.x, b.y, 34, { angle: a })
      if (on) label(ctx, last || 'Begin with', v.x, v.y, last ? 28 : 22, { angle: a })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Chain ${me.k + 1} of ${SIZES.length}, ${me.chain.length} of ${g.words.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

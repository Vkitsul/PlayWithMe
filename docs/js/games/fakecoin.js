// Fake Coin, the old puzzle: nine coins look the same, but one is heavier. Tap coins onto the left pan, again for the right,
// again to take them off, and weigh. Sure? Say which one is fake. The same coins for both. First to find three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const GOAL = 3, COINS = 9, WEIGH = 1.2, WRONG = 4

/** -1 if the left pan goes down, 1 if the right one does, 0 if level. `on` says where each coin lies: 0 off, 1 left, 2 right. */
export function weigh(on, fake) {
  const load = p => on.filter(v => v === p).length + (on[fake] === p ? 0.5 : 0), d = load(2) - load(1)
  return Math.sign(d)
}

export class FakeCoin extends Scene {
  get hint() { return 'One coin is heavier · tap coins onto the pans and weigh · then say which is fake · first to three' }

  build() {
    this.fakes = Array.from({ length: GOAL }, () => Math.floor(Math.random() * COINS))
    this.p = PLAYERS.map(() => ({ n: 0, on: Array(COINS).fill(0), tilt: 0, shown: false, say: false, until: 0 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  /** Coins off the scale wait in a row; on a pan they stand in rows of three. */
  place(me, i) {
    const v = me.on[i]
    if (!v) return { x: this.W / 2 + (i - (COINS - 1) / 2) * 40, y: 154 }
    const k = me.on.slice(0, i).filter(q => q === v).length, s = v === 1 ? -1 : 1
    return { x: this.W / 2 + s * 96 + ((k % 3) - 1) * 36, y: 268 + Math.floor(k / 3) * 35 + s * me.tilt * -20 }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.until) return
    if (Math.abs(l.y - 86) < 28) {
      if (l.x > this.W / 2) (me.say = !me.say), sfx('tick')
      else if (me.on.some(Boolean)) {
        me.say = false
        me.until = this.time + WEIGH
        me.shown = true
        // The beam swings past its place and settles.
        this.tween(me, 'tilt', weigh(me.on, this.fakes[me.n]), 0.9, k => 1 - Math.exp(-6 * k) * Math.cos(k * 15) * (1 - k))
        sfx('roll')
      }
      return
    }
    const i = me.on.findIndex((_, i) => { const q = this.place(me, i); return Math.hypot(q.x - l.x, q.y - l.y) < 20 })
    if (i < 0) return
    if (!me.say) {
      me.on[i] = (me.on[i] + 1) % 3
      if (me.shown) (me.shown = false), this.tween(me, 'tilt', 0, 0.2)
      sfx('tap')
      return buzz(4)
    }
    me.say = false
    if (i !== this.fakes[me.n]) {
      me.until = this.time + WRONG
      sfx('splat')
      this.pop('That one is real…', { players: [pl], size: 26, color: C.yellow, hold: 0.8 })
      return buzz(30)
    }
    sfx('cheer')
    if (me.n === GOAL - 1) return this.finish(pl)
    this.pop('Fake!', { players: [pl], size: 38, color: PLAYER_COLOR[pl], hold: 0.2 })
    Object.assign(me, { n: me.n + 1, on: Array(COINS).fill(0), tilt: 0, shown: false })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(this.W / 2 + x, y, pl), busy = this.time < me.until
      const dy = me.tilt * 20
      // Brass scales: a turned post on a foot, a beam with a pointer, and dishes on chains.
      this.facing(ctx, this.W / 2, 0, pl, () => {
        box(ctx, -44, -212, 88, 16, '#8A5230', { stroke: C.ink, line: 4, r: 8 })
        for (const [w, col] of [[15, C.ink], [8, '#E0A93A']]) seg(ctx, 0, -214, 0, -366, col, w)
        disc(ctx, 0, -262, 9, '#F2C14E', 4, false)
        const lean = Math.atan2(dy, 96), tip = s => [s * 96, -366 + s * dy]
        for (const [w, col] of [[15, C.ink], [8, '#F2C14E']]) seg(ctx, ...tip(-1), ...tip(1), col, w)
        ctx.save()
        ctx.translate(0, -366)
        ctx.rotate(lean)
        for (const [w, col] of [[8, C.ink], [3.5, '#FF7A6B']]) seg(ctx, 0, 0, 0, 34, col, w)
        ctx.restore()
        disc(ctx, 0, -366, 11, '#FF7A6B', 4)
        for (const s of [-1, 1]) {
          const [x, y] = tip(s), low = -246 + s * dy
          for (const e of [-54, 54]) { ctx.setLineDash([5, 4]); seg(ctx, x, y, x + e, low, C.ink, 4); ctx.setLineDash([]) }
          disc(ctx, x, y, 6, '#F2C14E', 3, false)
          ctx.beginPath()
          ctx.moveTo(x - 62, low - 2)
          ctx.quadraticCurveTo(x, low + 34, x + 62, low - 2)
          ctx.closePath()
          ctx.lineJoin = 'round'
          ctx.fillStyle = '#E0A93A'
          ctx.fill()
          ctx.lineWidth = 4.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          seg(ctx, x - 40, low + 7, x - 14, low + 13, 'rgba(255,255,255,0.55)', 4)
        }
      })
      if (this.live || this.over) me.on.forEach((_, i) => {
        const q = this.place(me, i), p = this.sp(q.x, q.y, pl)
        disc(ctx, p.x, p.y, 17, me.say ? '#FFB3A8' : '#FFC93D', 4)
        disc(ctx, p.x, p.y, 11, me.say ? '#FF9C93' : '#FFDF7A', 2, false)
        label(ctx, String.fromCharCode(65 + i), p.x, p.y, 15, { angle: a, fill: '#8A5230', outline: null })
        shine(ctx, p.x, p.y, 17)
      })
      for (const [x, text, on] of [[-88, 'Weigh', false], [88, me.say ? 'Tap it!' : 'Fake one?', me.say]]) {
        const p = at(x, 86)
        box(ctx, p.x - 80, p.y - 24, 160, 48, busy ? '#A7A3B8' : on ? '#FF9C93' : C.yellow, { stroke: C.ink, line: 4, r: 22 })
        label(ctx, text, p.x, p.y, 20, { angle: a })
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Found ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}

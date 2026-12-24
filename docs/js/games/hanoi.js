// Ring Towers, the old puzzle of the towers of Hanoi: bring all rings onto the post with the star, one at a time, and never a
// bigger ring on a smaller one. The same start for both. First through two towers.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

/** Rings, and how many moves it takes at least. */
export const TOWERS = [[3, 6], [4, 11]]
const PAINT = ['#FFD34D', '#7BD88F', '#4C9BFF', '#FF7A6B'], HIGH = 36, FOOT = 104, WIDE = 118

/** `at[v]` is the post of ring v, 0 the smallest. */
export const top = (at, post) => at.indexOf(post)
export function move(at, from, to) {
  const v = top(at, from), w = top(at, to)
  return v < 0 || from === to || (w >= 0 && w < v) ? null : at.map((p, i) => (i === v ? to : p))
}

/** Moves needed from every start to have all rings on the last post. */
export function far(n) {
  const home = Array(n).fill(2), out = new Map([[`${home}`, 0]])
  for (let row = [home], d = 1; row.length; d++) {
    const next = []
    for (const at of row) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) { const t = move(at, a, b); if (t && !out.has(`${t}`)) (out.set(`${t}`, d), next.push(t)) }
    row = next
  }
  return out
}

export function tower([n, least], random = Math.random) {
  const all = [...far(n)].filter(([, d]) => d >= least)
  return all[Math.floor(random() * all.length)][0].split(',').map(Number)
}

export class Hanoi extends Scene {
  get hint() { return 'All rings onto the starred post, one at a time, never a bigger one on a smaller · tap a post, then another' }

  build() {
    this.all = TOWERS.map(t => tower(t))
    this.p = PLAYERS.map(() => ({ k: 0, at: this.all[0], pick: null, no: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), post = Math.round((l.x - this.W / 2) / WIDE) + 1
    if (!this.live || this.over || post < 0 || post > 2 || l.y < 50 || l.y > 360) return
    if (me.pick === null) {
      if (top(me.at, post) < 0) return
      me.pick = post
      return sfx('tick')
    }
    const to = move(me.at, me.pick, post), from = me.pick
    if (post !== me.pick && !to) {
      me.no = this.time
      sfx('splat')
      buzz(20)
    } else if (to) {
      const v = top(me.at, from)
      me.fly = { v, from, to: post, low: me.at.filter(p => p === from).length - 1, t: this.time }
      me.at = to
      sfx('tap')
      buzz(6)
    }
    me.pick = null
    if (me.at.some(v => v !== 2)) return
    sfx('cheer')
    if (me.k === TOWERS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, at: this.all[me.k + 1] })
    this.pop('One more!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, put = (x, y, w, h, col, o) => { const p = this.sp(x, y, pl); box(ctx, p.x - w / 2, p.y - h / 2, w, h, col, o) }
      for (const k of [0, 1, 2]) put(this.W / 2 + (k - 1) * WIDE, FOOT + 88, 14, 186, '#B98A5E', { stroke: C.ink, line: 4, r: 6 })
      // Posts of turned wood with a knob, on a board with a shadow.
      this.facing(ctx, this.W / 2, FOOT, pl, () => {
        for (const k of [-1, 0, 1]) { seg(ctx, k * WIDE - 3, -170, k * WIDE - 3, 0, 'rgba(255,255,255,0.35)', 3); disc(ctx, k * WIDE, -184, 10, k === 1 ? C.yellow : '#D9AE7C', 4, false) }
        ctx.beginPath()
        ctx.ellipse(0, 38, 178, 9, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,60,33,0.25)'
        ctx.fill()
      })
      put(this.W / 2, FOOT - 26, 350, 18, '#8A5A34', { stroke: C.ink, line: 5, r: 8 })
      put(this.W / 2, FOOT - 23, 330, 4, 'rgba(255,255,255,0.25)', { r: 2 })
      const s = this.sp(this.W / 2 + WIDE, FOOT + 206, pl)
      label(ctx, '★', s.x, s.y, 34, { angle: a, fill: C.yellow })
      if (on) for (const k of [0, 1, 2]) {
        const rings = me.at.flatMap((p, v) => (p === k ? [v] : [])).reverse()
        rings.forEach((v, i) => {
          const up = me.pick === k && i === rings.length - 1, f = me.fly?.v === v && i === rings.length - 1 ? me.fly : null, u = f ? (this.time - f.t) / 0.32 : 1
          let x = this.W / 2 + (k - 1) * WIDE, y = up ? FOOT + 226 + Math.sin(this.time * 5) * 3 : FOOT + i * HIGH, sq = 0
          // Over in an arc from where it hung, down the post, and a small squash when it lands.
          if (u < 0.55) { const q = u / 0.55; x += (f.from - f.to) * WIDE * (1 - q); y = FOOT + 226 + Math.sin(q * Math.PI) * 18 }
          else if (u < 1) y += (FOOT + 226 - y) * (1 - ((u - 0.55) / 0.45) ** 2)
          else if (f && u < 2) sq = Math.sin((u - 1) * 9) * Math.exp(-(u - 1) * 5) * 0.16
          if (this.time - me.no < 0.4 && !up) x += Math.sin(this.time * 60) * 2
          const wide = (46 + v * 21) * (1 + sq), tall = (HIGH - 4) * (1 - sq)
          put(x, y, wide, tall, PAINT[v], { stroke: C.ink, line: 4.5, r: 15 })
          put(x, y + 7, wide - 22, 5, 'rgba(255,255,255,0.55)', { r: 3 })
          put(x, y - 9, wide - 18, 5, 'rgba(36,33,59,0.18)', { r: 3 })
        })
      }
      const t = this.sp(this.W / 2, 28, pl), n = this.sp(this.W / 2, 372, pl)
      label(ctx, `Tower ${me.k + 1} of ${TOWERS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
      if (this.time - me.no < 1) label(ctx, 'Too big to go there', n.x, n.y, 20, { angle: a, fill: C.yellow })
    }
  }
}

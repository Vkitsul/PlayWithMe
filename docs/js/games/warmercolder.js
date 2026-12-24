// Warmer Colder: a treasure is hidden somewhere in your half, in the same spot for both. Tap to dig: each hole
// glows red when you are close and blue when you are far, and says whether you are warmer or colder than your last
// try. Dig within reach of it to find it. First to find three wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const GOAL = 3, REACH = 26, WAIT = 0.35

export const hide = (random = Math.random) => ({ x: 50 + random() * 280, y: 70 + random() * 290 })
/** The colour of a hole `d` away from the treasure: red when near, blue when far. */
export function glow(d) {
  const f = Math.max(0, Math.min(1, d / 260))
  return `rgb(${Math.round(240 - 180 * f)},${Math.round(80 + 40 * f)},${Math.round(60 + 190 * f)})`
}

export class WarmerColder extends Scene {
  get hint() { return 'Tap to dig · red is close, blue is far · warmer or colder tells you if you got closer · first to three' }

  build() {
    this.score = [0, 0]
    this.hideNew()
  }

  hideNew() {
    this.spot = hide()
    this.p = PLAYERS.map(() => ({ holes: [], last: -9, at: { x: this.W / 2 + 34, y: 100 } }))
    this.found = false
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.found || this.time - me.last < WAIT) return
    const l = this.lp(x, y, pl)
    if (l.y < 45) return
    const d = Math.hypot(l.x - this.spot.x, l.y - this.spot.y), prev = me.holes.at(-1)
    me.holes.push({ ...l, d })
    me.last = this.time
    // Sand flies out of the hole; the hotter it is, the harder the ground shakes.
    const s = this.sp(l.x, l.y, pl)
    this.confetti(s.x, s.y, ['#F3C27C', '#E0A45A', '#FFE0A8'], 14)
    buzz(Math.round(Math.max(4, 40 - d * 0.2)))
    if (d < 80 && d > REACH) this.puff(s.x, s.y, glow(d), 12, 6)
    if (d <= REACH) {
      this.score[pl]++
      this.found = true
      sfx('cheer')
      buzz(20)
      this.pop('Treasure!', { players: PLAYERS, size: 30, color: PLAYER_COLOR[pl], hold: 0.6 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
      return this.after(1.6, () => this.hideNew())
    }
    sfx('thud')
    if (prev) this.pop(d < prev.d ? 'Warmer' : 'Colder', { players: [pl], size: 24, color: d < prev.d ? '#FF9F7A' : '#8FB8E0', hold: 0.1 })
  }

  /** The diggers run to where they dig. */
  tick(dt) {
    for (const me of this.p) {
      const last = me.holes.at(-1)
      if (!last) continue
      const k = Math.min(1, dt * 9)
      me.at.x += (Math.min(last.x + 34, this.W - 22) - me.at.x) * k
      me.at.y += (last.y + 6 - me.at.y) * k
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], last = me.holes.at(-1)
      me.holes.forEach((h, n) => this.facing(ctx, h.x, h.y, pl, () => {
        // The newest hole opens under the spade; its glow beats like a heart, faster the nearer it is.
        if (h === last) { const open = Math.min(1, (this.time - me.last) / 0.18), beat = Math.sin(this.time * (4 + 14 * Math.max(0, 1 - h.d / 200))) * 4; disc(ctx, 0, 0, 25 + beat, glow(h.d).replace('rgb', 'rgba').replace(')', ',0.35)'), 0, false); ctx.scale(open, open) }
        else ctx.globalAlpha = n < me.holes.length - 6 ? 0.45 : 0.85
        // A hole with the sand thrown up behind it; its ring says how warm it is.
        for (const [x, y, r] of [[-15, -8, 8], [0, -15, 10], [15, -8, 8]]) disc(ctx, x, y, r, '#F3C27C', 2.5, false)
        disc(ctx, 0, 0, 16, glow(h.d), 3, false)
        ctx.beginPath()
        ctx.ellipse(0, 1, 10, 9, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#5C341C'
        ctx.fill()
      }))
      // The digger stands by the newest hole.
      const dug = this.time - me.last
      this.facing(ctx, me.at.x, me.at.y, pl, () => {
        runner(ctx, 0, 0, 15, PLAYER_COLOR[pl], { stride: (me.at.x + me.at.y) * 0.12, mood: !last ? 'happy' : last.d < 70 ? 'wow' : last.d > 190 ? 'sad' : 'happy' })
        ctx.translate(-17, 2)
        ctx.rotate(-0.5 - Math.max(0, 1 - dug / WAIT) * 1.1)
        seg(ctx, 0, -16, 0, 10, C.ink, 7)
        seg(ctx, 0, -16, 0, 10, '#C98A4B', 3.5)
        box(ctx, -7, 8, 14, 15, '#C7D0DA', { stroke: C.ink, line: 2.5, r: 5 })
      })
      if (this.found) this.facing(ctx, this.spot.x, this.spot.y, pl, () => {
        // The chest pops up out of the sand.
        const up = Math.min(1, dug > 9 ? 1 : (this.time - Math.max(...this.p.map(q => q.last))) / 0.3)
        ctx.translate(0, -Math.sin(up * Math.PI) * 26)
        ctx.scale(0.4 + up * 0.6, 0.4 + up * 0.6)
        for (let k = 0; k < 8; k++) {
          const u = (k * Math.PI) / 4 + this.time
          seg(ctx, Math.cos(u) * 28, Math.sin(u) * 28, Math.cos(u) * 38, Math.sin(u) * 38, C.yellow, 4)
        }
        box(ctx, -22, -6, 44, 24, '#A8642F', { stroke: C.ink, line: 3.5, r: 5 })
        for (const x of [-12, -4, 5, 13]) disc(ctx, x, -8, 7, C.yellow, 2.5, false)
        box(ctx, -22, -28, 44, 13, '#C47A3B', { stroke: C.ink, line: 3.5, r: 6 })
        box(ctx, -5, 0, 10, 10, C.yellow, { stroke: C.ink, line: 2.5, r: 3 })
      })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Found ${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]} · ${me.holes.length} holes`, l.x, l.y, 15, { angle: this.angle(pl) })
    }
  }
}

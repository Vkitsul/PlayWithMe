// Echo Pads: the four pads light up in a tune; both play it back on their own pads. A slip costs a heart. Each round
// the tune grows by one note. Lose both hearts and you lose; if both run out together it is a draw.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const HEARTS = 2, START = 3, BEAT = 0.55
const COLORS = ['#E0364F', '#3FBF5A', '#3F7FE0', '#FFC93D']

export class EchoPads extends Scene {
  get hint() { return 'Watch the pads light up, then play the same tune on yours · a slip costs a heart · the tune grows each round' }

  build() {
    this.tune = Array.from({ length: START }, () => Math.floor(Math.random() * 4))
    this.p = PLAYERS.map(() => ({ hearts: HEARTS, k: 0, done: false, lit: null }))
    this.showing = null
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  pad(i) { return { x: this.W / 2 + (i % 2 ? 1 : -1) * 66, y: 150 + (i < 2 ? 70 : -70) } }

  play() {
    this.showing = this.time + 0.6
    for (const me of this.p) Object.assign(me, { k: 0, done: me.hearts <= 0 })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || me.done || this.showing !== null) return
    const i = [0, 1, 2, 3].find(i => Math.abs(l.x - this.pad(i).x) < 60 && Math.abs(l.y - this.pad(i).y) < 60)
    if (i === undefined) return
    me.lit = { i, at: this.time }
    if (i === this.tune[me.k]) {
      sfx(`note${i}`)
      if (++me.k >= this.tune.length) {
        me.done = true
        this.pop('Got it!', { players: [pl], size: 28, color: PLAYER_COLOR[pl], hold: 0.3 })
      }
    } else {
      me.hearts--
      me.done = true
      sfx('splat')
      buzz(30)
      this.pop(me.hearts ? 'Wrong pad! One heart left' : 'Out of hearts!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.5 })
    }
    if (this.p.every(m => m.done)) this.after(1, () => this.next())
  }

  next() {
    const [a, b] = this.p.map(m => m.hearts)
    if (a <= 0 || b <= 0) return this.finish(a <= 0 && b <= 0 ? null : a > 0 ? 0 : 1)
    this.tune.push(Math.floor(Math.random() * 4))
    this.play()
  }

  tick() {
    if (!this.begun) {
      this.begun = true
      this.play()
    }
    if (this.showing !== null && this.time > this.showing + this.tune.length * BEAT) this.showing = null
    else if (this.showing !== null) {
      const k = Math.floor((this.time - this.showing) / BEAT)
      if (k >= 0 && k !== this.note) {
        this.note = k
        sfx(`note${this.tune[k]}`)
        this.rang = { i: this.tune[k], at: this.time }
      }
    }
  }

  draw(ctx) {
    const k = this.showing === null ? -1 : (this.time - this.showing) / BEAT, show = k >= 0 && k % 1 < 0.7 ? this.tune[Math.floor(k)] : null
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      for (let i = 0; i < 4; i++) {
        const c = this.pad(i), p = this.sp(c.x, c.y, pl), on = show === i || (me.lit?.i === i && this.time - me.lit.at < 0.25)
        const hit = me.lit?.i === i && (this.rang?.i !== i || me.lit.at > this.rang.at) ? me.lit.at : this.rang?.i === i ? this.rang.at : -9, since = this.time - hit, down = on ? 7 : 0
        this.facing(ctx, c.x, c.y, pl, () => {
          // A rubber pad in its tray: it goes down, lights up, and sends out a ring.
          box(ctx, -58, -50, 116, 116, '#1D1A33', { stroke: C.ink, line: 4, r: 24 })
          if (on) for (const [w, o] of [[26, 0.18], [13, 0.3]]) { ctx.globalAlpha = o; box(ctx, -56 - w, -50 - w, 112 + w * 2, 112 + w * 2, COLORS[i], { r: 24 + w }); ctx.globalAlpha = 1 }
          box(ctx, -54, -54 + down, 108, 108, COLORS[i], { stroke: C.ink, line: 4, r: 22 })
          box(ctx, -54, -54 + down, 108, 108, on ? 'rgba(255,255,255,0.35)' : 'rgba(24,18,60,0.5)', { r: 22 })
          box(ctx, -42, -45 + down, 84, 9, `rgba(255,255,255,${on ? 0.7 : 0.18})`, { r: 4.5 })
          if (since < 0.5) { const u = since / 0.5; ctx.beginPath(); ctx.roundRect(-54 - u * 26, -47 - u * 26, 108 + u * 52, 108 + u * 52, 22 + u * 20); ctx.lineWidth = 7 * (1 - u) + 1; ctx.strokeStyle = COLORS[i]; ctx.globalAlpha = 1 - u; ctx.stroke(); ctx.globalAlpha = 1 }
          label(ctx, '♪', 0, 3 + down, 40 + (on ? 8 : 0), { alpha: on ? 1 : 0.35 })
        })
      }
      // The mascot in the middle bobs along with the tune.
      const m = this.sp(this.W / 2, 150, pl), beat = this.showing !== null && k >= 0 ? Math.abs(Math.sin(k * Math.PI)) * 5 : 0
      disc(ctx, m.x, m.y, 27, '#1D1A33', 4, false)
      blob(ctx, m.x, m.y + (pl ? beat : -beat), 18, PLAYER_COLOR[pl], { angle: a, mood: me.hearts < HEARTS && me.done ? 'sad' : this.showing !== null ? 'wow' : 'happy', look: show === null ? null : this.sp(this.pad(show).x, this.pad(show).y, pl) })
      const t = this.sp(this.W / 2, 310, pl)
      const text = this.showing !== null ? 'Watch…' : me.done ? 'Waiting…' : `Your turn · ${me.k} of ${this.tune.length}`
      label(ctx, `${text} · ${'♥'.repeat(Math.max(0, me.hearts))}`, t.x, t.y, 18, { angle: a })
    }
  }
}

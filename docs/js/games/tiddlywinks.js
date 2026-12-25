// Tiddlywinks: pull back on one of your winks and let go to make it hop. Land it in the pot in the middle to score
// and go again: a wink skips once more where it comes down, so a short one may still hop in. Land on top of another wink to "squop" it: a wink with another on top cannot be played. A hop off the
// table sends the wink home. First to pot all four.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, seg, shine } from '../draw.js'

const WINKS = 4, R = 13, HOP = 0.5, SKIP = 0.14, PULL = 3.1, MAX_PULL = 130, TURNS = 25

export class Tiddlywinks extends Scene {
  get countdown() { return false }
  get hint() { return 'Pull back on a wink and let go · pot them all · land on top to squop' }

  build() {
    this.pot = { x: this.w / 2, y: this.midY, r: Math.min(36, this.W * 0.09) }
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.turns = [0, 0]
    this.winks = PLAYERS.flatMap(pl => Array.from({ length: WINKS }, (_, k) => ({ pl, k, ...this.home(pl, k), potted: false, under: null })))
    this.aim = null
    this.hop = null
  }

  home(pl, k) { return this.sp(this.W / 2 + (k - (WINKS - 1) / 2) * 46, 70, pl) }

  get potted() { return PLAYERS.map(pl => this.winks.filter(w => w.pl === pl && w.potted).length) }

  /** A wink with another lying on it is squopped. */
  free(w) { return !w.potted && !this.winks.some(o => o.under === w) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const f = this.field
    ctx.fillStyle = '#3E8E5E'
    ctx.beginPath()
    ctx.roundRect(f.x + 4, f.y + 4, f.w - 8, f.h - 8, 26)
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const pl of PLAYERS) this.local(ctx, pl, () => seg(ctx, 20, 104, this.W - 20, 104, 'rgba(255,255,255,0.35)', 3))
  }

  touchDown(id, x, y) {
    // Turn by turn, so a wink that landed in the other half can still be reached.
    const pl = this.turn
    if (this.over || this.hop || this.aim) return
    let best = null
    for (const w of this.winks) {
      const d = Math.hypot(w.x - x, w.y - y)
      if (w.pl === pl && this.free(w) && d < R + 26 && (!best || d < best.d)) best = { w, d }
    }
    if (best) this.aim = { id, w: best.w, x, y, px: x, py: y }
  }

  touchMove(id, x, y) {
    if (this.aim?.id === id) Object.assign(this.aim, { x, y })
  }

  /** Where the aimed wink would land: opposite the pull, longer the further you pull. */
  target(a) {
    let dx = a.px - a.x, dy = a.py - a.y
    const len = Math.hypot(dx, dy), k = Math.min(len, MAX_PULL) / (len || 1)
    dx *= k
    dy *= k
    return { x: a.w.x + dx * PULL, y: a.w.y + dy * PULL, len: Math.min(len, MAX_PULL) }
  }

  touchUp(id) {
    const a = this.aim
    if (a?.id !== id) return
    this.aim = null
    const t = this.target(a)
    if (t.len < 14) return
    // A real flick is never perfect.
    const wob = 1 + (Math.random() - 0.5) * 0.3, ang = (Math.random() - 0.5) * 0.14
    const dx = (t.x - a.w.x) * wob, dy = (t.y - a.w.y) * wob
    const to = { x: a.w.x + dx * Math.cos(ang) - dy * Math.sin(ang), y: a.w.y + dx * Math.sin(ang) + dy * Math.cos(ang) }
    a.w.under = null
    const down = { x: a.w.x + (to.x - a.w.x) * (1 - SKIP), y: a.w.y + (to.y - a.w.y) * (1 - SKIP) }
    this.hop = { w: a.w, from: { x: a.w.x, y: a.w.y }, to: down, then: to, t0: this.time, time: HOP, high: 60 }
    this.turns[this.turn]++
    sfx('tap')
    buzz(10)
  }

  tick() {
    const h = this.hop
    if (!h) return
    const k = Math.min(1, (this.time - h.t0) / h.time)
    h.w.x = h.from.x + (h.to.x - h.from.x) * k
    h.w.y = h.from.y + (h.to.y - h.from.y) * k
    if (k < 1) return
    // Down on bare felt it skips once more, low and short; in the pot or on another wink it stays.
    const clear = Math.hypot(h.w.x - this.pot.x, h.w.y - this.pot.y) > this.pot.r + R && !this.winks.some(o => o !== h.w && !o.potted && Math.hypot(o.x - h.w.x, o.y - h.w.y) < R * 1.6)
    if (h.then && clear) {
      sfx('tick')
      this.hop = { w: h.w, from: { ...h.to }, to: h.then, t0: this.time, time: 0.2, high: 13 }
      return
    }
    this.hop = null
    this.land(h.w)
  }

  land(w) {
    const f = this.field, pl = w.pl
    let again = false
    if (Math.hypot(w.x - this.pot.x, w.y - this.pot.y) < this.pot.r - R * 0.4) {
      w.potted = true
      again = true
      this.confetti(this.pot.x, this.pot.y, [PLAYER_COLOR[pl], C.yellow, C.white], 18)
      this.pop('Potted!', { players: [pl], size: 34, color: C.yellow, at: { x: this.W / 2, y: this.H * 0.6 }, hold: 0.3 })
      sfx('pop')
    } else if (w.x < f.x + R || w.x > f.x + f.w - R || w.y < f.y + R || w.y > f.y + f.h - R) {
      Object.assign(w, this.home(pl, w.k))
      this.pop('Off the table!', { players: [pl], size: 30, color: '#FF7A85', at: { x: this.W / 2, y: this.H * 0.6 }, hold: 0.3 })
      sfx('splat')
    } else {
      // Landing on another wink squops it; the pot rim bounces you off.
      const below = this.winks.find(o => o !== w && !o.potted && Math.hypot(o.x - w.x, o.y - w.y) < R * 1.6)
      if (below) {
        w.under = below
        w.x = below.x + (w.x - below.x) * 0.5
        w.y = below.y + (w.y - below.y) * 0.5
        if (below.pl !== pl) this.pop('Squop!', { players: [pl], size: 32, color: C.yellow, at: { x: this.W / 2, y: this.H * 0.6 }, hold: 0.3 })
        sfx('hit')
      } else sfx('tick')
      const d = Math.hypot(w.x - this.pot.x, w.y - this.pot.y)
      if (!below && d < this.pot.r + R) {
        // Clipped the rim: it glances off.
        const k = (this.pot.r + R + 12) / (d || 1), p = this.pot
        this.tween(w, 'x', p.x + (w.x - p.x) * k, 0.16)
        this.tween(w, 'y', p.y + (w.y - p.y) * k, 0.16)
        this.puff(w.x, w.y, C.white, 8, 4)
        sfx('hit')
      }
    }
    const score = this.potted
    if (score[pl] >= WINKS) return this.finish(pl)
    if (this.turns.every(n => n >= TURNS)) return this.finish(score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1)
    // A player with every wink squopped cannot go: the turn passes back.
    const next = again ? pl : other(pl)
    this.turn = this.winks.some(o => o.pl === next && this.free(o)) ? next : other(next)
  }

  draw(ctx) {
    const t = this.time, p = this.pot
    // The pot: a turned wooden cup, its rim catching the light and its wall falling away inside.
    disc(ctx, p.x + 3, p.y + 9, p.r + 11, 'rgba(20,20,50,0.3)', 0, false)
    disc(ctx, p.x, p.y, p.r + 10, '#C98B4F', 4, false)
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r + 5, Math.PI * 1.05, Math.PI * 1.75)
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(255,240,210,0.8)'
    ctx.stroke()
    disc(ctx, p.x, p.y, p.r, '#6B4226', 3, false)
    disc(ctx, p.x, p.y + 4, p.r * 0.78, '#3A2433', 0, false)
    for (const w of this.winks) {
      if (w.potted) continue
      if (this.winks.some(o => o.under === w)) this.wink(ctx, w, 0)
    }
    for (const w of this.winks) {
      if (w.potted || this.winks.some(o => o.under === w)) continue
      const h = this.hop?.w === w ? Math.sin(Math.min(1, (t - this.hop.t0) / this.hop.time) * Math.PI) * this.hop.high : 0
      this.wink(ctx, w, h)
    }
    // Potted winks peek over the rim.
    this.winks.filter(w => w.potted).forEach((w, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.3
      disc(ctx, p.x + Math.cos(a) * p.r * 0.5, p.y + Math.sin(a) * p.r * 0.5, R * 0.8, PLAYER_COLOR[w.pl], 2, false)
    })
    const a = this.aim
    if (a) {
      const tg = this.target(a)
      seg(ctx, a.w.x, a.w.y, a.x, a.y, 'rgba(255,255,255,0.5)', 4)
      ctx.setLineDash([6, 8])
      seg(ctx, a.w.x, a.w.y, tg.x, tg.y, C.yellow, 3)
      ctx.setLineDash([])
      circle(ctx, tg.x, tg.y, R + 6)
      ctx.lineWidth = 3
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    } else if (!this.over && !this.hop) for (const w of this.winks) if (w.pl === this.turn && this.free(w)) {
      circle(ctx, w.x, w.y, R + 5 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.stroke()
    }
    this.drawTurnBar(ctx, this.turn)
    this.drawTurnText(ctx, this.over ? -1 : this.turn, 130, 'Pull back and let go')
    this.drawScore(ctx, this.potted, 24, 20, this.W * 0.7)
  }

  wink(ctx, w, lift) {
    disc(ctx, w.x + lift * 0.1, w.y + 4 + lift * 0.1, R, 'rgba(20,20,50,0.28)', 0, false)
    ctx.save()
    ctx.translate(w.x, w.y - lift)
    const s = 1 + lift / 200
    // A counter turning head over heels while it is up.
    ctx.scale(s, s * (lift ? 0.35 + 0.65 * Math.abs(Math.cos((this.time - this.hop.t0) * 13)) : 1))
    disc(ctx, 0, 0, R, PLAYER_COLOR[w.pl], 3)
    circle(ctx, 0, 0, R * 0.55)
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.stroke()
    shine(ctx, 0, 0, R)
    ctx.restore()
  }
}

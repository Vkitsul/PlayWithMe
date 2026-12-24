// Hand Slap: the old playground game. Both keep a finger down on their side. The slapper drags forward to swing
// their hand at the other's; the dodger lifts their finger to pull away. A slap that lands scores, a dodge swaps the
// roles, and pulling away from a feint (a swing that is not yet halfway) is a flinch: a point for the slapper.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, hand, label, seg } from '../draw.js'

const GOAL = 5, SWIPE = 120, FWD = 2.2, BACK = 4, DODGE = 0.5, WAIT = 6, R = 34

export class HandSlap extends Scene {
  get hint() { return 'Keep a finger down · drag forward to slap · lift to dodge' }

  build() {
    this.score = [0, 0]
    this.slapper = Math.random() < 0.5 ? 0 : 1
    /** Per player: the finger holding the hand down, where it landed (local y), and how far the hand has swung. */
    this.hands = PLAYERS.map(() => ({ id: false, y0: 0, ly: 0, p: 0, away: 0 }))
    this.reset()
  }

  reset() {
    for (const h of this.hands) h.p = 0
    /** 'set' (waiting for both hands down), 'play', 'done' (showing the result). */
    this.phase = 'set'
    this.since = this.time
  }

  get dodger() { return other(this.slapper) }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const h = this.hands[pl]
    if (h.id !== false) return
    const l = this.lp(x, y, pl)
    Object.assign(h, { id, y0: l.y, ly: l.y })
    // Re-anchor mid-swing so a new finger does not jump the hand.
    if (pl === this.slapper) h.y0 = l.y - h.p * SWIPE
  }

  touchMove(id, x, y, pl) {
    const h = this.hands[pl]
    if (h.id === id) h.ly = this.lp(x, y, pl).y
  }

  touchUp(id, x, y, pl) {
    const h = this.hands[pl]
    if (h.id !== id) return
    h.id = false
    if (this.phase !== 'play' || pl !== this.dodger) return
    // The dodger pulled away: in time if the swing was well on its way, a flinch if it was only a feint.
    const p = this.hands[this.slapper].p
    if (p >= DODGE) this.result(this.dodger, 'Dodged!', 'Missed!', true)
    else this.result(this.slapper, 'Flinch!', 'Gotcha!', false)
  }

  tick(dt) {
    const t = this.time, s = this.hands[this.slapper], d = this.hands[this.dodger]
    for (const h of this.hands) h.away += ((h.id === false ? 1 : 0) - h.away) * Math.min(1, dt * 14)
    if (this.phase === 'set') {
      if (s.id !== false && d.id !== false && t - this.since > 0.7) {
        this.phase = 'play'
        this.since = t
        s.y0 = s.ly
        sfx('tick')
      }
      return
    }
    if (this.phase !== 'play') return
    // The slapping hand chases the finger, but no faster than a dodger can see coming.
    const want = s.id === false ? 0 : Math.max(0, Math.min(1, (s.ly - s.y0) / SWIPE))
    s.p = want > s.p ? Math.min(want, s.p + FWD * dt) : Math.max(want, s.p - BACK * dt)
    if (s.p >= 1) return this.result(this.slapper, 'Slap!', 'Ouch!', false)
    if (t - this.since > WAIT) {
      this.pop('Too slow!', { players: [this.slapper], size: 34, color: '#FF7A85', at: { x: this.W / 2, y: this.H * 0.45 } })
      this.swap()
    }
  }

  /** Point (or a role swap) for `pl`. */
  result(pl, mine, theirs, swap) {
    this.phase = 'done'
    const at = { x: this.W / 2, y: this.H * 0.45 }
    this.pop(mine, { players: [pl], size: 36, color: C.yellow, at, hold: 0.5 })
    this.pop(theirs, { players: [other(pl)], size: 36, color: '#FF7A85', at, hold: 0.5 })
    if (swap) {
      sfx('tap')
      return this.after(0.9, () => this.swap())
    }
    this.score[pl]++
    this.slapAt = this.time
    const p = this.handAt(this.dodger)
    this.spark(p.x, p.y, 1, C.yellow)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 18)
    this.shake(6)
    sfx('splat')
    buzz(35)
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1, () => this.reset())
  }

  swap() {
    this.slapper = this.dodger
    this.reset()
  }

  /** Where a player's hand is drawn: the dodger's rests near the middle, the slapper's swings across to it. */
  handAt(pl) {
    const h = this.hands[pl], rest = this.H - 70
    const ly = pl === this.slapper ? rest - 90 + h.p * (2 * this.H - rest - (rest - 90)) : rest - h.away * 90
    return this.sp(this.W / 2, ly, pl)
  }

  drawHand(ctx, pl, palmUp) {
    // Both hands reach toward the middle on their sleeves; the palm shows on the dodger's.
    const p = this.handAt(pl), h = this.hands[pl], col = PLAYER_COLOR[pl], own = this.sp(this.W / 2, -40, pl), up = palmUp ? 0 : 1 - h.p, hurt = this.phase === 'done' && palmUp && this.slapAt ? Math.sin((this.time - this.slapAt) * 50) * 5 * Math.max(0, 1 - (this.time - this.slapAt) / 0.5) : 0
    for (const [w, c] of [[60, C.ink], [51, C.white], [51, `${col}55`]]) seg(ctx, own.x, own.y, p.x, p.y + (pl ? -66 : 66), c, w)
    ctx.save()
    ctx.translate(p.x + hurt, p.y)
    ctx.rotate(this.angle(pl))
    if (up) { ctx.save(); ctx.globalAlpha = 0.22; ctx.translate(10, 16 + up * 14); hand(ctx, C.ink, palmUp ? -1 : 1); ctx.restore() }
    // The slapping hand is held up high until it comes down.
    if (!palmUp) ctx.scale(1.2 - 0.2 * this.hands[pl].p, 1.2 - 0.2 * this.hands[pl].p)
    hand(ctx, col, palmUp ? -1 : 1)
    if (palmUp) {
      circle(ctx, 0, 12, R * 0.55)
      ctx.fillStyle = 'rgba(255,255,255,0.28)'
      ctx.fill()
      for (const [x, y, q, r, t, u] of [[-17, 4, 0, -6, 18, 2], [-16, 16, 2, 6, 14, 22]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(q, r, t, u); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(36,33,59,0.35)'; ctx.stroke() }
    } else for (const x of [-20, -7, 7, 20]) {
      ctx.beginPath()
      ctx.arc(x, -9, 5, Math.PI + 0.4, -0.4)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(36,33,59,0.35)'
      ctx.stroke()
    }
    ctx.restore()
  }

  draw(ctx) {
    const t = this.time
    // Dodger first, so the slapping hand comes down on top.
    this.drawHand(ctx, this.dodger, true)
    this.drawHand(ctx, this.slapper, false)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), h = this.hands[pl], role = pl === this.slapper
      const top = this.sp(this.W / 2, 70, pl)
      label(ctx, role ? 'You slap' : 'You dodge', top.x, top.y, 26, { angle: a, fill: role ? C.yellow : C.white })
      const sub = this.sp(this.W / 2, 104, pl)
      const tip = this.over ? '' : h.id === false ? 'Put a finger down' : role ? 'Drag forward to slap' : 'Lift to pull away'
      label(ctx, tip, sub.x, sub.y, 17, { angle: a, alpha: h.id === false ? 0.6 + 0.4 * Math.sin(t * 6) : 0.85 })
    }
    if (this.phase === 'play' && this.live) this.drawClock(ctx, Math.max(0, WAIT - (t - this.since)), WAIT, 36, 70)
    this.drawScore(ctx, this.score, this.H - 40, 22, this.W - 44)
  }
}

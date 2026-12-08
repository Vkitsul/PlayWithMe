// Mū tōrere (rules in rules/mutorere.js): four pieces each on an eight-pointed star. Move into the one empty spot;
// a piece may only jump to the center when it stands next to an enemy. Leave the other player stuck to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, label } from '../draw.js'
import * as rules from '../rules/mutorere.js'

const { POINTS, CENTER, QUIET } = rules, STEP = 0.3

export class MuTorere extends Scene {
  get countdown() { return false }
  get hint() { return 'Move into the empty spot · the center only next to an enemy' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.ring = Math.min(this.W * 0.38, this.H * 0.62)
    this.r = Math.min(30, this.ring * 0.26)
    this.pick = null
    this.walk = null
  }

  /** Point k sits on the star; Blue's four start nearest Blue. */
  at(i) {
    if (i === CENTER) return { x: this.w / 2, y: this.midY }
    const a = Math.PI / 2 + ((i - 1.5) * Math.PI * 2) / POINTS
    return { x: this.w / 2 + Math.cos(a) * this.ring, y: this.midY + Math.sin(a) * this.ring }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    const o = this.at(CENTER)
    circle(ctx, o.x, o.y + 8, this.ring + this.r + 18)
    ctx.fillStyle = 'rgba(20,20,50,0.3)'
    ctx.fill()
    circle(ctx, o.x, o.y, this.ring + this.r + 18)
    ctx.fillStyle = '#D8B07A'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    // The star: spokes to the center and the rim from point to point.
    ctx.lineWidth = 9
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#7A4A26'
    ctx.beginPath()
    for (let k = 0; k < POINTS; k++) {
      const p = this.at(k), q = this.at((k + 1) % POINTS)
      ctx.moveTo(o.x, o.y)
      ctx.lineTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
    }
    ctx.stroke()
    for (let k = 0; k <= CENTER; k++) {
      const p = this.at(k)
      circle(ctx, p.x, p.y, this.r * 0.55)
      ctx.fillStyle = '#F2DEB8'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  draw(ctx) {
    const t = this.time, s = this.s, busy = this.walk || this.over
    if (!busy && this.pick !== null) for (const i of rules.moves(s, this.pick)) {
      const q = this.at(i)
      circle(ctx, q.x, q.y, this.r * 0.35 + Math.sin(t * 6) * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.fill()
    }
    s.board.forEach((pl, i) => {
      if (pl < 0 || this.walk?.from === i) return
      const p = this.at(i), up = this.pick === i ? 8 + Math.sin(t * 8) * 4 : this.over && this.won === pl ? Math.abs(Math.sin(t * 7 + i)) * 10 : 0
      blob(ctx, p.x, p.y - up, this.r, PLAYER_COLOR[pl], { angle: this.angle(pl), look: this.at(CENTER), mood: this.over && this.won !== pl ? 'sad' : 'happy' })
    })
    const w = this.walk
    if (w) {
      const f = Math.min(1, (t - w.t0) / STEP), a = this.at(w.from), b = this.at(w.to)
      blob(ctx, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * 24, this.r, PLAYER_COLOR[w.pl], { angle: this.angle(w.pl) })
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.pick === null ? 'Pick a piece' : 'Move it')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 82, pl)
      label(ctx, `${Math.max(0, QUIET - s.plies)} moves to a draw`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.75 })
    }
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const s = this.s, near = ok => {
      let best = null
      for (let i = 0; i <= CENTER; i++) {
        const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
        if (d < this.r * 1.9 && ok(i) && (!best || d < best.d)) best = { i, d }
      }
      return best?.i ?? null
    }
    if (this.pick !== null) {
      const to = near(j => rules.moves(s, this.pick).includes(j))
      if (to !== null) return this.move(this.pick, to)
    }
    const mine = near(j => s.board[j] === s.turn && rules.moves(s, j).length > 0)
    // Only one spot is ever empty, so a piece with a move goes straight there.
    if (mine !== null && rules.moves(s, mine).length === 1) return this.move(mine, rules.moves(s, mine)[0])
    this.pick = mine === this.pick ? null : mine
    if (mine === null) {
      if (near(j => s.board[j] === s.turn) !== null) {
        buzz(20)
        this.pop('That one is stuck', { players: [s.turn], size: 26, color: '#FFB3BB', hold: 0.2 })
      }
      return
    }
    sfx('tick')
    buzz(6)
  }

  move(from, to) {
    const pl = this.s.turn
    this.pick = null
    this.walk = { pl, from, to, t0: this.time }
    sfx('tap')
    buzz(8)
    this.after(STEP, () => {
      this.walk = null
      this.s = rules.play(this.s, from, to)
      const won = rules.winner(this.s)
      if (won === null) return
      if (won < 0) {
        this.pop('Draw', { players: PLAYERS, size: 40, color: C.white, hold: 1 })
        return this.finish(null)
      }
      const p = this.at(CENTER)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 30)
      this.pop('Stuck!', { players: [1 - won], size: 40, color: '#FF7A85', hold: 1 })
      this.finish(won)
    })
  }
}

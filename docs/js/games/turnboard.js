// Shared base for small turn-based board games. The rules module gives initial(turn), moves(s) as a list of
// { from?, to } (no `from` means placing on `to`), play(s, move) and winner(s): 0, 1, -1 for a draw, or null.
// A game says where its spots are (spot(i)), how many there are (count), and draws its own board.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, hat, label } from '../draw.js'

const STEP = 0.24

export class TurnBoard extends Scene {
  get countdown() { return false }
  /** Seconds a piece takes to walk. */
  get step() { return STEP }
  /** False for games where a move does not carry a piece across (knocking pins over). */
  get slides() { return true }
  /** True: a piece with one move goes there at the first tap. */
  get oneTap() { return false }
  /** Touch radius around a spot. */
  get reach() { return this.r * 1.5 }

  build() {
    this.s = this.rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.pick = null
    this.walk = null
    this.last = null
    this.landed = {}
    this.flown = []
    this.setup()
  }

  /** Sizes and positions; sets this.r, the piece radius. */
  setup() {}

  legal() { return !this.live || this.over || this.walk ? [] : this.rules.moves(this.s) }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < this.count; i++) {
      const p = this.spot(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.reach && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    const ms = this.legal()
    if (!ms.length) return
    if (this.pick !== null) {
      const to = this.near(x, y, j => ms.some(m => m.from === this.pick && m.to === j))
      if (to !== null) return this.go(ms.find(m => m.from === this.pick && m.to === to))
    }
    const put = this.near(x, y, j => ms.some(m => m.from === undefined && m.to === j))
    if (put !== null) return this.go(ms.find(m => m.from === undefined && m.to === put))
    const from = this.near(x, y, j => ms.some(m => m.from === j))
    // A piece with a single move goes straight there.
    const only = ms.filter(m => m.from === from)
    if (from !== null && only.length === 1 && this.oneTap) return this.go(only[0])
    this.pick = from === this.pick ? null : from
    if (from !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  go(m) {
    const pl = this.s.turn
    this.pick = null
    this.walk = { ...m, pl, t0: this.time }
    sfx('tap')
    buzz(8)
    this.after(m.from === undefined || !this.slides ? 0.08 : this.step, () => {
      this.walk = null
      this.last = [m.from, m.to].filter(i => i !== undefined && i !== null)
      const before = this.s
      this.s = this.rules.play(this.s, m)
      this.settle(m, pl, before.board, this.s.board)
      this.played?.(m, pl, before)
      const won = this.rules.winner(this.s)
      if (won === null) return
      if (won < 0) {
        this.pop('Draw', { players: PLAYERS, size: 40, color: C.white, hold: 1 })
        return this.finish(null)
      }
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[won], C.white, C.yellow], 34)
      this.finish(won)
    })
  }

  /** What the move did to the pieces: `landed` holds those that came or changed, `flown` those that were taken. */
  settle(m, pl, was, now) {
    const none = v => v === undefined || v === null || v < 0, same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)
    if (!was || !now) return
    for (let i = 0; i < this.count; i++) {
      const a = was[i], b = now[i], slid = i === m.to && m.from !== undefined && this.slides
      if (!none(a) && i !== m.from && (none(b) || (slid && !same(a, b)))) this.flown.push({ i, v: a, pl, t: this.time, dx: Math.random() * 120 - 60 })
      if (none(b)) delete this.landed[i]
      else if (slid || none(a)) this.landed[i] = { t: this.time, slid }
      else if (!same(a, b)) this.landed[i] = { t: this.time, from: a }
    }
  }

  /** Draws the piece on spot i, with the drop, the squash or the turn that brought it there. */
  resting(ctx, x, y, v, i) {
    const l = this.landed[i], u = l ? (this.time - l.t) / 0.38 : 1
    if (u >= 1) return this.piece(ctx, x, y, v, i)
    let sx = 1, sy = 1, high = 0
    if (l.from !== undefined) {
      sx = Math.max(0.05, Math.abs(Math.cos(u * Math.PI)))
      if (u < 0.5) v = l.from
    } else {
      const f = l.slid ? 0.4 + u * 0.6 : u
      high = Math.max(0, 1 - (f / 0.4) ** 2) * this.r * 2.2
      if (f > 0.4) sy = 1 - Math.sin(((f - 0.4) / 0.6) * Math.PI * 2) * (1 - f) * 0.45
      sx = 2 - sy
    }
    ctx.save()
    ctx.translate(x, y + this.r - high)
    ctx.scale(sx, sy)
    this.piece(ctx, 0, -this.r, v, i)
    ctx.restore()
  }

  /** A player's piece; games with other pieces override it. `v` is the board value. */
  piece(ctx, x, y, v, i) {
    blob(ctx, x, y, this.r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
    if (!this.wears) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    hat(ctx, this.wears, this.r)
    ctx.restore()
  }

  /** The costume of the pieces, one of the kinds `hat` draws. */
  get wears() { return null }

  /** Text under each player's turn line. */
  status() { return null }

  turnText() { return this.pick === null ? (this.rules.moves(this.s).some(m => m.from !== undefined) ? 'Pick a piece' : 'Your move') : 'Move it' }

  draw(ctx) {
    const t = this.time, s = this.s, ms = this.legal()
    // Where the last move went, so that nobody has to ask.
    for (const i of this.last ?? []) {
      const q = this.spot(i)
      if (!q) continue
      circle(ctx, q.x, q.y, this.r * 1.22)
      ctx.lineWidth = 3.5
      ctx.strokeStyle = 'rgba(255,201,61,0.85)'
      ctx.stroke()
    }
    // Dots on every spot the picked piece can reach, or faint ones where a piece can be placed.
    for (const m of ms) {
      if (m.from !== undefined ? m.from !== this.pick : this.pick !== null) continue
      const q = this.spot(m.to)
      circle(ctx, q.x, q.y, this.r * (m.from !== undefined ? 0.35 : 0.22) + Math.sin(t * 6 + m.to) * 1.2)
      ctx.fillStyle = m.from !== undefined ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)'
      ctx.fill()
    }
    const w = this.walk
    for (let i = 0; i < this.count; i++) {
      const v = s.board[i]
      if (v === undefined || v === null || v < 0 || (w && w.from === i && this.slides)) continue
      const p = this.spot(i), up = this.pick === i ? 7 + Math.sin(t * 8) * 3 : this.over && this.won === (v.pl ?? v) ? Math.abs(Math.sin(t * 7 + i)) * 8 : 0
      this.resting(ctx, p.x, p.y - up, v, i)
    }
    if (w && w.from !== undefined && this.slides) {
      const f = Math.min(1, (t - w.t0) / this.step), a = this.spot(w.from), b = this.spot(w.to)
      const arc = Math.sin(f * Math.PI), big = 1 + arc * 0.14
      ctx.save()
      ctx.translate(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - arc * Math.max(14, Math.hypot(b.x - a.x, b.y - a.y) * 0.2))
      ctx.scale(big, big)
      this.piece(ctx, 0, 0, s.board[w.from], w.from)
      ctx.restore()
    }
    // Taken pieces are knocked up and tumble over to whoever took them.
    this.flown = this.flown.filter(g => t - g.t < 0.6)
    for (const g of this.flown) {
      const u = (t - g.t) / 0.6, p = this.spot(g.i), q = this.sp(this.W / 2 + g.dx, 30, g.pl), big = 1 + Math.sin(u * Math.PI) * 0.35 - u * 0.35
      if (!p) continue
      ctx.save()
      ctx.translate(p.x + (q.x - p.x) * u * u, p.y + (q.y - p.y) * u * u - Math.sin(u * Math.PI) * 34)
      ctx.rotate(u * (g.dx < 0 ? -7 : 7))
      ctx.scale(big, big)
      ctx.globalAlpha = Math.min(1, (1 - u) * 4)
      this.piece(ctx, 0, 0, g.v, g.i)
      ctx.restore()
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.turnText())
    for (const pl of PLAYERS) {
      const text = this.status(pl)
      if (!text) continue
      const p = this.sp(this.W / 2, 82, pl)
      label(ctx, text, p.x, p.y, 15, { angle: this.angle(pl), plate: true })
    }
  }
}

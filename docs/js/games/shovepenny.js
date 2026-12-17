// Shove Penny: the old pub board game. Four beds run across the middle of the board. Flick your coins up in turn,
// three each a round; a coin resting wholly inside a bed (not touching a line) chalks a mark there. Fill every bed
// with two marks to win. After eight rounds the most marks wins.

import { Scene, PLAYERS, Flick, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'
import { speed } from '../physics.js'

export const BEDS = 4, MARKS = 2
const COINS = 3, ROUNDS = 8, R = 16, START_Y = 62, MAX = 980, DAMP = 1.5

/** The bed a coin at screen y lies wholly inside, or -1; beds are bh tall and centered on midY. */
export function bedOf(y, midY, bh, r = R) {
  const k = Math.floor((y - (midY - (BEDS / 2) * bh)) / bh)
  if (k < 0 || k >= BEDS) return -1
  const top = midY - (BEDS / 2) * bh + k * bh
  return y - r > top && y + r < top + bh ? k : -1
}

export class ShovePenny extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick a coin into a bed, clear of the lines · fill every bed twice' }

  build() {
    this.bh = Math.min(58, this.H * 0.16)
    this.marks = PLAYERS.map(() => Array(BEDS).fill(0))
    this.round = 0
    this.starter = Math.random() < 0.5 ? 0 : 1
    this.coins = PLAYERS.flatMap(pl => Array.from({ length: COINS }, () => Object.assign(this.world.body({ r: R, m: 1, e: 0.7, damping: DAMP, on: false }), { pl, played: false })))
    this.startRound()
  }

  get total() { return this.marks.map(m => m.reduce((a, b) => a + b, 0)) }

  startRound() {
    for (const c of this.coins) Object.assign(c, { on: false, played: false, vx: 0, vy: 0 })
    this.turn = (this.starter + this.round) % 2
    this.next()
  }

  next() {
    this.coin = this.coins.find(c => c.pl === this.turn && !c.played)
    Object.assign(this.coin, this.sp(this.W / 2, START_Y, this.turn), { on: true, vx: 0, vy: 0 })
    this.phase = 'aim'
    this.grab = null
  }

  bedTop(k) { return this.midY - (BEDS / 2) * this.bh + k * this.bh }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const f = this.field
    box(ctx, f.x + 6, f.y + 6, f.w - 12, f.h - 12, '#D9A66A', { stroke: C.ink, line: 5, r: 22 })
    for (let i = 0; i < 9; i++) seg(ctx, f.x + 20, f.y + 40 + i * (f.h / 9), f.x + f.w - 20, f.y + 30 + i * (f.h / 9), 'rgba(140,90,40,0.18)', 3)
    const x0 = f.x + 40, x1 = f.x + f.w - 40
    for (let k = 0; k <= BEDS; k++) seg(ctx, x0, this.bedTop(k), x1, this.bedTop(k), C.ink, 3)
    seg(ctx, x0, this.bedTop(0), x0, this.bedTop(BEDS), C.ink, 3)
    seg(ctx, x1, this.bedTop(0), x1, this.bedTop(BEDS), C.ink, 3)
    // Every other bed is a lighter wood, and brass screws hold the corners.
    for (let k = 0; k < BEDS; k += 2) box(ctx, x0 + 2, Math.min(this.bedTop(k), this.bedTop(k + 1)) + 2, x1 - x0 - 4, this.bh - 4, 'rgba(255,240,205,0.45)')
    for (const x of [f.x + 26, f.x + f.w - 26]) for (const y of [f.y + 26, f.y + f.h - 26]) disc(ctx, x, y, 6, '#F2C14E', 2.5, false), seg(ctx, x - 3, y - 3, x + 3, y + 3, C.ink, 2)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      seg(ctx, 10, START_Y + 38, this.W - 10, START_Y + 38, PLAYER_COLOR[pl], 4)
      circle(ctx, this.W / 2, START_Y, R + 8)
      ctx.fillStyle = 'rgba(36,33,59,0.12)'
      ctx.fill()
    })
  }

  touchDown(id, x, y, pl, t) {
    if (this.phase !== 'aim' || pl !== this.turn || this.grab) return
    if (Math.hypot(x - this.coin.x, y - this.coin.y) > 70) return
    this.grab = { id, flick: new Flick() }
    this.grab.flick.add({ x, y }, t)
  }

  touchMove(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const l = this.lp(x, y, pl)
    Object.assign(this.coin, this.sp(Math.max(R + 30, Math.min(this.W - R - 30, l.x)), Math.max(R, Math.min(START_Y + 20, l.y)), pl))
  }

  touchUp(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const v = this.grab.flick.velocity, fwd = pl === 0 ? -v.y : v.y
    this.grab = null
    if (fwd < 120) return
    const sp = Math.hypot(v.x, v.y), k = Math.min(MAX, sp * 0.3 + 60) / sp
    Object.assign(this.coin, { vx: v.x * k, vy: v.y * k, played: true })
    this.phase = 'slide'
    this.slideAt = this.time
    sfx('tap')
    buzz(12)
  }

  impact(x, y, sp) { if (sp > 60) sfx('tick') }

  tick() {
    if (this.phase !== 'slide') return
    const f = this.field
    let moving = false
    for (const c of this.coins) {
      if (!c.on || !c.played) continue
      if (c.x < f.x || c.x > f.x + f.w || c.y < f.y || c.y > f.y + f.h) {
        c.on = false
        this.puff(c.x, c.y, '#FFF6E4', 10, 5)
        continue
      }
      if (speed(c) < 10) c.vx = c.vy = 0
      else moving = true
    }
    if (moving && this.time - this.slideAt < 8) return
    for (const c of this.coins) c.vx = c.vy = 0
    this.phase = 'wait'
    this.turn = other(this.turn)
    if (this.coins.some(c => !c.played)) return this.after(0.3, () => this.next())
    this.after(0.6, () => this.score())
  }

  score() {
    for (const c of this.coins) {
      const k = c.on ? bedOf(c.y, this.midY, this.bh) : -1
      if (k < 0 || this.marks[c.pl][k] >= MARKS) continue
      this.marks[c.pl][k]++
      this.spark(c.x, c.y, 0.6, C.yellow)
      this.confetti(c.x, c.y, [PLAYER_COLOR[c.pl], C.white], 8)
    }
    sfx('hit')
    this.coin = null
    this.round++
    const full = PLAYERS.filter(pl => this.marks[pl].every(m => m >= MARKS))
    if (full.length || this.round >= ROUNDS) {
      const won = full.length === 1 ? full[0] : leader(this.total)
      if (won !== null) this.pop('Board full!', { players: [won], size: 38, color: C.yellow, hold: 1 })
      return this.after(0.6, () => this.finish(won))
    }
    this.after(1.2, () => this.startRound())
  }

  draw(ctx) {
    const t = this.time
    // Chalk marks: Blue's by the right end of each bed, Red's by the left.
    for (const pl of PLAYERS) for (let k = 0; k < BEDS; k++) for (let m = 0; m < MARKS; m++) {
      const x = pl === 0 ? this.field.x + this.field.w - 26 : this.field.x + 26, y = this.bedTop(k) + this.bh * (m ? 0.7 : 0.3)
      circle(ctx, x, y, 7)
      ctx.fillStyle = m < this.marks[pl][k] ? PLAYER_COLOR[pl] : 'rgba(36,33,59,0.18)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    const left = c => !c.played && c !== this.coin
    for (const c of this.coins) {
      if (left(c)) {
        const i = this.coins.filter(o => o.pl === c.pl && left(o)).indexOf(c), p = this.sp(26 + i * 26, 22, c.pl)
        this.coinAt(ctx, p.x, p.y, R * 0.6, c.pl, false)
      } else if (c.on) this.coinAt(ctx, c.x, c.y, R, c.pl, c === this.coin && this.phase === 'aim' && !this.grab ? Math.abs(Math.sin(t * 4)) * 4 : 0)
    }
    if (this.phase === 'aim' && !this.grab && !this.over) {
      const p = this.sp(this.W / 2, START_Y + 62 + Math.sin(t * 5) * 6, this.turn)
      label(ctx, '▲', p.x, p.y, 24, { angle: this.angle(this.turn), fill: PLAYER_COLOR[this.turn] })
    }
    this.drawTurnBar(ctx, this.turn)
    for (const pl of PLAYERS) {
      const p = this.sp(this.W * 0.42, 22, pl)
      label(ctx, `Round ${Math.min(this.round + 1, ROUNDS)} of ${ROUNDS}`, p.x, p.y, 14, { angle: this.angle(pl), alpha: 0.8 })
    }
    this.drawScore(ctx, this.total, 22, 20, this.W * 0.7)
  }

  coinAt(ctx, x, y, r, pl, lift) {
    disc(ctx, x, y - lift, r, '#F2C14E', 3)
    blob(ctx, x, y - lift, r * 0.66, PLAYER_COLOR[pl], { angle: this.angle(pl) })
  }
}

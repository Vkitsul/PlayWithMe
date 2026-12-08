// Treasure Dig: each player has the same patch of beach, turned to face them. Tap to dig; an empty hole shows how many
// steps away the nearest chest still is (diagonal steps count). Crabs pinch and hold you up. Dig up both chests first
// to win the round; first to 3 rounds.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

const COLS = 7, ROWS = 6, CHESTS = 2, CRABS = 3, WIN = 3, DIG = 0.32, PINCH = 1.6
const NUM = ['#FF5A3D', '#FF5A3D', '#FF9E2E', '#FFC93D', '#8FD86A', '#4FB4FF', '#7A8CFF']

/** A fresh beach: chest and crab squares, chests never side by side. */
export function bury(rand = Math.random) {
  for (;;) {
    const all = [...Array(COLS * ROWS).keys()].sort(() => rand() - 0.5)
    const chests = all.slice(0, CHESTS), crabs = all.slice(CHESTS, CHESTS + CRABS)
    if (steps(chests[0], chests[1]) > 2) return { chests, crabs }
  }
}

export const steps = (a, b) => Math.max(Math.abs((a % COLS) - (b % COLS)), Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)))

export class TreasureDig extends Scene {
  get hint() { return 'Tap to dig · the number says how close the nearest chest is · mind the crabs' }

  build() {
    this.cell = Math.min((this.W - 16) / COLS, (this.H - 76) / ROWS)
    this.gx = (this.W - COLS * this.cell) / 2
    this.gy = 66
    this.rounds = [0, 0]
    this.deal()
  }

  deal() {
    this.beach = bury()
    this.dug = PLAYERS.map(() => new Map())
    this.found = [0, 0]
    this.busy = [0, 0]
    this.pinched = [0, 0]
    this.resting = false
  }

  /** Local centre of square i: row 0 is nearest the player's edge. */
  spot(i) { return { x: this.gx + (i % COLS + 0.5) * this.cell, y: this.gy + (Math.floor(i / COLS) + 0.5) * this.cell } }

  near(pl, i) {
    const left = this.beach.chests.filter(c => !this.dug[pl].has(c))
    return left.length ? Math.min(...left.map(c => steps(c, i))) : 0
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.resting || this.time < this.busy[pl] || this.time < this.pinched[pl]) return
    const p = this.lp(x, y, pl), c = Math.floor((p.x - this.gx) / this.cell), r = Math.floor((p.y - this.gy) / this.cell)
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return
    const i = r * COLS + c
    if (this.dug[pl].has(i)) return buzz(4)
    this.busy[pl] = this.time + DIG
    this.dug[pl].set(i, this.time + DIG)
    const at = this.sp(this.spot(i).x, this.spot(i).y, pl)
    sfx('tap')
    buzz(8)
    this.after(DIG * 0.6, () => this.puff(at.x, at.y, '#E8C27A', 9, 5))
    this.after(DIG, () => this.reveal(pl, i, at))
  }

  reveal(pl, i, at) {
    if (this.resting) return
    if (this.beach.crabs.includes(i)) {
      this.pinched[pl] = this.time + PINCH
      this.pop('Pinch!', { players: [pl], size: 36, color: C.red, hold: 0.3 })
      sfx('hit')
      buzz(40)
      this.shake(3)
      return
    }
    if (!this.beach.chests.includes(i)) return sfx('tick')
    this.found[pl]++
    this.confetti(at.x, at.y, [C.yellow, '#FFE9A8', PLAYER_COLOR[pl]], 20)
    sfx('cheer')
    buzz(30)
    if (this.found[pl] < CHESTS) return this.pop('A chest!', { players: [pl], size: 36, color: C.yellow, hold: 0.3 })
    this.rounds[pl]++
    this.resting = true
    this.joy = { pl, t: this.time, x: at.x, y: at.y }
    this.pop('All the gold!', { players: [pl], size: 38, color: C.yellow, hold: 0.8 })
    this.pop('Too slow!', { players: [other(pl)], size: 34, color: C.red, hold: 0.8 })
    if (this.rounds[pl] >= WIN) return this.finish(pl)
    // Show the other player where the chests were, then a new beach.
    for (const c of this.beach.chests) if (!this.dug[other(pl)].has(c)) this.dug[other(pl)].set(c, this.time)
    this.after(2, () => {
      this.deal()
      this.pop(`Round ${this.rounds[0] + this.rounds[1] + 1}`, { size: 38, color: C.yellow, hold: 0.4 })
    })
  }

  drawStatic(ctx) {
    this.scenery(ctx, 'tables', 'beach')
    const { cell } = this
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, this.gx - 8, this.gy - 8, COLS * cell + 16, ROWS * cell + 16, 'rgba(160,110,50,0.35)', { r: 18 })
      box(ctx, this.gx - 8, this.gy - 4, COLS * cell + 16, ROWS * cell + 12, 'rgba(255,255,255,0.25)', { r: 18 })
    })
    // The tide line between the two beaches.
    ctx.beginPath()
    for (let x = 0; x <= this.w; x += 6) ctx.lineTo(x, this.midY + Math.sin(x / 18) * 4)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.stroke()
  }

  chest(ctx, x, y, s, open) {
    box(ctx, x - s * 0.55, y - s * 0.2, s * 1.1, s * 0.7, '#B9783F', { stroke: C.ink, line: 3, r: 5 })
    if (open) {
      for (let k = 0; k < 5; k++) {
        circle(ctx, x - s * 0.36 + k * s * 0.18, y - s * 0.22 - (k % 2) * s * 0.1, s * 0.14)
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = '#B07A10'
        ctx.stroke()
      }
      box(ctx, x - s * 0.55, y - s * 0.62, s * 1.1, s * 0.3, '#9A5F2E', { stroke: C.ink, line: 3, r: 5 })
    } else box(ctx, x - s * 0.58, y - s * 0.46, s * 1.16, s * 0.34, '#9A5F2E', { stroke: C.ink, line: 3, r: 8 })
    box(ctx, x - s * 0.1, y - s * 0.18, s * 0.2, s * 0.24, C.yellow, { stroke: C.ink, line: 2, r: 2 })
  }

  crab(ctx, x, y, s, t) {
    for (const k of [-1, 1]) {
      circle(ctx, x + k * s * 0.5, y - s * 0.25 + Math.sin(t * 9) * 2 * k, s * 0.2)
      ctx.fillStyle = '#FF5A3D'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(x, y, s * 0.42, s * 0.3, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#FF7A4F'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.stroke()
    for (const k of [-1, 1]) {
      circle(ctx, x + k * s * 0.14, y - s * 0.1, s * 0.09)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.stroke()
    }
  }

  draw(ctx) {
    const { cell } = this, t = this.time
    for (const pl of PLAYERS) {
      const a = this.angle(pl), dug = this.dug[pl], pinched = t < this.pinched[pl]
      for (let i = 0; i < COLS * ROWS; i++) {
        const l = this.spot(i), p = this.sp(l.x, l.y, pl), when = dug.get(i)
        const open = when !== undefined && t >= when
        if (!open) {
          const shake = when !== undefined ? Math.sin(t * 50) * 2 : 0
          box(ctx, p.x - cell / 2 + 3 + shake, p.y - cell / 2 + 5, cell - 6, cell - 6, '#D9A85C', { r: 9 })
          box(ctx, p.x - cell / 2 + 3 + shake, p.y - cell / 2 + 2, cell - 6, cell - 6, '#F7DC9A', { stroke: 'rgba(160,110,50,0.6)', line: 2, r: 9 })
          circle(ctx, p.x - cell * 0.15, p.y - cell * 0.12, 2)
          ctx.fillStyle = 'rgba(160,110,50,0.4)'
          ctx.fill()
          continue
        }
        box(ctx, p.x - cell / 2 + 3, p.y - cell / 2 + 3, cell - 6, cell - 6, '#B98446', { stroke: 'rgba(36,33,59,0.5)', line: 2, r: 12 })
        box(ctx, p.x - cell / 2 + 8, p.y - cell / 2 + 8, cell - 16, cell - 16, '#9A6A35', { r: 10 })
        if (this.beach.chests.includes(i)) this.chest(ctx, p.x, p.y + cell * 0.08, cell * 0.62, true)
        else if (this.beach.crabs.includes(i)) this.crab(ctx, p.x, p.y, cell * 0.8, t)
        else {
          const n = this.near(pl, i)
          if (n) label(ctx, String(n), p.x, p.y + 1, cell * 0.5, { fill: NUM[Math.min(6, n)], angle: a })
        }
      }
      // A spade hovers over the square being dug.
      for (const [i, when] of dug) if (t < when) {
        const l = this.spot(i), p = this.sp(l.x, l.y - cell * 0.2, pl), k = 1 - (when - t) / DIG
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + Math.sin(k * Math.PI * 2) * 0.5)
        box(ctx, -3, -cell * 0.5, 6, cell * 0.45, '#8A5A33', { stroke: C.ink, line: 2, r: 3 })
        box(ctx, -cell * 0.16, -cell * 0.08, cell * 0.32, cell * 0.3, '#C9D2DC', { stroke: C.ink, line: 2.5, r: 6 })
        ctx.restore()
      }
      if (pinched) {
        const p = this.sp(this.W / 2, this.gy + ROWS * cell / 2, pl)
        label(ctx, `Ouch! ${Math.ceil(this.pinched[pl] - t)}`, p.x, p.y, 30, { fill: '#FF9E8A', angle: a })
      }
      // Chests found this round, by the score.
      for (let k = 0; k < CHESTS; k++) {
        const p = this.sp(26 + k * 34, 30, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        ctx.globalAlpha = k < this.found[pl] ? 1 : 0.35
        this.chest(ctx, 0, 6, 26, k < this.found[pl])
        ctx.restore()
      }
    }
    this.drawScore(ctx, this.rounds, 30, 24)
  }
}

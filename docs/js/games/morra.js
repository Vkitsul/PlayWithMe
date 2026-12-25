// Morra: both players at once choose how many fingers to show (0 to 5) and call the total of both hands (0 to 10).
// When both are ready the hands open. Call the total right, and the other player wrong, for a point. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const GOAL = 5

/** Who scores this round: the one player whose call matches the total, or nobody. */
export function judge(show, call) {
  const total = show[0] + show[1], right = PLAYERS.filter(pl => call[pl] === total)
  return right.length === 1 ? right[0] : null
}

export class Morra extends Scene {
  get hint() { return 'Pick fingers to show and call the total of both hands · right when they are wrong scores' }

  build() {
    this.score = [0, 0]
    this.reset()
  }

  reset() {
    this.show = [null, null]
    this.call = [null, null]
    this.open = false
  }

  /** Two rows of buttons on each side: fingers 0 to 5, and the call 0 to 10. */
  buttons() {
    const out = [], w = (this.W - 20) / 6, v = (this.W - 20) / 11
    for (let n = 0; n <= 5; n++) out.push({ kind: 'show', n, x: 10 + w * (n + 0.5), y: 150, w })
    for (let n = 0; n <= 10; n++) out.push({ kind: 'call', n, x: 10 + v * (n + 0.5), y: 90, w: v })
    return out
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.open) return
    const l = this.lp(x, y, pl), b = this.buttons().find(q => Math.abs(q.x - l.x) < q.w / 2 && Math.abs(q.y - l.y) < 24)
    if (!b) return
    this[b.kind][pl] = b.n
    sfx('tick')
    buzz(4)
    if (this.show.every(v => v !== null) && this.call.every(v => v !== null)) this.reveal()
  }

  reveal() {
    this.open = true
    this.openedAt = this.time
    sfx('beat')
    const pl = judge(this.show, this.call), total = this.show[0] + this.show[1]
    this.after(0.5, () => {
      if (pl === null) this.pop(`${total} · no point`, { players: PLAYERS, size: 30, color: C.white, hold: 0.6 })
      else {
        this.score[pl]++
        sfx('cheer')
        this.pop(`${total}! Point`, { players: PLAYERS, size: 34, color: PLAYER_COLOR[pl], hold: 0.6 })
        if (this.score[pl] >= GOAL) return this.after(0.8, () => this.finish(pl))
      }
      this.after(1.6, () => this.reset())
    })
  }

  /** A hand from the back with `n` fingers up: the rest stay folded as knuckles. */
  fingers(ctx, color, n, u) {
    // Thumb last, as people count.
    const all = [[-20, -4, -29, -44], [-7, -8, -10, -56], [7, -8, 10, -54], [20, -4, 30, -40], [-26, 20, -50, 2]].map(([x, y, q, r], i) => [x, y, ...(i < n ? [x + (q - x) * u, y + (r - y) * u] : i === 4 ? [-14, 6] : [x, y - 9])])
    for (const [w, col] of [[25, C.ink], [17, color]]) {
      const g = (w - 17) / 2
      for (const f of all) seg(ctx, ...f, col, w)
      box(ctx, -31 - g, -14 - g, 62 + g * 2, 56 + g * 2, col, { r: 22 })
      box(ctx, -19 - g, 34 - g, 38 + g * 2, 30 + g * 2, w > 20 ? C.ink : C.white, { r: 8 })
    }
    for (const x of [-10, 0, 10]) seg(ctx, x, -6, x, 2, 'rgba(36,33,59,0.3)', 2.5)
    if (n < 5) seg(ctx, -22, 14, -6, 8, 'rgba(36,33,59,0.45)', 3)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), ready = this.show[pl] !== null && this.call[pl] !== null
      if (!this.open) for (const b of this.buttons()) {
        const p = this.sp(b.x, b.y, pl), on = this[b.kind][pl] === b.n
        box(ctx, p.x - b.w / 2 + 2, p.y - 16, b.w - 4, 40, '#6B6478', { stroke: C.ink, line: 2.5, r: 9 })
        box(ctx, p.x - b.w / 2 + 2, p.y - 20 + (on ? 3 : 0), b.w - 4, 40, on ? PLAYER_COLOR[pl] : b.kind === 'show' ? '#FFFDF7' : '#FFE9B8', { stroke: C.ink, line: 2.5, r: 9 })
        label(ctx, String(b.n), p.x, p.y + (on ? 3 : 0), b.kind === 'show' ? 20 : 15, { angle: a, fill: on ? C.white : C.ink, outline: on ? undefined : null })
      }
      const t1 = this.sp(this.W / 2, 186, pl), t2 = this.sp(this.W / 2, 118, pl)
      if (!this.open) {
        label(ctx, 'Fingers to show', t1.x, t1.y, 14, { angle: a, alpha: 0.85 })
        label(ctx, 'Your call for the total', t2.x, t2.y, 14, { angle: a, alpha: 0.85 })
      }
      // The hand in the middle: closed until both are ready, then open with the fingers shown.
      const age = this.open ? this.time - this.openedAt : 0, u = this.open ? Math.min(1, age / 0.12) : 0, spring = Math.sin(age * 18) * Math.exp(-age * 6)
      this.facing(ctx, this.W / 2, this.H - 62 - u * 58, pl, () => {
        ctx.beginPath()
        ctx.ellipse(4, 52, 40, 10, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.25)'
        ctx.fill()
        // The fist beats time while its owner is still choosing, and holds up once they are ready.
        ctx.translate(0, this.open ? 0 : ready ? -6 : Math.abs(Math.sin(this.time * 4)) * -9)
        ctx.rotate(this.open ? spring * 0.12 : Math.sin(this.time * 2) * 0.05)
        ctx.scale(0.86 + u * 0.5 + spring * 0.12, 0.86 + u * 0.5 + spring * 0.12)
        this.fingers(ctx, PLAYER_COLOR[pl], this.show[pl] && this.open ? this.show[pl] : 0, u)
        if (ready && !this.open) label(ctx, '✓', 0, 14, 28, { fill: C.white })
      })
      if (this.open) {
        const c = this.sp(this.W / 2, 104, pl)
        label(ctx, `Shows ${this.show[pl]}, calls ${this.call[pl]}`, c.x, c.y, 22, { angle: a, fill: this.show[0] + this.show[1] === this.call[pl] ? C.yellow : C.white })
      }
      const s = this.sp(this.W / 2, 30, pl)
      label(ctx, `${this.score[pl]} – ${this.score[1 - pl]}`, s.x, s.y, 22, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}

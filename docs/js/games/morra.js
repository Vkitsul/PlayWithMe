// Morra: both players at once choose how many fingers to show (0 to 5) and call the total of both hands (0 to 10).
// When both are ready the hands open. Call the total right, and the other player wrong, for a point. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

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

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), ready = this.show[pl] !== null && this.call[pl] !== null
      if (!this.open) for (const b of this.buttons()) {
        const p = this.sp(b.x, b.y, pl), on = this[b.kind][pl] === b.n
        box(ctx, p.x - b.w / 2 + 2, p.y - 20, b.w - 4, 40, on ? PLAYER_COLOR[pl] : '#FFFDF7', { stroke: C.ink, line: 2.5, r: 8 })
        label(ctx, String(b.n), p.x, p.y, b.kind === 'show' ? 20 : 15, { angle: a, fill: on ? C.white : C.ink, outline: on ? undefined : null })
      }
      const t1 = this.sp(this.W / 2, 186, pl), t2 = this.sp(this.W / 2, 118, pl)
      if (!this.open) {
        label(ctx, 'Fingers to show', t1.x, t1.y, 14, { angle: a, alpha: 0.85 })
        label(ctx, 'Your call for the total', t2.x, t2.y, 14, { angle: a, alpha: 0.85 })
      }
      // The hand in the middle: closed until both are ready, then open with the fingers shown.
      const h = this.sp(this.W / 2, this.H - 70, pl)
      label(ctx, this.open ? `✋ ${this.show[pl]}` : ready ? '✊ ready' : '✊', h.x, h.y, 34, { angle: a, fill: PLAYER_COLOR[pl] })
      if (this.open) {
        const c = this.sp(this.W / 2, this.H - 120, pl)
        label(ctx, `called ${this.call[pl]}`, c.x, c.y, 16, { angle: a, fill: C.white })
      }
      const s = this.sp(this.W / 2, 30, pl)
      label(ctx, `${this.score[pl]} – ${this.score[1 - pl]}`, s.x, s.y, 22, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}

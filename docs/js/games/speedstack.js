// Speed Stack: three groups of cups, 3, 6 and 3. Tap the groups left to right to stack each into a pyramid, then left
// to right again to bring them down. Each group takes a few quick taps; tap the wrong group and you fumble for a
// moment. Two full rounds; first done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const GROUPS = [3, 6, 3], TAPS = [2, 3, 2], ROUNDS = 2, FUMBLE = 0.6

/** Steps of a full race: every group up, every group down, ROUNDS times. */
export const STEPS = Array.from({ length: ROUNDS }, () => [0, 1, 2].map(g => ({ g, up: true })).concat([0, 1, 2].map(g => ({ g, up: false })))).flat()

/** The next state after tapping group `g`. */
export function tapGroup(s, g, now) {
  if (now < s.fumble || s.step >= STEPS.length) return s
  const want = STEPS[s.step]
  if (g !== want.g) return { ...s, fumble: now + FUMBLE }
  const taps = s.taps + 1
  return taps >= TAPS[g] ? { ...s, step: s.step + 1, taps: 0 } : { ...s, taps }
}

export class SpeedStack extends Scene {
  get hint() { return 'Tap the groups left to right to stack them, then again to unstack · twice round · wrong group fumbles' }

  build() { this.p = PLAYERS.map(() => ({ step: 0, taps: 0, fumble: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    this.hall(ctx, 100)
  }

  groupX(g) { return this.W * [0.2, 0.5, 0.8][g] }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    if (l.y > this.H * 0.8) return
    const g = l.x < this.W * 0.35 ? 0 : l.x < this.W * 0.65 ? 1 : 2
    const before = this.p[pl], after = tapGroup(before, g, this.time)
    this.p[pl] = after
    if (after.fumble > before.fumble) {
      sfx('thud')
      buzz(25)
    } else if (after !== before) {
      sfx(after.step > before.step ? 'pop' : 'tick')
      buzz(4)
    }
    if (after.step >= STEPS.length) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  /** Whether group g stands as a pyramid at a given step count. */
  stacked(g, step) {
    let up = false
    for (let k = 0; k < step; k++) if (STEPS[k].g === g) up = STEPS[k].up
    return up
  }

  draw(ctx) {
    // A cup upside down, wider at the rim below.
    const cup = (x, y, col) => {
      ctx.beginPath()
      for (const [u, v] of [[-9, -14], [9, -14], [13, 13], [-13, 13]]) ctx.lineTo(x + u, y + v)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = col
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      seg(ctx, x - 5, y - 8, x - 7, y + 6, 'rgba(255,255,255,0.6)', 3)
      box(ctx, x - 15, y + 10, 30, 6, C.white, { stroke: C.ink, line: 2.5, r: 3 })
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = STEPS[me.step], fumbling = this.time < me.fumble
      GROUPS.forEach((n, g) => this.facing(ctx, this.groupX(g), this.H * 0.35, pl, () => {
        const up = this.stacked(g, me.step), turn = want && want.g === g && !this.over
        box(ctx, -52, 12, 104, 16, turn ? C.yellow : '#C9935A', { stroke: C.ink, line: 3.5, r: 8 })
        ctx.rotate(fumbling ? Math.sin(this.time * 30) * 0.08 : 0)
        // The taps made so far lift the stack a little before it goes up or down.
        const part = turn ? me.taps / TAPS[g] : 0
        if (up) (n === 3 ? [2, 1] : [3, 2, 1]).forEach((count, row) => { for (let k = 0; k < count; k++) cup((k - (count - 1) / 2) * (31 - part * 12), -row * 29 * (1 - part * 0.5), PLAYER_COLOR[pl]) })
        else for (let k = n - 1; k >= 0; k--) cup((k - (n - 1) / 2) * part * 12, -(n - 1 - k) * 7, PLAYER_COLOR[pl])
        if (turn) {
          const y = (up ? (n === 3 ? -64 : -93) : -32 - n * 7) - Math.abs(Math.sin(this.time * 6)) * 8
          label(ctx, want.up ? '▲' : '▼', 0, y, 28, { fill: C.yellow, plate: false })
        }
      }))
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, fumbling ? 'Fumble!' : `${me.step} of ${STEPS.length} · them ${this.p[1 - pl].step}`, t.x, t.y, 18, { angle: a, fill: fumbling ? '#FFB3BB' : C.white })
      this.facing(ctx, this.W / 2, 60, pl, () => {
        box(ctx, -90, -5, 180, 10, C.ink, { r: 5 })
        box(ctx, -87, -2, Math.max(4, (174 * me.step) / STEPS.length), 4, PLAYER_COLOR[pl], { r: 2 })
      })
    }
  }
}

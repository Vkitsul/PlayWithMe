// Speed Stack: three groups of cups, 3, 6 and 3. Tap the groups left to right to stack each into a pyramid, then left
// to right again to bring them down. Each group takes a few quick taps; tap the wrong group and you fumble for a
// moment. Two full rounds; first done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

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

  drawStatic(ctx) { this.ground(ctx, 'gym') }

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
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = STEPS[me.step], fumbling = this.time < me.fumble
      GROUPS.forEach((n, g) => {
        const up = this.stacked(g, me.step), cx = this.groupX(g), base = this.H * 0.35
        // Cups: a pyramid when stacked, a nested tower when down.
        const rows = up ? (n === 3 ? [2, 1] : [3, 2, 1]) : [1]
        let y = base
        rows.forEach(count => {
          for (let k = 0; k < count; k++) {
            const p = this.sp(cx + (k - (count - 1) / 2) * 30, y, pl)
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(a + (fumbling ? Math.sin(this.time * 30) * 0.1 : 0))
            box(ctx, -12, -15, 24, 30, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 4 })
            ctx.restore()
          }
          y += 30
        })
        if (!up) {
          const p = this.sp(cx, base + 26, pl)
          label(ctx, `×${n}`, p.x, p.y, 14, { angle: a, alpha: 0.8 })
        }
        if (want && want.g === g && !this.over) {
          const p = this.sp(cx, this.H * 0.18, pl)
          label(ctx, want.up ? '▲' : '▼', p.x, p.y, 26, { angle: a, fill: C.yellow })
        }
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, fumbling ? 'Fumble!' : `${me.step} of ${STEPS.length}`, t.x, t.y, 18, { angle: a, fill: C.white })
    }
  }
}

// Bottle Flip: flick your bottle up and land it standing. A soft flick does not turn it enough, a hard one turns
// it too far. Standing scores one, landing on the cap scores three. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner } from '../draw.js'

const GOAL = 7, SPIN = (2 * Math.PI) / 0.9, TILT = 0.55

/** Flight time from a flick's strength (0 to 1), and where the bottle ends up turned. */
export const flight = p => 0.35 + p * 1.05
/** 'stand', 'cap' or 'fall' for a final turn angle. */
export function landing(angle) {
  const a = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  if (Math.min(a, 2 * Math.PI - a) < TILT) return 'stand'
  if (Math.abs(a - Math.PI) < TILT * 0.45) return 'cap'
  return 'fall'
}

export class BottleFlip extends Scene {
  get hint() { return 'Flick up on your side to toss the bottle · land it standing' }

  build() {
    this.score = [0, 0]
    this.bottles = PLAYERS.map(() => ({ state: 'ready', t0: 0, T: 0, spin: 0, end: 0 }))
    this.flicks = new Map()
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    for (const pl of PLAYERS) {
      this.facing(ctx, this.W / 2, 120, pl, () => {
        // A little table with a cloth over it.
        for (const side of [-1, 1]) box(ctx, side * 88 - 7, 6, 14, 52, '#8A5230', { stroke: C.ink, line: 3.5, r: 4 })
        for (let k = 0; k < 8; k++) box(ctx, -104 + k * 26, 2, 26, 22, k % 2 ? C.white : PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 8 })
        box(ctx, -110, -10, 220, 20, '#C98A4A', { stroke: C.ink, line: 4, r: 8 })
      })
    }
  }

  touchDown(id, x, y, pl) { this.flicks.set(id, { x, y, t: this.time, pl }) }

  touchUp(id, x, y) {
    const f = this.flicks.get(id)
    this.flicks.delete(id)
    const b = f && this.bottles[f.pl]
    if (!b || b.state !== 'ready' || !this.live || this.over) return
    const a = this.lp(f.x, f.y, f.pl), z = this.lp(x, y, f.pl), up = z.y - a.y, dt = Math.max(0.05, this.time - f.t)
    if (up < 25) return
    // Strength from how fast the finger moved up, plus a little slosh of water.
    const p = Math.min(1, up / dt / 2200)
    Object.assign(b, { state: 'fly', t0: this.time, T: flight(p), p })
    b.end = SPIN * b.T + (Math.random() - 0.5) * 0.25
    sfx('shoot')
    buzz(8)
    this.after(b.T, () => this.land(f.pl))
  }

  land(pl) {
    const b = this.bottles[pl], how = landing(b.end)
    b.state = how
    const at = { x: this.W / 2, y: 210 }
    if (how === 'fall') {
      sfx('splat')
      buzz(15)
      this.pop(b.p < 0.35 ? 'Too soft' : 'Too hard', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.2, at })
    } else {
      this.score[pl] += how === 'cap' ? 3 : 1
      sfx(how === 'cap' ? 'cheer' : 'pop')
      buzz(20)
      this.pop(how === 'cap' ? 'On the cap! +3' : 'Standing!', { players: [pl], size: 32, color: C.yellow, hold: 0.3, at })
      if (this.score[pl] >= GOAL) return this.finish(pl)
    }
    this.after(0.9, () => (b.state = 'ready'))
  }

  bottle(ctx, x, y, angle) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    // Drawn standing on its base at (0, 0), pointing up.
    box(ctx, -14, -62, 28, 62, 'rgba(160,215,255,0.85)', { stroke: C.ink, line: 3, r: 8 })
    box(ctx, -12, -26, 24, 24, '#4FB4FF', { r: 6 })
    box(ctx, -7, -74, 14, 14, 'rgba(160,215,255,0.85)', { stroke: C.ink, line: 3, r: 3 })
    box(ctx, -8, -80, 16, 8, '#FF8F3A', { stroke: C.ink, line: 3, r: 3 })
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const b = this.bottles[pl], base = this.sp(this.W / 2, 130, pl), a = this.angle(pl)
      if (b.state === 'fly') {
        const k = Math.min(1, (this.time - b.t0) / b.T), h = Math.sin(k * Math.PI) * (90 + b.p * 260)
        // Turn around the middle of the bottle while it flies.
        const c = this.sp(this.W / 2, 130 + 40 + h, pl), turn = b.end * k
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(a + turn)
        this.bottle(ctx, 0, 40, 0)
        ctx.restore()
      } else if (b.state === 'fall') {
        const q = this.sp(this.W / 2 - 30, 144, pl)
        this.bottle(ctx, q.x, q.y, a + Math.PI / 2)
      } else if (b.state === 'cap') {
        const q = this.sp(this.W / 2, 210, pl)
        this.bottle(ctx, q.x, q.y, a + Math.PI)
      }
      else this.bottle(ctx, base.x, base.y, a)
      // The mascot stands by and follows the bottle.
      const top = b.state === 'fly' ? 170 + Math.sin(Math.min(1, (this.time - b.t0) / b.T) * Math.PI) * (90 + b.p * 260) : 170
      this.facing(ctx, 44, 118, pl, () => runner(ctx, 0, 0, 19, PLAYER_COLOR[pl], { stride: 0.5, look: { x: this.W / 2 - 44, y: 118 - top }, mood: b.state === 'fly' ? 'wow' : b.state === 'fall' ? 'sad' : 'happy' }))
      const g = this.sp(this.W - 26, 60, pl), gh = 150, dir = pl ? 1 : -1
      box(ctx, g.x - 8, Math.min(g.y, g.y + dir * gh), 16, gh, 'rgba(255,255,255,0.25)', { stroke: C.ink, line: 2, r: 8 })
      const sweet = this.sp(this.W - 26, 60 + gh * 0.52, pl)
      box(ctx, g.x - 8, sweet.y - gh * 0.06, 16, gh * 0.12, '#6CCB5F', { r: 4 })
      if (b.p !== undefined) {
        const m = this.sp(this.W - 26, 60 + gh * b.p, pl)
        box(ctx, g.x - 13, m.y - 3, 26, 6, C.yellow, { stroke: C.ink, line: 2, r: 3 })
      }
      const q = this.sp(this.W / 2, 44, pl)
      label(ctx, b.state === 'ready' ? 'Flick up!' : '', q.x, q.y, 20, { angle: a, alpha: 0.85 })
    }
    this.drawScore(ctx, this.score, this.H * 0.75, 24, this.W - 46)
  }
}

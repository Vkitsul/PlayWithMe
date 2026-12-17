// Red Light, Green Light: race your blob to the line in the middle by tapping your side. Tap while the light is
// red and you are sent back. Yellow warns you first.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, runner } from '../draw.js'

const STEP = 13, BACK = 110, GRACE = 0.12

export class RedLight extends Scene {
  get hint() { return 'Tap to run on green · freeze on red' }

  build() {
    this.home = 70
    this.goal = this.H - 46
    this.pos = [this.home, this.home]
    this.light = 'red'
    this.since = 0
    this.hop = [-9, -9]
  }

  begin() { this.go('green') }

  go(light) {
    if (this.over) return
    this.light = light
    this.since = this.time
    if (light === 'green') {
      sfx('go')
      this.after(1.1 + Math.random() * 2.2, () => this.go('yellow'))
    } else if (light === 'yellow') this.after(0.45, () => this.go('red'))
    else {
      sfx('tick')
      this.after(1 + Math.random() * 1.8, () => this.go('green'))
    }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) {
      const a = this.sp(30, this.goal, pl), b = this.sp(this.W - 30, this.goal, pl)
      box(ctx, Math.min(a.x, b.x), a.y - 4, Math.abs(b.x - a.x), 8, '#FFFFFF', { stroke: C.ink, line: 2, r: 4 })
      const s = this.sp(this.W / 2, this.home - 30, pl)
      box(ctx, s.x - 50, s.y - 3, 100, 6, 'rgba(255,255,255,0.5)', { r: 3 })
    }
  }

  touchDown(id, x, y, pl) {
    if (this.over || !this.live) return
    // A moment's grace after the light turns red: nobody can stop on the exact frame.
    if (this.light === 'red' && this.time - this.since > GRACE) {
      this.pos[pl] = Math.max(this.home, this.pos[pl] - BACK)
      buzz(30)
      sfx('splat')
      this.shake(4)
      return this.pop('Caught!', { players: [pl], size: 34, color: '#FF7A85', hold: 0.2, at: { x: this.W / 2, y: this.H * 0.55 } })
    }
    this.pos[pl] += STEP
    this.hop[pl] = this.time
    sfx('tap')
    buzz(4)
    if (this.pos[pl] >= this.goal) {
      this.pos[pl] = this.goal
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  draw(ctx) {
    const t = this.time
    // The traffic light sits on the middle line, turned sideways so both players read it.
    const lx = this.w - 40, ly = this.midY
    box(ctx, lx - 22, ly - 58, 44, 116, '#2A2850', { stroke: C.ink, line: 4, r: 16 })
    ;[['red', '#FF5A6B'], ['yellow', '#FFC93D'], ['green', '#6CCB5F']].forEach(([name, color], k) => {
      circle(ctx, lx, ly - 36 + k * 36, 14)
      ctx.fillStyle = this.light === name ? color : 'rgba(255,255,255,0.12)'
      ctx.fill()
    })
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.pos[pl], pl), bounce = Math.max(0, 1 - (t - this.hop[pl]) * 6) * 8
      runner(ctx, p.x, p.y - (pl ? -bounce : bounce), 22, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: this.light === 'red' ? 'wow' : 'happy' })
      const q = this.sp(this.W / 2, 30, pl)
      label(ctx, this.light === 'green' ? 'RUN!' : this.light === 'yellow' ? 'Careful…' : 'FREEZE!', q.x, q.y, 22, { angle: this.angle(pl), fill: this.light === 'green' ? '#B8F5A8' : this.light === 'yellow' ? C.yellow : '#FFB3BB' })
    }
  }
}

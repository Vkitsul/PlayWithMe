// Red Light, Green Light: race your blob to the line in the middle by tapping your side. Tap while the light is
// red and you are sent back. Yellow warns you first.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, chequers, circle, label, road, runner, seg } from '../draw.js'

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
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      road(ctx, -104, -this.goal - 20, 208, this.goal - 24, '#8C8798', { shift: 10 })
      chequers(ctx, 0, -this.goal, 200)
      seg(ctx, -98, -this.home + 18, 98, -this.home + 18, C.white, 4)
    })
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
    const t = this.time, GLOW = { red: '#FF5A6B', yellow: '#FFC93D', green: '#6CCB5F' }, glow = GLOW[this.light]
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const foe = 1 - pl, hop = p => Math.max(0, 1 - (t - this.hop[p]) * 6) * 8
      // The colour of the light all round the track, so nobody has to look away from it.
      box(ctx, -110, -this.goal - 26, 220, this.goal - 12, null, { stroke: glow, line: 9, r: 18 })
      for (const s of [-1, 1]) circle(ctx, s * 128, -62, 15), (ctx.fillStyle = glow), ctx.fill(), (ctx.lineWidth = 4), (ctx.strokeStyle = C.ink), ctx.stroke()
      runner(ctx, 52, -this.pos[foe] - hop(foe), 14, PLAYER_COLOR[foe], { stride: this.pos[foe] / 8 })
      runner(ctx, -34, -this.pos[pl] - hop(pl), 23, PLAYER_COLOR[pl], { stride: this.pos[pl] / 8, mood: this.light === 'red' ? 'wow' : 'happy' })
      if (this.light === 'green') for (let i = 0; i < 3; i++) seg(ctx, -50 + i * 16, -this.pos[pl] + 36, -50 + i * 16, -this.pos[pl] + 44 + hop(pl) * 2, 'rgba(255,255,255,0.8)', 3)
      label(ctx, this.light === 'green' ? 'RUN!' : this.light === 'yellow' ? 'Careful…' : 'FREEZE!', 0, -26, 24, { fill: this.light === 'green' ? '#B8F5A8' : this.light === 'yellow' ? C.yellow : '#FFB3BB' })
    })
    // The traffic light sits on the middle line, turned sideways so both players read it.
    const lx = this.w - 40, ly = this.midY
    box(ctx, lx - 24, ly - 60, 48, 126, C.ink, { r: 18 })
    box(ctx, lx - 24, ly - 64, 48, 126, '#3A3768', { stroke: C.ink, line: 4, r: 18 })
    Object.entries(GLOW).forEach(([name, color], k) => {
      const on = this.light === name
      if (on) circle(ctx, lx, ly - 37 + k * 36, 22), (ctx.globalAlpha = 0.35), (ctx.fillStyle = color), ctx.fill(), (ctx.globalAlpha = 1)
      circle(ctx, lx, ly - 37 + k * 36, 14)
      ctx.fillStyle = on ? color : 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
  }
}

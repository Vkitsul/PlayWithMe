// Snorkel: hold to dive, let go to float back up. Shells lie at four depths, deeper ones worth more; you pick up each
// one as you pass it and bank them when you surface. Your breath runs out under water and comes back at the top; run
// out and you drop what you carry. Most points in 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const TIME = 45, DOWN = 80, UP = 120, BREATH = 7, REFILL = 2.5, OUT = 1.5
/** Depth (px below the surface) and points of the shell at each level. */
export const SHELLS = [[70, 1], [150, 2], [230, 3], [300, 5]]

/** Underwater time for a dive to `depth` and back: the breath check a player makes in their head. */
export const dive = depth => depth / DOWN + depth / UP

export class Snorkel extends Scene {
  get hint() { return 'Hold to dive, let go to come up · deeper shells score more · don’t run out of breath' }

  build() {
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ score: 0, depth: 0, id: null, air: BREATH, carry: [], out: 0 }))
  }

  begin() { this.end = this.time + TIME }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.out) continue
      const diving = me.id !== null
      me.depth = Math.max(0, Math.min(SHELLS[3][0] + 20, me.depth + (diving ? DOWN : -UP) * dt))
      if (me.depth > 0) me.air -= dt
      else {
        me.air = Math.min(BREATH, me.air + REFILL * dt)
        if (me.carry.length) {
          const got = me.carry.reduce((s, k) => s + SHELLS[k][1], 0)
          me.score += got
          me.carry = []
          sfx('cheer')
          this.pop(`+${got}`, { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
        }
      }
      SHELLS.forEach(([d], k) => {
        if (me.depth >= d && !me.carry.includes(k)) {
          me.carry.push(k)
          sfx('note' + k)
        }
      })
      if (me.air <= 0) {
        Object.assign(me, { depth: 0, carry: [], air: 0, out: this.time + OUT, id: null })
        sfx('splat')
        buzz(30)
        this.pop('Out of breath!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.4 })
      }
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(p => p.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), surface = 375, x = this.W / 2
      const s1 = this.sp(20, surface, pl), s2 = this.sp(this.W - 20, surface, pl)
      ctx.strokeStyle = C.white
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(s1.x, s1.y)
      ctx.lineTo(s2.x, s2.y)
      ctx.stroke()
      SHELLS.forEach(([d, pts], k) => {
        const p = this.sp(x + 70, surface - d, pl), t = this.sp(x + 110, surface - d, pl)
        if (!me.carry.includes(k)) disc(ctx, p.x, p.y, 9 + k * 2, ['#FFD6E0', '#FFC93D', '#FF8F3A', '#A86BF0'][k], 3)
        label(ctx, `${pts}`, t.x, t.y, 16, { angle: a })
      })
      const d = this.sp(x, surface - me.depth, pl)
      blob(ctx, d.x, d.y, 20, PLAYER_COLOR[pl], { angle: a, mood: me.air < 2 && me.depth > 0 ? 'sad' : 'happy' })
      // The breath bar.
      const b = this.sp(40, 24, pl), w = 120, bx = pl === 0 ? b.x : b.x - w
      box(ctx, bx, b.y - 8, w, 16, '#FFFDF7', { stroke: C.ink, line: 3, r: 8 })
      if (me.air > 0) box(ctx, pl === 0 ? bx : bx + w - (w * me.air) / BREATH, b.y - 8, (w * me.air) / BREATH, 16, me.air < 2 ? C.red : '#5BC0EB', { r: 8 })
      const t = this.sp(this.W / 2 + 60, 24, pl), left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(left)} s`, t.x, t.y, 16, { angle: a })
    }
  }
}

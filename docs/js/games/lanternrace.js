// Lantern Race: both players get the same row of unlit lanterns. Tapping a lantern switches it and its four
// neighbours. Light all of yours first, three puzzles in a row, to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { press } from './lanterns.js'

export const N = 5, PUZZLES = 3

/** A puzzle: lanterns lit by a set of switches from all lit, so it can always be solved. Never already solved. */
export function puzzle(random = Math.random) {
  for (;;) {
    const lit = Array(N * N).fill(true), taps = new Set()
    while (taps.size < 5 + Math.floor(random() * 3)) taps.add(Math.floor(random() * N * N))
    for (const i of taps) press(lit, i)
    if (!lit.every(Boolean)) return lit
  }
}

export class LanternRace extends Scene {
  get hint() { return 'Tap a lantern to switch it and its neighbours · light them all · three puzzles, first one done wins' }

  build() {
    this.puzzles = Array.from({ length: PUZZLES }, () => puzzle())
    this.p = PLAYERS.map(() => ({ k: 0, lit: [...this.puzzles[0]], taps: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  get cell() { return Math.min((this.W - 40) / N, (this.H - 95) / N, 66) }
  sq(i) { const c = this.cell; return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * c, y: 62 + (N - 1 - Math.floor(i / N)) * c + c / 2 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.k >= PUZZLES) return
    const l = this.lp(x, y, pl), c = this.cell
    const i = me.lit.findIndex((_, j) => Math.abs(this.sq(j).x - l.x) < c / 2 && Math.abs(this.sq(j).y - l.y) < c / 2)
    if (i < 0) return
    const was = [...me.lit]
    press(me.lit, i)
    me.flip = me.lit.map((on, j) => (on !== was[j] ? this.time : me.flip?.[j] ?? -9))
    me.taps++
    sfx('tick')
    buzz(4)
    if (!me.lit.every(Boolean)) return
    me.k++
    sfx(me.k >= PUZZLES ? 'cheer' : 'pop')
    if (me.k >= PUZZLES) return this.over || this.finish(pl)
    me.lit = [...this.puzzles[me.k]]
    me.taps = 0
    this.pop('Lit!', { players: [pl], size: 40, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const c = this.cell
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      if (me.k < PUZZLES) me.lit.forEach((on, i) => {
        // Paper lanterns on lines from side to side; one that was touched swings and flares up.
        const q = this.sq(i), since = this.time - (me.flip?.[i] ?? -9), r = c * 0.3, flare = on ? Math.exp(-since * 5) : 0
        this.facing(ctx, q.x, q.y, pl, () => {
          if (i % N === 0) { const y = -c * 0.47, wide = c * N; ctx.beginPath(); ctx.moveTo(-c / 2, y); ctx.quadraticCurveTo(wide / 2 - c / 2, y + 7, wide - c / 2, y); ctx.lineWidth = 3; ctx.strokeStyle = '#1D1A33'; ctx.stroke() }
          ctx.translate(0, -c * 0.45)
          ctx.rotate(Math.sin(since * 9) * 0.5 * Math.exp(-since * 1.8) + Math.sin(this.time * 1.3 + i) * 0.035)
          seg(ctx, 0, 0, 0, c * 0.16, '#1D1A33', 2.5)
          ctx.translate(0, c * 0.47)
          if (on) for (const [k, o] of [[2.1, 0.13], [1.55, 0.22]]) disc(ctx, 0, 0, r * (k + flare * 0.7), `rgba(255,205,90,${o})`, 0, false)
          ctx.beginPath()
          ctx.ellipse(0, 0, r * 1.08, r, 0, 0, Math.PI * 2)
          ctx.fillStyle = on ? ['#FF7A5C', '#FFB23D', '#FF8FB1'][(i + Math.floor(i / N)) % 3] : '#4B4468'
          ctx.fill()
          ctx.save()
          ctx.clip()
          if (on) disc(ctx, 0, r * 0.15, r * 0.62, 'rgba(255,248,190,0.75)', 0, false)
          for (const k of [0.35, 0.75]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08 * k, r, 0, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(36,33,59,0.28)'; ctx.stroke() }
          ctx.restore()
          ctx.beginPath()
          ctx.ellipse(0, 0, r * 1.08, r, 0, 0, Math.PI * 2)
          ctx.lineWidth = 3.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const y of [-r, r]) box(ctx, -r * 0.45, y - 3.5, r * 0.9, 7, '#8A5A34', { stroke: C.ink, line: 2.5, r: 3 })
          seg(ctx, 0, r + 4, 0, r + c * 0.1, on ? C.yellow : '#6B6488', 3)
        })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.k >= PUZZLES ? 'Done!' : `Puzzle ${me.k + 1} of ${PUZZLES} · ${me.taps} taps`, t.x, t.y, 17, { angle: a })
    }
  }
}

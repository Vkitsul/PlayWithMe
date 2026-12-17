// Race Walk: tap left, right, left, right to walk; every step is the same length, so rhythm is speed. But walkers
// may not run: two steps closer than a fifth of a second is a warning and the step does not count. Three warnings
// and you are out. First over 100 metres wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, chequers, circle, label, road, runner } from '../draw.js'

export const DIST = 100, STEP = 0.9, QUICK = 0.2, CARDS = 3

/** What a step does: 'step', 'same' (the same foot again) or 'run' (too soon after the last). */
export const judge = (gap, same) => (gap < QUICK ? 'run' : same ? 'same' : 'step')

export class RaceWalk extends Scene {
  get hint() { return 'Tap left and right in turn to walk · faster than five steps a second is running: three warnings and you are out' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, last: -9, side: 0, cards: 0, shown: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.cards >= CARDS) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1, what = judge(this.time - me.last, side === me.side)
    me.last = this.time
    if (what === 'run') {
      me.cards++
      sfx('thud')
      buzz(40)
      this.pop(me.cards >= CARDS ? 'Out for running!' : `Warning ${me.cards}: no running!`, { players: [pl], size: 26, color: '#FFB3BB', hold: 0.5 })
      if (me.cards >= CARDS) this.finish(1 - pl)
      return
    }
    if (what === 'same') return sfx('tick')
    me.side = side
    me.d += STEP
    sfx('tap')
    if (me.d >= DIST && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  tick(dt) {
    for (const me of this.p) me.shown += (me.d - me.shown) * Math.min(1, dt * 10)
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], ready = t - me.last >= QUICK
      for (const [x, w, r, who, col] of [[-62, 84, 23, me, pl], [62, 64, 15, this.p[1 - pl], 1 - pl]]) {
        road(ctx, x - w / 2, -388, w, 262, '#D9744F', { lanes: 0 })
        for (let m = 25; m < DIST; m += 25) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)'
          ctx.fillRect(x - w / 2 + 2, -150 - (210 * m) / DIST, w - 4, 3)
        }
        chequers(ctx, x, -150 - 210, w - 5)
        runner(ctx, x, -150 - (210 * Math.min(who.shown, DIST)) / DIST, r, PLAYER_COLOR[col], { stride: (who.shown / STEP) * Math.PI, mood: who.cards ? 'sad' : 'happy' })
      }
      // The warnings so far, as cards held up between the lanes.
      for (let k = 0; k < CARDS; k++) box(ctx, 2 - 9, -300 + k * 34, 17, 25, k < me.cards ? '#FFC93D' : 'rgba(36,33,59,0.35)', { stroke: C.ink, line: 2.5, r: 4 })
      // Which foot is next, and whether stepping now would already be running.
      for (const side of [-1, 1]) {
        const next = side !== me.side
        ctx.save()
        ctx.translate(side * 118, -76)
        ctx.scale(next && ready ? 1.06 : 0.94, next && ready ? 1.06 : 0.94)
        box(ctx, -42, -30, 84, 64, C.ink, { r: 20 })
        box(ctx, -42, -34, 84, 64, !next ? '#CFC8BC' : ready ? '#9BE37E' : '#FF9AA5', { stroke: C.ink, line: 3.5, r: 20 })
        ctx.fillStyle = C.ink
        ctx.globalAlpha = next ? 1 : 0.4
        ctx.beginPath()
        ctx.ellipse(side * 2, 4, 11, 17, side * 0.12, 0, Math.PI * 2)
        ctx.fill()
        for (let k = 0; k < 4; k++) {
          circle(ctx, side * (9 - k * 6.5), -19 + k * 2.2, 4 - k * 0.5)
          ctx.fill()
        }
        ctx.restore()
      }
      label(ctx, `${Math.floor(me.d)} m of ${DIST} · warnings ${me.cards} of ${CARDS}`, 0, -22, 15, { fill: me.cards ? '#FFB3BB' : C.white })
    })
  }
}

// Fox Holes, an old riddle: a fox hides in one of six holes, and after every look you take it sneaks to the hole next door,
// left or right. Look where it must be going. Both foxes sneak the same way. First to catch six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const GOAL = 6, HOLES = 6, LOOK = 0.95
const GAP = 60, LOW = 150

/** Where the fox goes next; at either end there is only one way. */
export const sneak = (at, left) => (at === 0 ? 1 : at === HOLES - 1 ? HOLES - 2 : left ? at - 1 : at + 1)

export class FoxHoles extends Scene {
  get hint() { return 'Look into a hole · after each look the fox moves to the one next door · first to catch six' }

  build() {
    this.luck = Array.from({ length: 600 }, () => Math.random())
    this.p = PLAYERS.map(() => ({ n: 0, k: 0, fox: 0, seen: null, until: 0, caught: false, log: [] }))
    for (const me of this.p) me.fox = Math.floor(this.roll(me) * HOLES)
  }

  /** The same luck for both, one after the other. */
  roll(me) { return this.luck[me.k++ % this.luck.length] }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  x(i) { return this.W / 2 + (i - (HOLES - 1) / 2) * GAP }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.x - this.x(0)) / GAP)
    if (!this.live || this.over || this.time < me.until || i < 0 || i >= HOLES || Math.abs(l.y - LOW) > 60) return
    const got = i === me.fox
    Object.assign(me, { seen: i, until: this.time + (got ? 1 : LOOK), caught: got, log: got ? [] : [...me.log, i].slice(-6) })
    sfx(got ? 'cheer' : 'tick')
    buzz(got ? 15 : 5)
    if (!got) return void (me.fox = sneak(me.fox, this.roll(me) < 0.5))
    me.n++
    this.pop('Got you!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (me.n >= GOAL) return this.finish(pl)
    me.fox = Math.floor(this.roll(me) * HOLES)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), looking = this.time < me.until
      for (let i = 0; i < HOLES; i++) {
        const p = this.sp(this.x(i), LOW, pl), here = looking && i === me.seen
        this.facing(ctx, this.x(i), LOW, pl, () => {
          // Earth thrown up round the burrow, with grass at its edge.
          ctx.beginPath()
          ctx.ellipse(2, 12, 33, 23, 0, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(20,50,30,0.3)'
          ctx.fill()
          for (let k = 0; k < 9; k++) disc(ctx, Math.cos(k * 0.698) * 24, Math.sin(k * 0.698) * 22, 7, k % 2 ? '#B9814F' : '#9C6B43', 3, false)
          disc(ctx, 0, 0, 22, '#7A4E2E', 0, false)
          disc(ctx, 0, 1, 18, C.ink, 0, false)
          for (const u of [-18, -11, 13, 20]) seg(ctx, u, 25, u + (u > 0 ? 3 : -3), 14, '#57AE62', 4)
        })
        if (here && me.caught) {
          // It shoots up out of the hole and lands on its feet.
          const u = Math.min(1, (this.time - (me.until - 1)) / 0.45), up = Math.sin(u * Math.PI) * 46 + u * 6, size = 1.1 + 0.25 * Math.sin(u * Math.PI)
          this.facing(ctx, this.x(i), LOW + 4 + up, pl, () => {
            ctx.scale(size, size)
            ctx.rotate(Math.sin(u * Math.PI * 2) * 0.25)
            // The fox: pointed ears, white cheeks and a black nose.
            for (const e of [-1, 1]) {
              ctx.beginPath()
              for (const [x, y] of [[e * 20, -4], [e * 19, -34], [e * 3, -17]]) ctx.lineTo(x, y)
              ctx.closePath()
              ctx.lineJoin = 'round'
              ctx.fillStyle = '#FF8A3D'
              ctx.fill()
              ctx.lineWidth = 3
              ctx.strokeStyle = C.ink
              ctx.stroke()
            }
            blob(ctx, 0, 0, 21, '#FF8A3D', { mood: 'wow' })
            for (const e of [-1, 1]) disc(ctx, e * 11, 9, 6.5, C.white, 0, false)
            disc(ctx, 0, 5, 3.6, C.ink, 0, false)
          })
        } else if (here) {
          // Nobody in: the torch lights up an empty hole, and dust comes out.
          disc(ctx, p.x, p.y, 20, 'rgba(255,236,150,0.75)', 0, false)
          disc(ctx, p.x, p.y, 13, '#A9774A', 2.5, false)
          label(ctx, '×', p.x, p.y, 24, { angle: a })
        }
        else if (!looking) for (const e of [-6, 6]) { const q = this.sp(this.x(i) + e, LOW + 2, pl); disc(ctx, q.x, q.y, 2.5, 'rgba(255,255,255,0.35)', 0, false) }
      }
      // The last looks, oldest on top, to think back.
      me.log.forEach((i, k) => this.facing(ctx, this.x(i), LOW + 56 + (me.log.length - 1 - k) * 24, pl, () => {
        // Paw prints.
        ctx.globalAlpha = 0.45 + (0.55 * (k + 1)) / me.log.length
        ctx.beginPath()
        ctx.ellipse(0, 3, 7, 5.5, 0, 0, Math.PI * 2)
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        for (const u of [-7, 0, 7]) disc(ctx, u, u ? -5 : -8, 3.4, PLAYER_COLOR[pl], 2, false)
        ctx.globalAlpha = 1
      }))
      const t = this.sp(this.W / 2, 60, pl)
      label(ctx, `Foxes ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
  }
}

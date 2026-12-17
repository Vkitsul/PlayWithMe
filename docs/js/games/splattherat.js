// Splat the Rat, the village-fair game: a cloth rat is dropped down a drainpipe and shoots out across the mat at the
// bottom. Splat it while it is on the mat. The first splat scores 2, the second 1. Tap before it is out and your bat
// is down for that rat. Ten rats; the pipe sometimes rattles with nothing in it.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const RATS = 10, SLIDE = 0.55, EXIT = 230, END = 50, REACH = 60

/** When the next rat comes out, after `now`, and up to two rattles before it with nothing in the pipe. */
export function drop(now, random = Math.random) {
  const out = now + 1.2 + random() * 2.6, fakes = []
  for (let k = 0; k < 2; k++) if (random() < 0.5) fakes.push(now + 0.4 + random() * (out - now - 0.6))
  return { out, fakes }
}

/** Where the rat is on the mat at `time` (local y), or null when it is not on it. */
export const ratY = (out, time) => (time < out || time > out + SLIDE ? null : EXIT - ((time - out) / SLIDE) * (EXIT - END))

export class SplatTheRat extends Scene {
  get hint() { return 'Splat the rat while it is on the mat · first splat 2, second 1 · don’t tap before it’s out' }

  build() {
    this.p = PLAYERS.map(() => ({ score: 0, hit: null, down: false }))
    this.rat = 0
    this.out = Infinity
    this.fakes = []
  }

  begin() { this.next(1) }

  next(delay) {
    const d = drop(this.time + delay)
    this.out = d.out
    this.fakes = d.fakes
    for (const me of this.p) Object.assign(me, { hit: null, down: false })
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.down || me.hit !== null) return
    const ry = ratY(this.out, this.time), l = this.lp(x, y, pl)
    if (ry === null || Math.abs(l.y - ry) > REACH) {
      me.down = true
      sfx('thud')
      buzz(30)
      return this.pop(this.time < this.out ? 'Too soon!' : 'Missed!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3 })
    }
    const first = this.p[1 - pl].hit === null
    me.hit = ry
    me.score += first ? 2 : 1
    sfx('splat')
    buzz(20)
    this.pop(first ? '+2' : '+1', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  tick() {
    if (this.time <= this.out + SLIDE + 0.2) return
    this.rat++
    if (this.rat >= RATS) {
      const [a, b] = this.p.map(p => p.score)
      return this.finish(a === b ? null : a > b ? 0 : 1)
    }
    this.next(0.8)
  }

  draw(ctx) {
    const ry = ratY(this.out, this.time), rattle = this.fakes.some(t => Math.abs(this.time - t) < 0.25) || (this.time < this.out && this.out - this.time < 0.25)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), s = rattle ? Math.sin(this.time * 70) * 4 : 0
      // The drainpipe comes down from the middle to the top of the mat.
      const top = this.sp(this.W / 2 - 26 + s, this.H, pl), bottom = this.sp(this.W / 2 + 26 + s, EXIT + 30, pl)
      box(ctx, Math.min(top.x, bottom.x), Math.min(top.y, bottom.y), 52, Math.abs(bottom.y - top.y), '#9AA6B2', { stroke: C.ink, line: 4, r: 6 })
      const m1 = this.sp(this.W / 2 - 90, EXIT + 20, pl), m2 = this.sp(this.W / 2 + 90, END - 30, pl)
      box(ctx, Math.min(m1.x, m2.x), Math.min(m1.y, m2.y), 180, Math.abs(m2.y - m1.y), '#C9773C', { stroke: C.ink, line: 4, r: 12 })
      this.facing(ctx, this.W / 2, EXIT + 20, pl, () => {
        // Stripes on the mat, and the collar at the mouth of the pipe.
        for (let k = 0; k < 5; k++) box(ctx, -84, 18 + k * 36, 168, 14, 'rgba(255,233,194,0.55)', { r: 4 })
        box(ctx, -35 + s, -18, 70, 16, '#C7D0DA', { stroke: C.ink, line: 4, r: 6 })
      })
      const y = me.hit ?? ry
      if (y !== null) {
        this.facing(ctx, this.W / 2, y, pl, () => {
          // The cloth rat: a tail that whips, round ears, a patch and whiskers.
          const flat = me.hit !== null
          ctx.beginPath()
          ctx.moveTo(0, -16)
          ctx.quadraticCurveTo(Math.sin(this.time * 18) * 16, -34, 0, -48)
          ctx.lineWidth = 6
          ctx.lineCap = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = '#FFB3C7'
          ctx.stroke()
          if (flat) ctx.scale(1.35, 0.8)
          for (const side of [-1, 1]) disc(ctx, side * 17, -15, 9, '#8A7F8E', 3.5, false), disc(ctx, side * 17, -15, 4.5, '#FFB3C7', 0, false)
          blob(ctx, 0, 0, 22, '#A79CB0', { mood: flat ? 'sad' : 'wow' })
          for (const side of [-1, 1]) for (const v of [4, 9]) seg(ctx, side * 9, v, side * 23, v + (v - 6) * 0.8, C.ink, 2)
          disc(ctx, 0, 4, 3.5, '#FF7FA8', 2, false)
          if (flat) for (const side of [-1, 1]) label(ctx, '★', side * 34, -14, 20, { fill: C.yellow })
        })
      }
      // The mascot with its bat: it lies on the mat after a splat or a miss.
      this.facing(ctx, this.W / 2 + 118, 96, pl, () => {
        const down = me.down || me.hit !== null
        blob(ctx, 0, 0, 19, PLAYER_COLOR[pl], { look: { x: -80, y: -60 }, mood: me.down ? 'sad' : 'happy' })
        ctx.translate(-16, 4)
        ctx.rotate(down ? -1.35 : -0.35)
        for (const [w, col] of [[10, C.ink], [5, '#8A5230']]) seg(ctx, 0, 0, 0, -22, col, w)
        box(ctx, -9, -64, 18, 44, '#E5A55C', { stroke: C.ink, line: 3.5, r: 8 })
      })
      const t = this.sp(this.W / 2, 22, pl)
      const status = me.down ? 'Bat down: wait for the next rat' : `Rat ${Math.min(RATS, this.rat + 1)} of ${RATS} · you ${me.score} · them ${this.p[1 - pl].score}`
      label(ctx, status, t.x, t.y, 16, { angle: a, fill: me.down ? '#FFB3BB' : C.white })
    }
  }
}

// Periscope: look round the whole sea through your periscope. Drag to turn it; arrows show where the nearest ship is.
// Tap to send a torpedo to the cross: it takes a while to get there, longer for ships far off, so aim ahead of them.
// Toy ships, the same fleet for both. First to eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const GOAL = 8, SEA = 1300, EYE = 148, RELOAD = 0.9, FLEET = 5, TURN = 1.5
const PAINT = ['#FF8A3D', '#37B26C', '#A86BF0', '#FFC93D', '#FF6FA8']

/** How far bearing `x` lies to the right of `from`, the short way round the sea. */
export const beside = (x, from) => ((((x - from + SEA / 2) % SEA) + SEA) % SEA) - SEA / 2

/** A new ship: where on the round sea, how fast it sails and how big it looks (small is far off). */
export const ship = (random = Math.random) => ({ x: random() * SEA, v: (22 + random() * 38) * (random() < 0.5 ? 1 : -1), size: 0.6 + random() * 0.5, paint: PAINT[Math.floor(random() * PAINT.length)] })

/** Seconds a torpedo needs to reach a ship of that size. */
export const run = size => 1.5 - size * 0.8

export class Periscope extends Scene {
  get hint() { return 'Drag to look round, tap to fire at the cross · aim ahead of the ships · first to eight' }

  build() {
    const fleet = Array.from({ length: FLEET + GOAL }, () => ship())
    this.eyeY = 212
    this.p = PLAYERS.map(() => ({ pan: 0, id: null, last: 0, moved: 0, ships: fleet.slice(0, FLEET).map(s => ({ ...s })), more: fleet.slice(FLEET).map(s => ({ ...s })), shot: null, ready: 0, score: 0, burst: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null) Object.assign(me, { id, last: this.lp(x, y, pl).x, moved: 0 })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id) return
    me.pan -= (l.x - me.last) * TURN
    me.moved += Math.abs(l.x - me.last)
    me.last = l.x
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (!this.live || this.over || me.moved > 10 || me.shot || this.time < me.ready) return
    me.shot = { x: me.pan, at: this.time }
    sfx('shoot')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], shot = me.shot
      for (const s of me.ships) s.x += s.v * dt
      if (!shot) continue
      const since = this.time - shot.at
      // Nearer ships are passed first, so a big one in front takes the torpedo.
      const hit = me.ships.filter(s => since >= run(s.size) && since < run(s.size) + 0.06 && Math.abs(beside(s.x, shot.x)) < 34 * s.size + 4).sort((a, b) => b.size - a.size)[0]
      if (hit) {
        me.ships.splice(me.ships.indexOf(hit), 1, me.more[me.score] ?? ship())
        me.score++
        Object.assign(me, { shot: null, ready: this.time + 0.3, burst: { x: hit.x, at: this.time, size: hit.size } })
        sfx('boom')
        buzz(20)
        this.pop('Hit!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.2 })
        if (me.score >= GOAL) return this.finish(pl)
      } else if (since > run(0.6) + 0.1) {
        Object.assign(me, { shot: null, ready: this.time + RELOAD })
        sfx('splash')
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), mid = this.sp(this.W / 2, this.eyeY, pl), near = me.ships.map(s => beside(s.x, me.pan)).sort((p, q) => Math.abs(p) - Math.abs(q))[0]
      disc(ctx, mid.x, mid.y, EYE + 10, '#4A5568', 5)
      ctx.save()
      circle(ctx, mid.x, mid.y, EYE)
      ctx.clip()
      this.local(ctx, pl, () => {
        const X = this.W / 2, Y = this.eyeY
        box(ctx, X - EYE, Y - EYE, EYE * 2, EYE * 2, '#BFE9FF')
        box(ctx, X - EYE, Y - EYE, EYE * 2, EYE + 24, '#3FA3D8')
        // Waves slide with the view, so turning shows even with no ship in sight.
        for (let k = 0; k < SEA / 65; k++) {
          const dx = beside(k * 65, me.pan), dy = [-12, -58, -96][k % 3]
          if (Math.abs(dx) < EYE + 20) seg(ctx, X + dx - 10, Y + dy, X + dx + 10, Y + dy, 'rgba(255,255,255,0.55)', 4)
        }
        for (const s of [...me.ships].sort((p, q) => p.size - q.size)) {
          const dx = beside(s.x, me.pan)
          if (Math.abs(dx) > EYE + 50) continue
          ctx.save()
          ctx.translate(X + dx, Y + 24 - (s.size - 0.6) * 70 + Math.sin(this.time * 2 + s.v) * 2)
          ctx.scale(s.size * Math.sign(s.v), s.size)
          ctx.lineWidth = 4
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.beginPath()
          for (const [i, [x, y]] of [[-36, 18], [42, 18], [28, 0], [-28, 0]].entries()) i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
          ctx.closePath()
          ctx.fillStyle = s.paint
          ctx.fill()
          ctx.stroke()
          box(ctx, -16, 19, 30, 15, C.white, { stroke: C.ink, line: 4, r: 3 })
          box(ctx, -8, 34, 11, 16, C.red, { stroke: C.ink, line: 4, r: 2 })
          ctx.restore()
        }
        if (me.shot) {
          const k = Math.min(1, (this.time - me.shot.at) / run(0.6)), dx = beside(me.shot.x, me.pan)
          circle(ctx, X + dx, Y - EYE + k * (EYE + 20), 8 - k * 4)
          ctx.fillStyle = C.white
          ctx.fill()
        }
        if (me.burst && this.time - me.burst.at < 0.5) {
          const k = (this.time - me.burst.at) / 0.5
          ctx.globalAlpha = 1 - k
          circle(ctx, X + beside(me.burst.x, me.pan), Y + 34, 20 + k * 40)
          ctx.fillStyle = C.yellow
          ctx.fill()
          ctx.globalAlpha = 1
        }
      })
      seg(ctx, mid.x - EYE, mid.y, mid.x - 12, mid.y, 'rgba(36,33,59,0.55)', 2)
      seg(ctx, mid.x + 12, mid.y, mid.x + EYE, mid.y, 'rgba(36,33,59,0.55)', 2)
      seg(ctx, mid.x, mid.y - EYE, mid.x, mid.y + EYE, 'rgba(36,33,59,0.55)', 2)
      ctx.restore()
      if (Math.abs(near) > EYE) {
        const q = this.sp(this.W / 2 + Math.sign(near) * 168, this.eyeY, pl)
        label(ctx, near > 0 ? '▶' : '◀', q.x, q.y, 26, { angle: a, fill: C.yellow })
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Ships ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}

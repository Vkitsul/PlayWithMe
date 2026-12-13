// Reel It In: go round and round on the reel to bring the fish in. When it fights, stop: the line gets tighter and tighter, and when it
// snaps the fish is off again a good way. Both fish fight at the same times. First to land three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, FAR = 100
const HUB = { x: 189, y: 152 }, R = 60

/** When the fish fights: starts and ends, one after another, for two minutes. */
export function fights(random = Math.random) {
  const out = []
  for (let t = 1.6 + random(); t < 150;) { const end = t + 0.9 + random() * 1.1; out.push([t, end]); t = end + 1.4 + random() * 2 }
  return out
}

/** One moment: `w` is how fast the reel turns, 0 to 1. Gives true when the line snaps. */
export function pull(me, w, fight, dt) {
  me.far = Math.min(FAR, me.far + (fight ? 5 * (1 - w) : 0) * dt - 15 * w * dt)
  me.tight = Math.max(0, me.tight + (w * (fight ? 1.6 : 0.4) + (fight ? 0.2 : 0) - 0.5) * dt)
  return me.tight >= 1
}

export class ReelIn extends Scene {
  get hint() { return 'Turn the reel round and round · when the fish fights, stop, or the line snaps · first to land three' }

  build() {
    this.t = 0
    this.all = fights()
    this.p = PLAYERS.map(() => ({ far: FAR, tight: 0, w: 0, turn: 0, spin: 0, id: null, a: 0, n: 0, rest: 0 }))
  }

  get fight() { return this.all.some(([a, b]) => this.t > a && this.t < b) }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (this.live && !this.over && me.id === null) Object.assign(me, { id, a: Math.atan2(l.y - HUB.y, l.x - HUB.x) })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id) return
    const a = Math.atan2(l.y - HUB.y, l.x - HUB.x), d = Math.atan2(Math.sin(a - me.a), Math.cos(a - me.a))
    me.a = a
    // Rubbing over the hub itself is not turning.
    if (Math.hypot(l.x - HUB.x, l.y - HUB.y) < 18) return
    me.turn += Math.abs(d)
    me.spin += d
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    this.t += dt
    const was = this.fought
    this.fought = this.fight
    if (this.fought && !was) { sfx('splash'); buzz(15) }
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // Two rounds a second is full speed.
      me.w += (Math.min(1, me.turn / dt / 12) - me.w) * Math.min(1, dt * 9)
      me.turn = 0
      if (this.time < me.rest) { me.w = 0; continue }
      if (pull(me, me.w, this.fought, dt)) {
        Object.assign(me, { tight: 0, far: Math.min(FAR, me.far + 35), rest: this.time + 1.2, w: 0 })
        sfx('thud')
        buzz(40)
        this.pop('Snap!', { players: [pl], size: 38, color: '#FF8A7A', hold: 0.4 })
      } else if (me.far <= 0) {
        me.n++
        sfx('cheer')
        if (me.n === GOAL) return this.finish(pl)
        this.pop('Got it!', { players: [pl], size: 38, color: PLAYER_COLOR[pl], hold: 0.3 })
        Object.assign(me, { far: FAR, tight: 0, rest: this.time + 0.8 })
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(x, y, pl), h = at(HUB.x, HUB.y), t = at(this.W / 2, 30), fight = this.fought && !this.over && this.time >= me.rest
      const shake = fight ? Math.sin(this.time * 40) * 6 : 0, f = at(this.W / 2 + shake, 250 + me.far * 1.15), tip = at(this.W / 2, HUB.y + R)
      if (this.time >= me.rest) seg(ctx, tip.x, tip.y, f.x, f.y, me.tight > 0.65 ? '#FF5A5A' : C.white, 3)
      // The fish, head to the reel.
      const up = pl ? -1 : 1
      disc(ctx, f.x, f.y, 19, fight ? '#FF8A5C' : '#6CC3F0', 4, false)
      ctx.beginPath()
      ctx.moveTo(f.x, f.y - up * 14)
      ctx.lineTo(f.x - 15, f.y - up * 35)
      ctx.lineTo(f.x + 15, f.y - up * 35)
      ctx.closePath()
      ctx.fillStyle = fight ? '#FF8A5C' : '#6CC3F0'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const k of [-1, 1]) { disc(ctx, f.x + k * 8, f.y + up * 6, 5, C.white, 2, false); disc(ctx, f.x + k * 8, f.y + up * 7, 2, C.ink, 0, false) }
      // The reel with its handle.
      disc(ctx, h.x, h.y, R, '#8A7BB8', 6)
      disc(ctx, h.x, h.y, R * 0.6, '#FFE3A6', 4, false)
      const k = at(HUB.x + Math.cos(me.spin) * R * 0.78, HUB.y + Math.sin(me.spin) * R * 0.78)
      seg(ctx, h.x, h.y, k.x, k.y, C.ink, 9)
      disc(ctx, k.x, k.y, 13, PLAYER_COLOR[pl], 4)
      // How tight the line is.
      const b = at(this.W / 2, 62)
      box(ctx, b.x - 100, b.y - 9, 200, 18, '#E6DFF2', { stroke: C.ink, line: 4, r: 9 })
      const w = Math.min(194, 194 * me.tight)
      if (w > 4) box(ctx, pl ? b.x + 97 - w : b.x - 97, b.y - 6, w, 12, me.tight > 0.65 ? '#FF5A5A' : '#FFC93D', { r: 6 })
      const c = at(this.W / 2, 232)
      if (this.live) label(ctx, this.time < me.rest ? '' : fight ? 'It fights! Stop!' : 'Reel!', c.x, c.y, 21, { angle: a, fill: fight ? '#FF8A7A' : C.yellow })
      label(ctx, `Fish ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}

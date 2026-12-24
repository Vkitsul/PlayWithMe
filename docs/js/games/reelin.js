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

  /** The fish seen from above, its nose to the player; its whole body snakes, wildly when it fights. */
  fish(ctx, x, y, fight) {
    const col = fight ? '#FF8A5C' : '#6CC3F0', pace = fight ? 22 : 7, wide = fight ? 12 : 6, bend = k => Math.sin(this.time * pace - k * 0.9) * wide * k * 0.32
    ctx.save()
    ctx.translate(x, y)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(bend(3), -26)
    ctx.quadraticCurveTo(bend(4) - 6, -36, bend(4.6) - 17, -48)
    ctx.lineTo(bend(4.2), -40)
    ctx.lineTo(bend(4.6) + 17, -48)
    ctx.quadraticCurveTo(bend(4) + 6, -36, bend(3), -26)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 17 + bend(1), -2, 11, 5.5, s * (0.7 + Math.sin(this.time * pace) * 0.25), 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    ctx.beginPath()
    ctx.moveTo(0, 24)
    ctx.bezierCurveTo(20, 18, 20 + bend(1), -12, bend(3), -30)
    ctx.bezierCurveTo(-20 + bend(1), -12, -20, 18, 0, 24)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.arc(bend(k + 0.6), -2 - k * 8, 7 - k, 0.3, Math.PI - 0.3); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(36,33,59,0.3)'; ctx.stroke() }
    for (const s of [-1, 1]) { disc(ctx, s * 9, 10, 5, C.white, 2, false); disc(ctx, s * 9, 12, 2.2, C.ink, 0, false) }
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(x, y, pl), h = at(HUB.x, HUB.y), t = at(this.W / 2, 30), fight = this.fought && !this.over && this.time >= me.rest
      const shake = fight ? Math.sin(this.time * 40) * 6 : 0, on = this.time >= me.rest
      this.facing(ctx, this.W / 2, 0, pl, () => {
        const fx = shake + (fight ? Math.sin(this.time * 5) * 26 : Math.sin(this.time * 1.6) * 9), fy = -(250 + me.far * 1.15), bend = me.tight * 46 + (fight ? Math.sin(this.time * 34) * 3 : 0), tx = -18 - bend, ty = -(HUB.y + R + 34) + bend * 0.35
        // Rings spread from where the line goes in; foam when it fights.
        for (const u0 of [0, 0.5]) { const u = (this.time * (fight ? 1.6 : 0.7) + u0) % 1; ctx.beginPath(); ctx.ellipse(fx, fy, 20 + u * 34, 10 + u * 17, 0, 0, Math.PI * 2); ctx.lineWidth = 3 * (1 - u) + 0.5; ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; ctx.stroke() }
        // The line hangs slack in a bow and straightens as it tightens.
        if (on) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + fx) / 2 + 34 * (1 - Math.min(1, me.tight * 1.6)), (ty + fy) / 2, fx, fy + 24); ctx.lineWidth = 3; ctx.strokeStyle = me.tight > 0.65 ? '#FF5A5A' : C.white; ctx.stroke() }
        if (on) this.fish(ctx, fx, fy, fight)
        // The rod bends with the pull.
        for (const [w, col] of [[11, C.ink], [6, '#C9803F']]) { ctx.beginPath(); ctx.moveTo(0, -HUB.y); ctx.quadraticCurveTo(4, -(HUB.y + R + 6), tx, ty); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke() }
        disc(ctx, tx, ty, 5, '#E3E5EF', 2.5, false)
      })
      // The reel with its handle.
      disc(ctx, h.x, h.y, R, '#8A7BB8', 6)
      // Line wound on the drum, holes that turn with it.
      for (let q = 0; q < 6; q++) { const u = me.spin + q * 1.047, p = at(HUB.x + Math.cos(u) * R * 0.8, HUB.y + Math.sin(u) * R * 0.8); disc(ctx, p.x, p.y, 5.5, '#5F5290', 2.5, false) }
      disc(ctx, h.x, h.y, R * 0.6, '#FFE3A6', 4, false)
      for (const r of [0.5, 0.4, 0.3]) { ctx.beginPath(); ctx.arc(h.x, h.y, R * r, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(160,110,50,0.45)'; ctx.stroke() }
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

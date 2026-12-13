// Sock Pairs: it rains socks. Catch one, and then only the other one like it: anything else and you drop both. Follow with your
// basket, or get out of the way. The same rain for both. First to ten pairs.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 10
const KINDS = ['#FF6B81', '#FFC93D', '#4FB4FF', '#5CCB6F'], TOP = 396, LOW = 112, REACH = 36

/** The rain: when, where and which sock falls. */
export function rain(n, random = Math.random) {
  const all = []
  for (let i = 0, t = 0.3; i < n; i++) {
    t += Math.max(0.34, 0.62 - i * 0.003)
    all.push({ t, x: 36 + random() * 306, k: Math.floor(random() * KINDS.length) })
  }
  return all
}

export class SockPairs extends Scene {
  get hint() { return 'Slide your basket · catch a sock, then the same one again · any other and you drop both · first to ten pairs' }

  build() {
    this.t = 0
    this.all = rain(600)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, to: this.W / 2, hold: null, pairs: 0, got: new Set(), id: null, note: null, at: -9 }))
  }

  fall(o) { return TOP - (this.t - o.t) * (125 + Math.min(70, o.t * 1.5)) }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].to = Math.max(36, Math.min(this.W - 36, this.lp(x, y, pl).x)) }

  tick(dt) {
    this.t += dt
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.x += Math.max(-520 * dt, Math.min(520 * dt, me.to - me.x))
      this.all.forEach((o, i) => {
        const y = this.fall(o)
        if (this.over || o.t > this.t || me.got.has(i) || y > LOW || y < LOW - 24 || Math.abs(o.x - me.x) > REACH) return
        me.got.add(i)
        me.at = this.time
        if (me.hold === null) return (me.hold = o.k, me.note = null, sfx('tap'))
        const good = me.hold === o.k
        me.hold = null
        me.note = good ? 'A pair!' : 'Dropped!'
        sfx(good ? 'pop' : 'splat')
        buzz(good ? 8 : 25)
        if (good && ++me.pairs === GOAL) this.finish(pl)
      })
    }
  }

  sock(ctx, x, y, k, a, size = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(size, size)
    ctx.beginPath()
    ctx.moveTo(-9, -20)
    ctx.lineTo(8, -20)
    ctx.lineTo(8, 4)
    ctx.quadraticCurveTo(24, 6, 22, 15)
    ctx.quadraticCurveTo(20, 20, 10, 20)
    ctx.lineTo(0, 20)
    ctx.quadraticCurveTo(-11, 18, -9, 4)
    ctx.closePath()
    ctx.fillStyle = KINDS[k]
    ctx.fill()
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    // Each kind has its own pattern as well as its colour.
    ctx.fillStyle = C.white
    if (k === 0) for (const v of [-13, -4]) ctx.fillRect(-7, v, 13, 4)
    if (k === 1) for (const [u, v] of [[-3, -12], [3, -3], [-2, 7]]) { ctx.beginPath(); ctx.arc(u, v, 2.8, 0, 7); ctx.fill() }
    if (k === 2) ctx.fillRect(-7, -18, 13, 7)
    if (k === 3) for (const u of [-5, 1]) ctx.fillRect(u, -18, 3, 20)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 30, pl), b = this.sp(me.x, 86, pl)
      this.all.forEach((o, i) => {
        const y = this.fall(o)
        if (o.t > this.t || me.got.has(i) || y < 60) return
        const p = this.sp(o.x, y, pl)
        this.sock(ctx, p.x, p.y, o.k, a + Math.sin(this.t * 2 + i) * 0.25)
      })
      if (me.hold !== null) { const s = this.sp(me.x, 112, pl); this.sock(ctx, s.x, s.y, me.hold, a) }
      box(ctx, b.x - 36, b.y - 19, 72, 38, '#C98A4B', { stroke: C.ink, line: 5, r: 12 })
      disc(ctx, b.x, b.y, 11, PLAYER_COLOR[pl], 4, false)
      if (me.note && this.time - me.at < 0.7) { const n = this.sp(me.x, 158, pl); label(ctx, me.note, n.x, n.y, 21, { angle: a, fill: C.yellow }) }
      label(ctx, `${me.pairs} of ${GOAL} pairs · them ${this.p[1 - pl].pairs}`, t.x, t.y, 18, { angle: a })
    }
  }
}

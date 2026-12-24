// Wheelie: hold to pull the front wheel up, let go to let it drop. Metres only count while the front wheel is up, and
// count for more the higher it is; bumps in the road kick it. // pull too far and you tip over and lose a second getting back on. Most metres in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 30, UP = 0.12, TIP = 1.35, SPEED = 9
const PULL = 7, FALL = 5.5, DAMP = 1.2, DOWN = 1

/** One step of the bike's angle a and spin v (radians, per second). */
export function lean(a, v, pulling, dt) {
  v += ((pulling ? PULL : 0) - FALL * Math.cos(a) - DAMP * v) * dt
  a += v * dt
  if (a <= 0) return { a: 0, v: Math.max(0, v) }
  return { a, v }
}

export class Wheelie extends Scene {
  get hint() { return 'Hold to pull the front wheel up · the higher, the more metres · too far and you tip over' }

  build() {
    this.left = TIME
    this.bike = PLAYERS.map(() => ({ a: 0, v: 0, hold: null, metres: 0, down: 0, dist: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    // An evening sky over the dunes.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const g = ctx.createLinearGradient(0, -this.H, 0, -this.H * 0.3)
      g.addColorStop(0, '#8E7BD8')
      g.addColorStop(1, '#FFD59A')
      ctx.fillStyle = g
      ctx.fillRect(-60, -this.H, this.W + 120, this.H * 0.72)
      disc(ctx, 74, -this.H * 0.68, 26, '#FFF0B8', 0, false)
    })
  }

  touchDown(id, x, y, pl) { this.bike[pl].hold = id }
  touchUp(id) { for (const me of this.bike) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.bike[pl]
      if (this.time < me.down) continue
      Object.assign(me, lean(me.a, me.v, me.hold !== null, dt))
      const was = me.dist
      me.dist += SPEED * dt
      // A bump throws the front wheel up a little.
      if (Math.floor(me.dist / 20) > Math.floor(was / 20)) {
        me.v += 0.9
        sfx('tap')
      }
      if (me.a > UP) {
        me.metres += SPEED * (0.7 + me.a * 0.8) * dt
        if (Math.random() < dt * 14) { const p = this.sp(this.W * 0.36 - 14, this.H * 0.3 + 6, pl); this.puff(p.x, p.y, '#F6D9AE', 6, 2) }
      }
      if (me.a > TIP) {
        Object.assign(me, { a: 0, v: 0, down: this.time + DOWN })
        sfx('splat')
        buzz(40)
        this.pop('Tipped!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3, at: { x: this.W * 0.4, y: this.H * 0.8 } })
      }
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.bike.map(me => Math.floor(me.metres))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  /** Height of the road at metre m: gentle waves with a sharp little bump every twenty metres. */
  road(m) { const u = m % 20; return Math.sin(m * 0.35) * 5 + (u < 1.6 ? Math.sin((u / 1.6) * Math.PI) * 7 : 0) }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.bike[pl], M = 26, x0 = this.W * 0.36, base = -this.H * 0.3, r = 25, len = 78, at = x => base - this.road(me.dist + (x - x0) / M)
      // Dunes far and near slide past, then cacti and the road itself.
      for (const [slow, high, wave, col] of [[0.15, 74, 90, '#F2A65E'], [0.4, 40, 55, '#E58E4A']]) {
        ctx.beginPath()
        ctx.moveTo(-10, base + 40)
        for (let x = -10; x <= this.W + 10; x += 9) ctx.lineTo(x, base - high - Math.sin((x + me.dist * M * slow) / wave) * high * 0.4)
        ctx.lineTo(this.W + 10, base + 40)
        ctx.fillStyle = col
        ctx.fill()
      }
      for (let k = Math.floor((me.dist * M * 0.7 - 60) / 150); k * 150 - me.dist * M * 0.7 < this.W + 40; k++) {
        const x = k * 150 - me.dist * M * 0.7 + 30
        for (const [w, col] of [[17, C.ink], [10, '#4CB25C']]) { seg(ctx, x, base - 2, x, base - 48, col, w); seg(ctx, x, base - 18, x + 17, base - 24, col, w * 0.8); seg(ctx, x + 17, base - 24, x + 17, base - 38, col, w * 0.8) }
      }
      ctx.beginPath()
      ctx.moveTo(-20, base + 62)
      for (let x = -20; x <= this.W + 20; x += 5) ctx.lineTo(x, at(x))
      ctx.lineTo(this.W + 20, base + 62)
      ctx.closePath()
      ctx.fillStyle = '#7A6A8E'
      ctx.fill()
      ctx.lineWidth = 4.5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (let k = Math.floor(me.dist / 2.5) - 6; (k * 2.5 - me.dist) * M < this.W; k++) { const x = x0 + (k * 2.5 - me.dist) * M; seg(ctx, x, base + 32, x + 28, base + 32, '#FFE48A', 5) }
      for (let k = Math.ceil((me.dist - 6) / 10) * 10; x0 + (k - me.dist) * M < this.W + 30; k += 10) { const x = x0 + (k - me.dist) * M; seg(ctx, x, at(x), x, at(x) - 30, C.ink, 4); box(ctx, x - 17, at(x) - 48, 34, 20, C.cream, { stroke: C.ink, line: 3, r: 4 }); label(ctx, String(k), x, at(x) - 37, 13, { fill: C.ink, outline: null, plate: false }) }
      // The bike turns round its back wheel; a crash sends it over backwards.
      const down = Math.max(0, me.down - this.time) / DOWN, a = down ? TIP + (1 - down) * 1.2 * Math.sin(Math.min(1, (1 - down) * 2) * Math.PI) : me.a
      const slope = Math.atan2(at(x0) - at(x0 + len), len) * (1 - Math.min(1, me.a * 3))
      ctx.save()
      ctx.translate(x0, at(x0) - r + (down ? -Math.sin((1 - down) * Math.PI) * 34 : 0))
      ctx.rotate(-a - slope)
      const wheel = (x, y) => {
        disc(ctx, x, y, r, '#3A3550', 4, false)
        disc(ctx, x, y, r - 7, '#F7E8CF', 0, false)
        for (let k = 0; k < 6; k++) { const t = me.dist * M / r + k * 1.047; seg(ctx, x, y, x + Math.cos(t) * (r - 7), y + Math.sin(t) * (r - 7), '#A79BB8', 2.5) }
        disc(ctx, x, y, 5, PLAYER_COLOR[pl], 2.5, false)
      }
      wheel(0, 0)
      wheel(len, 0)
      for (const [w, col] of [[11, C.ink], [6, PLAYER_COLOR[pl]]]) for (const [x1, y1, x2, y2] of [[0, 0, 32, 4], [0, 0, 24, -27], [32, 4, 24, -27], [32, 4, 62, -31], [24, -27, 62, -31], [len, 0, 60, -44]]) seg(ctx, x1, y1, x2, y2, col, w)
      for (const [w, col] of [[9, C.ink], [4, C.white]]) seg(ctx, 60, -44, 50, -50, col, w)
      box(ctx, 10, -35, 25, 9, '#3A3550', { stroke: C.ink, line: 3, r: 5 })
      const push = me.dist * 5
      for (const s of [0, Math.PI]) { const px = 32 + Math.cos(push + s) * 9, py = 4 + Math.sin(push + s) * 9; seg(ctx, 24, -38, px, py, C.ink, 8); seg(ctx, 24, -38, px, py, C.white, 3.5) }
      for (const [w, col] of [[9, C.ink], [5, PLAYER_COLOR[pl]]]) seg(ctx, 30, -52, 52, -49, col, w)
      blob(ctx, 20, -58, 20, PLAYER_COLOR[pl], { mood: down ? 'sad' : me.a > 1 ? 'wow' : 'happy' })
      // A helmet.
      ctx.beginPath()
      ctx.arc(20, -63, 20, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.restore()
      // How high the wheel is: green counts, red is where it tips.
      for (const [from, to, col] of [[0, UP, '#B9B3C9'], [UP, 1, '#7CD36B'], [1, 1.2, C.yellow], [1.2, TIP, '#FF5A6B']]) { ctx.beginPath(); ctx.arc(this.W - 66, -this.H + 88, 46, -to, -from); ctx.lineWidth = 11; ctx.lineCap = 'butt'; ctx.strokeStyle = col; ctx.stroke() }
      seg(ctx, this.W - 66, -this.H + 88, this.W - 66 + Math.cos(a) * 44, -this.H + 88 - Math.sin(Math.min(a, 1.5)) * 44, C.ink, 5)
      label(ctx, `${Math.floor(me.metres)} m · them ${Math.floor(this.bike[1 - pl].metres)} m`, this.W / 2, -44, 20)
    })
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}

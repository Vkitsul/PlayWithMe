// Photo Safari: animals run past. Drag to move your camera, whose frame floats above your finger, and let go to take
// the picture. The nearer an animal is to the middle of the frame, the more it scores, and golden ones count double.
// Each animal counts once. Eight pictures each; both of you see the same animals.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const FILM = 8, TIME = 45, FRAME = 46, LIFT = 75
const FUR = ['#E9A23B', '#B57A4A', '#9AA6B2', '#F2C88E']

/** The animals of a whole game: when each sets off, its height, speed (either way), size of hop and fur. */
export function herd(random = Math.random) {
  const list = []
  for (let t = 0.3; t < TIME; t += 0.7 + random() * 0.8) list.push({ id: list.length, t, y: 130 + random() * 220, v: (80 + random() * 130) * (random() < 0.5 ? 1 : -1), hop: random() * 26, gold: random() < 0.15, fur: FUR[Math.floor(random() * FUR.length)] })
  return list
}

export function animalAt(b, now, W) {
  const x = b.v > 0 ? -20 + b.v * (now - b.t) : W + 20 + b.v * (now - b.t)
  return now < b.t || x < -30 || x > W + 30 ? null : { x, y: b.y + Math.abs(Math.sin((now - b.t) * 5)) * b.hop }
}

/** Points for an animal `d` px from the middle of the frame: 10 dead centre down to 1 at the edge, 0 outside. */
export const points = (d, gold) => (d > FRAME ? 0 : Math.max(1, Math.round(10 * (1 - d / FRAME))) * (gold ? 2 : 1))

export class PhotoSafari extends Scene {
  get hint() { return 'Drag to aim, let go to take the picture · an animal dead centre scores 10, golden ones double' }

  build() {
    this.herd = herd()
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ score: 0, film: FILM, id: null, at: null, shot: new Set(), flash: -9, print: null }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  /** The middle of the frame for a finger at (x, y). */
  aim(x, y, pl) {
    const l = this.lp(x, y, pl)
    return { x: l.x, y: Math.min(this.H - 30, l.y + LIFT) }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null && me.film) Object.assign(me, { id, at: this.aim(x, y, pl) })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.at = this.aim(x, y, pl)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over) return
    me.film--
    me.flash = this.time
    let best = null
    for (const b of this.herd) {
      const q = !me.shot.has(b.id) && animalAt(b, this.time - this.t0, this.W), got = q ? points(Math.hypot(q.x - me.at.x, q.y - me.at.y), b.gold) : 0
      if (got > (best?.got ?? 0)) best = { b, got }
    }
    sfx(best ? 'pop' : 'tick')
    buzz(8)
    if (best) {
      me.shot.add(best.b.id)
      me.score += best.got
      me.print = { fur: best.b.gold ? '#FFD84A' : best.b.fur, got: best.got, t: this.time }
    }
    this.pop(best ? `+${best.got}` : 'Nothing!', { players: [pl], size: 30, color: best ? PLAYER_COLOR[pl] : '#FFB3BB', hold: 0.3 })
    if (this.p.every(p => !p.film)) this.after(0.8, () => this.count())
  }

  count() {
    const [a, b] = this.p.map(p => p.score)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  tick() {
    if (this.time - this.t0 >= TIME) this.count()
  }

  draw(ctx) {
    const now = this.time - this.t0
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      if (this.live || this.over) for (const b of this.herd) {
        const q = animalAt(b, now, this.W)
        if (!q) continue
        const fur = b.gold ? '#FFD84A' : b.fur
        if (me.shot.has(b.id)) ctx.globalAlpha = 0.35
        const on = animalAt(b, now + 0.05, this.W), dir = on && on.x < q.x ? -1 : 1, step = Math.sin(now * 14 + b.id) * 5
        // Its shadow stays on the ground, and dust hangs behind it.
        this.facing(ctx, q.x, b.y, pl, () => {
          for (let k = 1; k < 4; k++) { const u = (now * 3 + k / 3) % 1; disc(ctx, -dir * (24 + u * 34), 20 - u * 9, 4 + u * 7, `rgba(240,222,180,${0.4 * (1 - u)})`, 0, false) }
          ctx.beginPath()
          ctx.ellipse(0, 24, 27 - (q.y - b.y) * 0.3, 6, 0, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(24,40,20,0.25)'
          ctx.fill()
        })
        this.facing(ctx, q.x, q.y + Math.abs(step) * 0.5, pl, () => {
          ctx.rotate(-Math.cos((now - b.t) * 5) * Math.sign(Math.sin((now - b.t) * 5)) * dir * Math.min(0.3, b.hop * 0.012))
          // Running sideways: tail, body and legs, then the face on the side it goes to.
          ctx.scale(dir, 1)
          seg(ctx, -22, -2, -34, -10 + step, C.ink, 8)
          seg(ctx, -22, -2, -34, -10 + step, fur, 3.5)
          for (const [x, s] of [[-16, step], [-8, -step], [4, step], [12, -step]]) {
            seg(ctx, x, 8, x + s, 20, C.ink, 9)
            seg(ctx, x, 8, x + s, 19, fur, 4.5)
          }
          box(ctx, -25, -11, 42, 22, fur, { stroke: C.ink, line: 3, r: 11 })
          const ear = b.id % 3
          for (const k of [-1, 1]) {
            if (ear === 0) box(ctx, 14 + k * 7 - 3.5, -33, 7, 17, fur, { stroke: C.ink, line: 3, r: 4 })
            else disc(ctx, 14 + k * (ear === 1 ? 11 : 9), -18, ear === 1 ? 6.5 : 4.5, fur, 3, false)
          }
          if (b.gold) for (const x of [-16, -4]) disc(ctx, x, -1, 3, '#F0A020', 0, false)
          blob(ctx, 14, -5, 14, fur, { mood: 'happy' })
        })
        ctx.globalAlpha = 1
      }
      const since = this.time - me.flash
      if (me.at && (me.id !== null || since < 0.25)) {
        const p = this.sp(me.at.x, me.at.y, pl)
        if (me.id === null) {
          ctx.globalAlpha = 1 - since / 0.25
          disc(ctx, p.x, p.y, FRAME, C.white, 0, false)
          ctx.globalAlpha = 1
        }
        for (const [w, c] of [[8, C.ink], [4, C.white]]) {
          ctx.lineWidth = w
          ctx.strokeStyle = c
          ctx.beginPath()
          ctx.roundRect(p.x - FRAME, p.y - FRAME, FRAME * 2, FRAME * 2, 10)
          ctx.moveTo(p.x - 7, p.y)
          ctx.lineTo(p.x + 7, p.y)
          ctx.moveTo(p.x, p.y - 7)
          ctx.lineTo(p.x, p.y + 7)
          ctx.stroke()
        }
      }
      // The picture drops out of the camera and swings to rest.
      const age = me.print ? this.time - me.print.t : 9
      if (age < 1.8) this.facing(ctx, 52, 74, pl, () => {
        ctx.globalAlpha = Math.min(1, (1.8 - age) * 4)
        ctx.translate(0, -70 * Math.exp(-age * 9))
        ctx.rotate(-0.12 + Math.sin(age * 13) * 0.35 * Math.exp(-age * 4))
        box(ctx, -27, -32, 54, 64, C.white, { stroke: C.ink, line: 3.5, r: 4 })
        box(ctx, -21, -26, 42, 38, '#8FD08A', { r: 2 })
        blob(ctx, 0, -5, 14, me.print.fur)
        label(ctx, `+${me.print.got}`, 0, 21, 13, { fill: C.ink, outline: null, plate: false })
        ctx.globalAlpha = 1
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Film ${me.film} · you ${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(Math.max(0, TIME - Math.max(0, now)))} s`, t.x, t.y, 16, { angle: a })
    }
  }
}

// Wobbly Waiter: carry trays from the kitchen to the table. Slide your finger and the waiter follows; the glasses
// lean back when you speed up and forward when you brake, and too much of either spills the lot. Walking back
// empty-handed you may run. First to five trays.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner, seg } from '../draw.js'

export const GOAL = 5, EDGE = 46, SPILL = 0.45, OOPS = 0.8
const FOLLOW = 45, BRAKE = 13, LEAN = 0.02, SPRING = 36, CALM = 3.2

/** One small step of a waiter heading for `to`: it speeds up and brakes smoothly, and the glasses lean against it. */
export function walk(me, to, dt) {
  const ax = FOLLOW * (to - me.x) - BRAKE * me.v
  me.v += ax * dt
  me.x += me.v * dt
  me.lv += (-SPRING * me.lean - CALM * me.lv - ax * LEAN) * dt
  me.lean += me.lv * dt
}

export class WobblyWaiter extends Scene {
  get hint() { return 'Slide the tray across without jerking · lean too far and it all spills · first to five' }

  build() { this.p = PLAYERS.map(() => ({ x: EDGE, v: 0, to: EDGE, lean: 0, lv: 0, id: null, grip: 0, tray: true, score: 0, oops: -9 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'kitchen')
    for (const pl of PLAYERS) {
      for (const [x, text, c] of [[EDGE, 'Kitchen', '#FFE2A8'], [this.W - EDGE, 'Table', '#F6B8C4']]) {
        const p = this.sp(x, 118, pl), t = this.sp(x, 78, pl)
        this.facing(ctx, x, 118, pl, () => {
          if (x === EDGE) {
            // The hatch to the kitchen, under an awning.
            box(ctx, -40, -22, 80, 44, c, { stroke: C.ink, line: 4, r: 8 })
            box(ctx, -30, -6, 60, 22, '#5B4A44', { stroke: C.ink, line: 3, r: 5 })
            for (let k = 0; k < 5; k++) box(ctx, -42 + k * 16.8, -30, 16.8, 18, k % 2 ? C.white : C.red, { stroke: C.ink, line: 2.5, r: 5 })
          } else {
            // A table laid for guests.
            for (const side of [-1, 1]) box(ctx, side * 26 - 5, 4, 10, 24, '#8A5230', { stroke: C.ink, line: 3, r: 3 })
            box(ctx, -40, -14, 80, 24, c, { stroke: C.ink, line: 4, r: 8 })
            for (let k = 0; k < 4; k++) disc(ctx, -30 + k * 20, 10, 7, c, 2.5, false)
            box(ctx, -5, -30, 10, 16, '#BFE6FF', { stroke: C.ink, line: 2.5, r: 3 })
            disc(ctx, 0, -34, 6, '#FF7FA8', 2.5, false)
          }
        })
        label(ctx, text, t.x, t.y, 15, { angle: this.angle(pl) })
      }
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    // The waiter moves as far as the finger does, wherever it was put down.
    Object.assign(me, { id, grip: me.to - this.lp(x, y, pl).x })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.to = Math.max(EDGE, Math.min(this.W - EDGE, this.lp(x, y, pl).x + me.grip))
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time - me.oops < OOPS) continue
      for (let k = 0; k < 4; k++) walk(me, me.to, dt / 4)
      if (!me.tray) {
        Object.assign(me, { lean: 0, lv: 0 })
        if (me.x < EDGE + 14) {
          me.tray = true
          sfx('tap')
        }
        continue
      }
      if (Math.abs(me.lean) > SPILL) {
        const p = this.sp(me.x, 230, pl)
        Object.assign(me, { tray: false, oops: this.time, v: 0 })
        this.puff(p.x, p.y, '#7ED0F5', 14, 12)
        this.pop('Spilled!', { players: [pl], size: 32, color: '#FFB3BB', hold: 0.3 })
        sfx('splash')
        buzz(30)
      } else if (me.x > this.W - EDGE - 14 && Math.abs(me.v) < 40) {
        me.tray = false
        me.score++
        sfx('pop')
        this.pop('Served!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.2 })
        if (me.score >= GOAL) return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), p = this.sp(me.x, 190, pl)
      // The guest waiting at the table claps when a tray comes.
      this.facing(ctx, this.W - EDGE - 60, 112, pl, () => {
        const near = me.tray && me.x > this.W - 130
        blob(ctx, 0, near ? -Math.abs(Math.sin(this.time * 10)) * 5 : 0, 17, ['#FFB84D', '#7BD88F', '#C79BFF', '#FF9EC4', '#7ED0F5'][me.score % 5], { mood: near ? 'happy' : this.time - me.oops < OOPS ? 'sad' : 'wow', look: { x: me.x - this.W + EDGE, y: -80 } })
      })
      runner(ctx, p.x, p.y, 23, PLAYER_COLOR[pl], { angle: a, stride: me.x * 0.09, mood: this.time - me.oops < OOPS ? 'sad' : me.tray && Math.abs(me.lean) > SPILL * 0.6 ? 'wow' : 'happy' })
      this.facing(ctx, me.x, 190, pl, () => {
        // A bow tie, and broken glass after a spill.
        for (const side of [-1, 1]) { ctx.beginPath(); for (const [x, y] of [[0, 20], [side * 10, 14], [side * 10, 26]]) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill() }
        const u = (this.time - me.oops) / OOPS
        if (u < 1) for (let k = 0; k < 9; k++) disc(ctx, (k - 4) * 14 * (0.4 + u), -50 - 46 * u + 140 * u * u + (k % 3) * 6, 4.5, ['#FFC93D', '#7BD88F', '#BFE6FF'][k % 3], 2, false)
      })
      if (me.tray) {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        ctx.translate(0, -34)
        box(ctx, -38, 0, 76, 8, '#C9D2DE', { stroke: C.ink, line: 3, r: 4 })
        // Each glass leans about its foot; they turn red as they near the point of no return.
        const near = Math.min(1, Math.abs(me.lean) / SPILL)
        ;[-24, 0, 24].forEach((x, i) => {
          ctx.save()
          ctx.translate(x, 0)
          ctx.rotate(me.lean)
          box(ctx, -8.5, -44, 17, 42, 'rgba(235,247,255,0.85)', { stroke: C.ink, line: 3, r: 4 })
          // The drink stays level while its glass tips, and swings a little past it.
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(-6.5, -42, 13, 38, 3)
          ctx.clip()
          ctx.translate(0, -31)
          ctx.rotate(-me.lean * 1.25 + Math.sin(this.time * 11 + i) * 0.07 * (0.3 + near))
          ctx.fillStyle = near > 0.7 ? C.red : ['#FFC93D', '#7BD88F', '#FF9EC4'][i]
          ctx.fillRect(-30, 0, 60, 60)
          ctx.fillStyle = 'rgba(255,255,255,0.6)'
          ctx.fillRect(-30, 0, 60, 3)
          ctx.restore()
          if (near > 0.75 && Math.random() < 0.2) { const q = this.sp(me.x + x + Math.sin(me.lean) * 46, 190 + 34 + 42, pl); this.puff(q.x, q.y, '#BFE6FF', 5, 1) }
          seg(ctx, 2, -20, 9, -56, C.ink, 5)
          seg(ctx, 2, -20, 9, -56, C.white, 2.5)
          ctx.restore()
        })
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Trays ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}

// Rodeo: pull back and let go to throw your lasso into the pen. Every calf inside the loop when it lands is yours;
// the golden calf counts twice. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, seg } from '../draw.js'
import { View3D, Pieces, blob } from '../three-kit.js'

const GOAL = 7, CALVES = 5, LOOP = 36, FLY = 0.45, RELOAD = 0.9, MAN_Y = 54, R = 17
const COATS = ['#F6E7CF', '#C98A55', '#8A5A3B', '#F6E7CF', '#E8C9A0']

export class Rodeo extends Scene {
  get hint() { return 'Pull back and let go to throw your lasso · gold calf counts twice' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.pen = { x: this.field.x + 16, y: this.midY - (this.H - 120), w: this.W - 32, h: 2 * (this.H - 120) }
    this.calves = Array.from({ length: CALVES }, (_, i) => this.calf(i === 0))
    this.ropes = PLAYERS.map(() => ({ id: null, from: null, aim: null, reload: 0 }))
    this.throws = []
  }

  calf(gold) {
    const p = this.pen, a = Math.random() * Math.PI * 2, v = gold ? 105 : 45 + Math.random() * 30
    return { x: p.x + R + Math.random() * (p.w - 2 * R), y: this.midY + (Math.random() - 0.5) * p.h * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v, gold, coat: COATS[Math.floor(Math.random() * COATS.length)], turn: 1 + Math.random() * 2, born: this.time ?? 0, caught: null }
  }

  man(pl) { return this.sp(this.W / 2, MAN_Y, pl) }

  drawStatic(ctx) {
    this.ground(ctx, 'western')
    const p = this.pen
    box(ctx, p.x - 6, p.y - 6, p.w + 12, p.h + 12, 'rgba(255,240,210,0.35)', { r: 18 })
    for (const y of [p.y - 6, p.y + p.h + 6]) for (const dy of [-6, 6]) seg(ctx, p.x - 6, y + dy, p.x + p.w + 6, y + dy, '#8A5A3B', 6)
    for (let x = p.x - 6; x <= p.x + p.w + 7; x += (p.w + 12) / 8) for (const y of [p.y - 6, p.y + p.h + 6]) box(ctx, x - 5, y - 13, 10, 26, '#A86B42', { stroke: C.ink, line: 3, r: 4 })
  }

  build3D() {
    const v = new View3D(this)
    this.men3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 22, this.angle(pl))))
    this.calves3 = new Pieces(v, coat => blob(coat, R, 0))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.calves3.begin()
    for (const c of this.calves) {
      const grow = Math.min(1, (t - c.born) / 0.3), hop = c.caught ? 6 : Math.abs(Math.sin(t * 9 + c.turn * 5)) * 5
      const m = this.calves3.put(c.gold ? '#FFC93D' : c.coat, c, hop, Math.max(0.01, grow))
      m.rotation.y = Math.atan2(c.vx, c.vy)
    }
    for (const pl of PLAYERS) {
      const me = this.man(pl), r = this.ropes[pl], aim = r.aim ?? this.calves[0]
      v.at(this.men3[pl], me)
      this.men3[pl].look(aim.x - me.x, aim.y - me.y)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const r = this.ropes[pl], me = this.man(pl)
      if (r.aim) {
        ctx.save()
        ctx.setLineDash([6, 10])
        seg(ctx, me.x, me.y, r.aim.x, r.aim.y, 'rgba(255,255,255,0.7)', 4)
        ctx.restore()
        circle(ctx, r.aim.x, r.aim.y, LOOP)
        ctx.lineWidth = 4
        ctx.strokeStyle = r.reload > 0 ? 'rgba(255,255,255,0.35)' : PLAYER_COLOR[pl]
        ctx.stroke()
      } else if (r.reload <= 0) this.loop(ctx, me.x + 26, me.y + this.sv(0, -10, pl).y, 12, t * 9, 1)
    }
    for (const th of this.throws) {
      const k = Math.min(1, (t - th.t0) / FLY), me = this.man(th.pl)
      const x = me.x + (th.to.x - me.x) * k, y = me.y + (th.to.y - me.y) * k, lift = Math.sin(k * Math.PI) * 40
      seg(ctx, me.x, me.y, x, y - lift, '#C98A55', 4)
      this.loop(ctx, x, y - lift, 14 + (LOOP - 14) * k, t * 14, k < 1 ? 1 : Math.max(0, 1 - (t - th.t0 - FLY) / 0.3))
    }
    this.drawScore(ctx, this.score, this.H - 150 > 140 ? 130 : 110, 24, this.W - 44)
  }

  /** A spinning rope loop seen from above. */
  loop(ctx, x, y, r, spin, alpha) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(spin)
    ctx.beginPath()
    ctx.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2)
    ctx.lineWidth = 7
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#E0A86A'
    ctx.stroke()
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    const r = this.ropes[pl]
    if (r.id !== null) return
    r.id = id
    r.from = { x, y }
    r.aim = null
  }

  touchMove(id, x, y, pl) {
    const r = this.ropes[pl]
    if (r.id !== id) return
    const me = this.man(pl), dx = r.from.x - x, dy = r.from.y - y, pull = Math.hypot(dx, dy)
    if (pull < 14) return (r.aim = null)
    const p = this.pen, k = 3.2
    r.aim = { x: Math.max(p.x + LOOP / 2, Math.min(p.x + p.w - LOOP / 2, me.x + dx * k)), y: Math.max(p.y + LOOP / 2, Math.min(p.y + p.h - LOOP / 2, me.y + dy * k)) }
  }

  touchUp(id, x, y, pl) {
    const r = this.ropes[pl]
    if (r.id !== id) return
    r.id = null
    const aim = r.aim
    r.aim = null
    if (!aim || r.reload > 0) return
    r.reload = RELOAD
    this.throws.push({ pl, to: aim, t0: this.time })
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    const p = this.pen
    for (const r of this.ropes) r.reload -= dt
    for (const c of this.calves) {
      if (c.caught !== null) {
        // A caught calf trots over to its cowboy.
        const me = this.man(c.caught), dx = me.x - c.x, dy = me.y - c.y, d = Math.hypot(dx, dy)
        c.vx = (dx / d) * 260
        c.vy = (dy / d) * 260
        c.x += c.vx * dt
        c.y += c.vy * dt
        continue
      }
      c.turn -= dt
      if (c.turn < 0) {
        const a = Math.atan2(c.vy, c.vx) + (Math.random() - 0.5) * 2.4
        c.vx = Math.cos(a) * c.v
        c.vy = Math.sin(a) * c.v
        c.turn = 0.8 + Math.random() * 1.8
      }
      // Calves shy away from a lasso about to land on them.
      for (const th of this.throws) {
        const d = Math.hypot(c.x - th.to.x, c.y - th.to.y), left = FLY - (this.time - th.t0)
        if (left > 0 && left < 0.25 && d < LOOP * 1.6 && d > 0) {
          c.x += ((c.x - th.to.x) / d) * 40 * dt
          c.y += ((c.y - th.to.y) / d) * 40 * dt
        }
      }
      c.x += c.vx * dt
      c.y += c.vy * dt
      if (c.x < p.x + R || c.x > p.x + p.w - R) c.vx = -c.vx
      if (c.y < p.y + R || c.y > p.y + p.h - R) c.vy = -c.vy
      c.x = Math.max(p.x + R, Math.min(p.x + p.w - R, c.x))
      c.y = Math.max(p.y + R, Math.min(p.y + p.h - R, c.y))
    }
    this.calves = this.calves.filter(c => {
      if (c.caught === null || Math.hypot(this.man(c.caught).x - c.x, this.man(c.caught).y - c.y) > 30) return true
      this.after(0.8, () => this.live && this.calves.push(this.calf(c.gold)))
      return false
    })
    this.throws = this.throws.filter(th => {
      if (!th.done && this.time - th.t0 >= FLY) this.land(th)
      return this.time - th.t0 < FLY + 0.3
    })
  }

  land(th) {
    th.done = true
    const got = this.calves.filter(c => c.caught === null && Math.hypot(c.x - th.to.x, c.y - th.to.y) < LOOP + R * 0.4)
    if (!got.length) {
      this.puff(th.to.x, th.to.y, '#F7D8A8', 6, 4)
      return sfx('tap')
    }
    const points = got.reduce((n, c) => n + (c.gold ? 2 : 1), 0)
    for (const c of got) c.caught = th.pl
    this.score[th.pl] += points
    this.confetti(th.to.x, th.to.y, [PLAYER_COLOR[th.pl], C.yellow, C.white], 10 + 6 * points)
    this.pop(points > 1 ? `Yeehaw +${points}` : '+1', { players: [th.pl], at: { x: this.W / 2, y: this.H * 0.55 }, size: 34, color: C.yellow, hold: 0.2 })
    buzz(20)
    if (this.score[th.pl] >= GOAL) this.finish(th.pl)
  }
}

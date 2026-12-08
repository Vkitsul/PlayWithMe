// Water Race: a fairground water gun each. Hold and slide to spray your duck as it scoots along its rail; every
// splash fills your balloon. The ducks speed up and sometimes duck under. First full balloon wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, seg } from '../draw.js'
import { View3D, blob } from '../three-kit.js'

const GUN_Y = 60, DROP = 640, EVERY = 0.045, PER_HIT = 0.45, DUCK = 22

export class WaterRace extends Scene {
  get hint() { return 'Hold and slide to aim your water · fill the balloon first' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.railY = this.H * 0.66
    this.guns = PLAYERS.map(() => ({ x: this.W / 2, id: null, next: 0, fill: 0, shown: 0 }))
    // Both ducks start alike, mirrored, so neither player gets an easier run.
    const dir = Math.random() < 0.5 ? 1 : -1
    this.ducks = PLAYERS.map(() => ({ x: this.W * 0.3, dir, v: 90, under: 0, nextDive: 4 + Math.random() * 2, wet: -9 }))
    this.drops = []
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const y = this.railY
      box(ctx, 6, y - 18, this.W - 12, 46, '#3FB6E0', { stroke: C.ink, line: 4, r: 16 })
      for (let x = 20; x < this.W - 10; x += 28) seg(ctx, x, y + 6, x + 12, y + 2, 'rgba(255,255,255,0.6)', 3)
      box(ctx, 6, y + 22, this.W - 12, 14, '#C9483F', { stroke: C.ink, line: 4, r: 7 })
    })
  }

  build3D() {
    const v = new View3D(this)
    this.men3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 22, this.angle(pl))))
    this.ducks3 = PLAYERS.map(pl => v.add(blob('#FFD23D', DUCK, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const g = this.guns[pl], d = this.ducks[pl], wet = t - d.wet < 0.15
      g.shown += (g.fill - g.shown) * 0.2
      v.at(this.men3[pl], this.sp(g.x, GUN_Y - 26, pl))
      const m = this.ducks3[pl], p = this.sp(d.x, this.railY, pl)
      v.at(m, p, d.under > 0 ? -DUCK * 1.6 : Math.abs(Math.sin(t * 6)) * 4)
      m.rotation.z = wet ? Math.sin(t * 60) * 0.25 : 0
      m.rotation.y = d.dir * 0.5 * (pl ? -1 : 1)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const g = this.guns[pl], n = this.sp(g.x, GUN_Y, pl), tip = this.sp(g.x, GUN_Y + 26, pl)
      seg(ctx, n.x, n.y, tip.x, tip.y, C.ink, 14)
      seg(ctx, n.x, n.y, tip.x, tip.y, PLAYER_COLOR[pl], 8)
      // The balloon over the gun grows as it fills.
      const b = this.sp(this.W - 24, 100, pl), r = 8 + 24 * (g.shown / 100)
      seg(ctx, b.x, b.y, this.sp(this.W - 24, 40, pl).x, this.sp(this.W - 24, 40, pl).y, C.ink, 2)
      circle(ctx, b.x, b.y, r)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, b.x - r * 0.35, b.y - r * 0.35, r * 0.22)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fill()
    }
    for (const w of this.drops) {
      circle(ctx, w.x, w.y, 5)
      ctx.fillStyle = '#7FD8FF'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#2E86C1'
      ctx.stroke()
    }
  }

  touchDown(id, x, y, pl) {
    const g = this.guns[pl]
    if (g.id !== null) return
    g.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const g = this.guns[pl]
    if (g.id === id) g.x = Math.max(22, Math.min(this.W - 50, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) {
    if (this.guns[pl].id === id) this.guns[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const g = this.guns[pl], d = this.ducks[pl]
      d.v = Math.min(250, d.v + dt * 5)
      d.x += d.dir * d.v * dt
      if (d.x < DUCK + 8 || d.x > this.W - DUCK - 8) {
        d.x = Math.max(DUCK + 8, Math.min(this.W - DUCK - 8, d.x))
        d.dir = -d.dir
      }
      d.under -= dt
      d.nextDive -= dt
      if (d.nextDive < 0) {
        d.under = 0.8
        d.nextDive = 2.5 + Math.random() * 3
        // A random swerve now and then keeps the aim honest.
        if (Math.random() < 0.5) d.dir = -d.dir
      }
      g.next -= dt
      if (g.id !== null && g.next <= 0) {
        g.next = EVERY
        this.drops.push({ pl, lx: g.x + (Math.random() - 0.5) * 4, ly: GUN_Y + 26, ...this.sp(g.x, GUN_Y + 26, pl) })
        if (Math.random() < 0.15) sfx('tick')
      }
    }
    this.drops = this.drops.filter(w => {
      const from = w.ly, d = this.ducks[w.pl]
      w.ly += DROP * dt
      Object.assign(w, this.sp(w.lx, w.ly, w.pl))
      if (d.under <= 0 && from < this.railY && w.ly >= this.railY && Math.abs(w.lx - d.x) < DUCK) {
        this.splash(w.pl)
        return false
      }
      return w.ly < this.railY + 30
    })
  }

  splash(pl) {
    if (this.over) return
    const g = this.guns[pl], d = this.ducks[pl], p = this.sp(d.x, this.railY, pl)
    d.wet = this.time
    g.fill = Math.min(100, g.fill + PER_HIT)
    if (Math.random() < 0.3) this.puff(p.x, p.y, '#BFEFFF', 3, 3)
    buzz(4)
    if (g.fill < 100) return
    const b = this.sp(this.W - 24, 100, pl)
    sfx('boom')
    this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.yellow, C.white], 30)
    this.pop('Pop! You win', { players: [pl], size: 36, color: C.yellow, hold: 0.8 })
    this.finish(pl)
  }
}

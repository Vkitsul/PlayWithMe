// Tank Duel: drag to drive, tap with another finger (or a quick tap) to fire. Shells bounce off walls,
// and your own can hit you too. First to 5.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box } from '../draw.js'
import { THREE, View3D, Pieces, ball, block, puck, toon, outline } from '../three-kit.js'
import { Sticks } from '../stick.js'

const WIN = 5, R = 18, SPEED = 125, SHELL_R = 5, SHELL_SPEED = 330, SHELL_LIFE = 2.4, RELOAD = 0.45, MAX_SHELLS = 4
/** Crates as [x, y, w, h] in shares of one half (y = 1 is the middle); mirrored for the other half. */
const CRATES = [[0.16, 0.52, 0.16, 0.1], [0.68, 0.52, 0.16, 0.1], [0.4, 0.74, 0.2, 0.09]]

export class TankDuel extends Scene {
  get hint() { return 'Drag to drive · tap to fire · shells bounce!' }

  build() {
    const f = this.field
    this.sticks = new Sticks()
    this.taps = new Map()
    this.score = [0, 0]
    this.shells = []
    this.marks = []
    this.locked = true
    this.crates = PLAYERS.flatMap(pl => CRATES.map(([x, y, w, h]) => {
      const a = this.sp(x * this.W, y * this.H, pl), b = this.sp((x + w) * this.W, (y + h) * this.H, pl)
      return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
    }))
    for (const c of [{ x: f.x, y: f.y, w: f.w, h: f.h }, ...this.crates]) {
      this.world.seg(c.x, c.y, c.x + c.w, c.y)
      this.world.seg(c.x + c.w, c.y, c.x + c.w, c.y + c.h)
      this.world.seg(c.x + c.w, c.y + c.h, c.x, c.y + c.h)
      this.world.seg(c.x, c.y + c.h, c.x, c.y)
    }
    this.tanks = PLAYERS.map(() => Object.assign(this.world.body({ r: R, m: 3, e: 0.1, damping: 6 }), { reload: 0, recoil: 0, dead: false }))
    this.place()
  }

  place() {
    for (const pl of PLAYERS) {
      Object.assign(this.tanks[pl], this.sp(this.W / 2, this.H * 0.16, pl), { vx: 0, vy: 0, dead: false, on: true, aim: pl === 0 ? -Math.PI / 2 : Math.PI / 2 })
    }
    for (const s of this.shells) this.drop(s)
    this.shells = []
  }

  begin() { this.locked = false }

  drawStatic(ctx) {
    const f = this.field
    this.ground(ctx, 'western')
    box(ctx, f.x, f.y, f.w, f.h, '#F9D9A0', { stroke: C.ink, line: 5, r: 10 })
    // Dunes and old craters, the same from both ends.
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (const [x, y, r] of [[0.14, 0.2, 26], [0.84, 0.34, 34], [0.3, 0.9, 20], [0.62, 0.22, 16]]) {
        ctx.beginPath()
        ctx.ellipse(x * this.W, y * this.H, r, r * 0.8, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(190,120,50,0.16)'
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(x * this.W, y * this.H + 3, r * 0.66, r * 0.5, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(150,90,40,0.16)'
        ctx.fill()
      }
      for (let i = 0; i < 7; i++) {
        ctx.beginPath()
        ctx.ellipse(((i * 97) % this.W) + 10, ((i * 61) % this.H) + 14, 24, 7, 0, Math.PI, Math.PI * 2)
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(190,120,50,0.22)'
        ctx.stroke()
      }
    })
    ctx.setLineDash([12, 10])
    ctx.strokeStyle = 'rgba(36,33,59,0.18)'
    ctx.lineWidth = 4
    ctx.strokeRect(f.x + 8, this.midY, f.w - 16, 0.01)
    ctx.setLineDash([])
  }

  /** A toy tank pointing along +x. */
  tank3(color) {
    const g = new THREE.Group()
    for (const k of [-1, 1]) {
      const track = block('#3B3F5C', R * 2.1, 10, R * 0.55)
      track.position.z = k * R * 0.72
      g.add(track)
    }
    const hull = block(color, R * 1.7, 12, R * 1.15)
    hull.position.y = 4
    const turret = puck(color, R * 0.58, 12)
    turret.position.y = 16
    const barrel = outline(new THREE.Mesh(new THREE.CylinderGeometry(4, 4.6, R * 1.5, 12), toon('#FFFDF7')), [1.35, 1.05, 1.35])
    barrel.rotation.z = -Math.PI / 2
    barrel.position.set(R * 0.95, 22, 0)
    barrel.castShadow = true
    g.add(hull, turret, barrel)
    g.barrel = barrel
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    for (const c of this.crates) {
      const crate = block('#C98A55', c.w, 30, c.h)
      // Planks across the lid.
      for (const k of [-1, 0, 1]) {
        const plank = block('#E3AC72', c.w - 8, 3, c.h / 3 - 5)
        plank.position.set(0, 30, (k * (c.h - 4)) / 3)
        crate.add(plank)
      }
      v.add(v.at(crate, { x: c.x + c.w / 2, y: c.y + c.h / 2 }))
    }
    this.tanks3 = PLAYERS.map(pl => v.add(this.tank3(PLAYER_COLOR[pl])))
    this.shells3 = new Pieces(v, pl => ball(PLAYER_COLOR[pl], SHELL_R))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D())
    // Tracks in the sand.
    for (const q of this.marks) {
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(q.a)
      ctx.globalAlpha = 0.3 * Math.max(0, 1 - (this.time - q.t) / 5)
      for (const k of [-1, 1]) box(ctx, -5, k * R * 0.72 - 5, 5, 10, '#9A5F28', { r: 2 })
      ctx.restore()
    }
    ctx.globalAlpha = 1
    for (const pl of PLAYERS) {
      const t = this.tanks[pl], m = this.tanks3[pl]
      m.visible = !t.dead
      v.at(m, t, Math.hypot(t.vx, t.vy) > 20 ? Math.abs(Math.sin(this.time * 24)) * 1.2 : 0)
      m.rotation.y = -t.aim
      m.barrel.position.x = R * 0.95 - t.recoil * 7
    }
    this.shells3.begin()
    for (const s of this.shells) this.shells3.put(s.pl, s, 14)
    v.draw(ctx)
    this.sticks.draw(ctx)
    this.drawScore(ctx, this.score, this.notch ? this.H - 24 : -this.field.y / 2 + 2, 22, this.W - 44)
  }

  touchDown(id, x, y, pl, t) {
    if (this.sticks.down(id, x, y, pl)) this.taps.set(id, { x, y, t })
    else this.fire(pl)
  }

  touchMove(id, x, y, pl) {
    this.sticks.move(id, x, y, pl)
    const tap = this.taps.get(id)
    if (tap && Math.hypot(x - tap.x, y - tap.y) > 10) this.taps.delete(id)
  }

  touchUp(id, x, y, pl, t) {
    this.sticks.up(id, pl)
    const tap = this.taps.get(id)
    this.taps.delete(id)
    if (tap && t - tap.t < 0.25) this.fire(pl)
  }

  fire(pl) {
    const t = this.tanks[pl]
    if (this.locked || t.dead || t.reload > 0 || this.shells.filter(s => s.pl === pl).length >= MAX_SHELLS) return
    const dx = Math.cos(t.aim), dy = Math.sin(t.aim)
    // Starts at the tank's edge, so it cannot appear on the far side of a wall.
    const s = this.world.body({ x: t.x + dx * (R - SHELL_R), y: t.y + dy * (R - SHELL_R), vx: dx * SHELL_SPEED, vy: dy * SHELL_SPEED, r: SHELL_R, m: 0.2, e: 1, cat: 2, mask: 1 })
    // Only walls stop shells: tanks are checked by hand.
    s.mask = 1
    s.cat = 4
    Object.assign(s, { pl, age: 0 })
    this.shells.push(s)
    this.puff(t.x + dx * R * 1.8, t.y + dy * R * 1.8, '#FFFFFF', 7, 3)
    t.reload = RELOAD
    t.recoil = 1
    this.tween(t, 'recoil', 0, 0.25)
    sfx('shoot')
  }

  drop(shell) { this.world.bodies.splice(this.world.bodies.indexOf(shell), 1) }

  tick(dt) {
    this.marks = this.marks.filter(q => this.time - q.t < 5)
    for (const t of this.tanks) if (!t.dead && Math.hypot(t.x - (t.mx ?? -99), t.y - (t.my ?? -99)) > 11) {
      this.marks.push({ x: t.x, y: t.y, a: t.aim, t: this.time })
      t.mx = t.x
      t.my = t.y
    }
    for (const pl of PLAYERS) {
      const t = this.tanks[pl], v = this.sticks.vec(pl), l = Math.hypot(v.x, v.y)
      t.reload -= dt
      if (this.locked || t.dead || !l) continue
      // Turns smoothly towards the stick, the short way round.
      const want = Math.atan2(v.y, v.x), diff = Math.atan2(Math.sin(want - t.aim), Math.cos(want - t.aim))
      t.aim += Math.max(-7 * dt, Math.min(7 * dt, diff))
      const drive = Math.max(0, Math.cos(diff)) * SPEED * Math.min(1, l)
      t.vx = Math.cos(t.aim) * drive
      t.vy = Math.sin(t.aim) * drive
    }
    for (const s of [...this.shells]) {
      s.age += dt
      const hit = this.locked ? undefined : PLAYERS.find(pl => !this.tanks[pl].dead && (pl !== s.pl || s.age > 0.3) && Math.hypot(this.tanks[pl].x - s.x, this.tanks[pl].y - s.y) < R + SHELL_R)
      if (hit === undefined && s.age < SHELL_LIFE) continue
      this.drop(s)
      this.shells.splice(this.shells.indexOf(s), 1)
      if (hit !== undefined) this.destroy(hit)
    }
  }

  destroy(pl) {
    const t = this.tanks[pl], winner = other(pl)
    this.locked = true
    t.dead = true
    t.on = false
    t.vx = t.vy = 0
    this.tanks[winner].vx = this.tanks[winner].vy = 0
    this.score[winner]++
    this.confetti(t.x, t.y, [C.orange, C.yellow, PLAYER_COLOR[pl], '#3B3F5C'], 40)
    this.shake(14)
    this.puff(t.x, t.y, '#FFB45C', 34, 8)
    sfx('boom')
    buzz(40)
    this.pop('Boom!', { players: [winner], size: 44, color: C.yellow })
    this.pop('Hit!', { players: [pl], size: 40 })
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.4, () => {
      this.place()
      this.locked = false
    })
  }
}

// Capture the Flag: steal the flag behind the other side and bring it home. In your own half you catch the thief, in
// theirs you are the one who gets caught. First to 3, or most flags in 100 seconds.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'

const WIN = 3, TIME = 100, R = 24, SPEED = 225, STICK = 46, BASE = 62, BASE_R = 46, JAIL = 1.5

export class CaptureFlag extends Scene {
  get hint() { return 'Drag to run · take their flag home · catch thieves in your half' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.left = TIME
    this.p = PLAYERS.map(pl => Object.assign(this.world.body({ r: R, m: 1, e: 0.2, damping: 0, cat: 1, mask: 2 }), { ...this.home(pl), stick: null, carry: false, out: -9 }))
    const f = this.field
    this.world.seg(f.x, f.y, f.x + f.w, f.y, 2)
    this.world.seg(f.x, f.y + f.h, f.x + f.w, f.y + f.h, 2)
    this.world.seg(f.x, f.y, f.x, f.y + f.h, 2)
    this.world.seg(f.x + f.w, f.y, f.x + f.w, f.y + f.h, 2)
    this.trees = [[0.24, 0.42, 26], [0.78, 0.48, 24], [0.5, 0.72, 30], [0.12, 0.7, 22], [0.9, 0.72, 22]].flatMap(([x, y, r]) => PLAYERS.map(pl => ({ ...this.sp(this.W * x, this.H * y, pl), r })))
    for (const t of this.trees) this.world.body({ ...t, m: Infinity, e: 0.2, cat: 2, mask: 1 })
    this.running = false
  }

  home(pl) { return this.sp(this.W / 2, BASE + 62, pl) }
  base(pl) { return this.sp(this.W / 2, BASE, pl) }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    const f = this.field
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, -4, -4, this.W + 8, this.H + 4, pl ? '#8FD27A' : '#84C973', { r: 0 })
      for (let i = 0; i < 46; i++) {
        const x = (i * 71) % this.W, y = (i * 113) % this.H
        seg(ctx, x, y, x - 3, y + 8, 'rgba(40,110,60,0.3)', 2.5)
        seg(ctx, x + 4, y, x + 7, y + 7, 'rgba(40,110,60,0.3)', 2.5)
      }
      for (let i = 0; i < 12; i++) {
        circle(ctx, (i * 137 + 20) % this.W, (i * 89 + 30) % this.H, 3.4)
        ctx.fillStyle = ['#FFFDF7', '#FFC93D', '#FF9EB8'][i % 3]
        ctx.fill()
      }
      ctx.globalAlpha = 0.16
      box(ctx, -4, -4, this.W + 8, this.H + 4, PLAYER_COLOR[pl])
      ctx.globalAlpha = 1
      circle(ctx, this.W / 2, BASE, BASE_R)
      ctx.fillStyle = PLAYER_COLOR[pl] + '66'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#FFFDF7'
      ctx.setLineDash([14, 10])
      ctx.stroke()
      ctx.setLineDash([])
    })
    box(ctx, f.x - 4, f.y - 4, f.w + 8, f.h + 8, null, { stroke: C.ink, line: 5, r: 10 })
    ctx.setLineDash([16, 12])
    seg(ctx, f.x, this.midY, f.x + f.w, this.midY, '#FFFDF7', 6)
    ctx.setLineDash([])
  }

  flag3(pl) {
    const g = new THREE.Group()
    const pole = outline(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 62, 10), toon('#FFFDF7')), [1.5, 1.02, 1.5])
    const tip = outline(new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), toon('#FFC93D')), [1.2, 1.2, 1.2])
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.lineTo(40, -4)
    s.lineTo(31, -15)
    s.lineTo(40, -27)
    s.lineTo(0, -28)
    const cloth = outline(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 4, bevelThickness: 1, bevelSize: 1, bevelSegments: 1 }), toon(PLAYER_COLOR[pl])), [1.06, 1.08, 1.6])
    for (const m of [pole, tip, cloth]) m.castShadow = true
    pole.position.y = 31
    tip.position.y = 64
    cloth.position.set(2, 60, -2)
    const lean = new THREE.Group()
    lean.add(pole, tip, cloth)
    // Seen from above, it leans back so that the cloth shows.
    lean.rotation.x = -0.95
    g.add(lean)
    g.cloth = cloth
    return g
  }

  build3D() {
    const v = new View3D(this)
    for (const t of this.trees) {
      const g = new THREE.Group()
      for (const [r, y, c] of [[1.12, 0.5, '#2F8F52'], [0.86, 1, '#3FAE62'], [0.5, 1.45, '#6CCB86']]) {
        const m = outline(new THREE.Mesh(new THREE.SphereGeometry(t.r * r, 20, 14), toon(c)), [1.06, 1.06, 1.06])
        m.scale.y = 0.6
        m.position.y = t.r * y
        m.castShadow = true
        g.add(m)
      }
      v.at(v.add(g), t)
    }
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    this.flags3 = PLAYERS.map(pl => v.add(this.flag3(pl)))
    return v
  }

  /** Where `pl`'s flag is now. */
  flagAt(pl) {
    const o = this.p[other(pl)]
    return o.carry ? { x: o.x, y: o.y } : this.base(pl)
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], o = this.p[other(pl)], m = this.blobs3[pl], out = t - p.out < JAIL
      m.visible = !out || Math.floor(t * 9) % 2 === 0
      v.at(m, p, 0)
      m.react?.(p, t, this)
      m.look(o.x - p.x, o.y - p.y)
      m.sad(out)
      const f = this.flags3[pl]
      v.at(f, this.flagAt(pl), o.carry ? 26 + Math.abs(Math.sin(t * 10)) * 5 : 0)
      f.rotation.y = this.angle(pl)
      f.cloth.rotation.y = Math.sin(t * 5 + pl) * 0.25
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], s = p.stick
      if (s) {
        circle(ctx, s.ox, s.oy, STICK)
        ctx.fillStyle = 'rgba(36,33,59,0.14)'
        ctx.fill()
        const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(STICK, d) / d
        circle(ctx, s.ox + dx * l, s.oy + dy * l, 18)
        ctx.globalAlpha = 0.6
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.globalAlpha = 1
      }
      if (p.carry) {
        const b = this.base(pl)
        circle(ctx, b.x, b.y, BASE_R + Math.sin(t * 8) * 5)
        ctx.lineWidth = 6
        ctx.strokeStyle = C.yellow
        ctx.stroke()
        const q = this.sp(this.W / 2, this.H * 0.3, pl)
        label(ctx, 'Run home!', q.x, q.y, 24, { angle: this.angle(pl), fill: C.yellow, alpha: 0.6 + 0.4 * Math.sin(t * 8) })
      }
    }
    this.drawScore(ctx, this.score, this.H - 30, 22, 42)
    this.drawClock(ctx, this.left, TIME, this.W - 28, this.H - 30)
  }

  touchDown(id, x, y, pl) { this.p[pl].stick ??= { id, ox: x, oy: y, x, y } }

  touchMove(id, x, y, pl) {
    const s = this.p[pl].stick
    if (s?.id !== id) return
    s.x = x
    s.y = y
    // The stick trails the finger, so turning back is quick.
    const dx = x - s.ox, dy = y - s.oy, d = Math.hypot(dx, dy)
    if (d > STICK) {
      s.ox = x - (dx / d) * STICK
      s.oy = y - (dy / d) * STICK
    }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].stick?.id === id) this.p[pl].stick = null }

  /** Which player's half this point is in. */
  side(y) { return y > this.midY ? 0 : 1 }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    this.left -= dt
    for (const pl of PLAYERS) {
      const p = this.p[pl], s = p.stick, free = t - p.out > JAIL
      let vx = 0, vy = 0
      if (s && free) {
        const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy)
        if (d > 6) {
          // Carrying a flag is a little slower.
          const k = (Math.min(STICK, d) / STICK) * SPEED * (p.carry ? 0.86 : 1) / d
          vx = dx * k
          vy = dy * k
        }
      }
      const g = Math.min(1, dt * 12)
      p.vx += (vx - p.vx) * g
      p.vy += (vy - p.vy) * g
      if (!free) p.vx = p.vy = 0
    }
    const [a, b] = this.p
    if (Math.hypot(a.x - b.x, a.y - b.y) < R * 2 - 2) {
      // Whoever stands in the other one's half is caught.
      const thief = other(this.side((a.y + b.y) / 2)), p = this.p[thief]
      if (t - p.out > JAIL && t - this.p[other(thief)].out > JAIL) this.caught(thief)
    }
    for (const pl of PLAYERS) {
      const p = this.p[pl], goal = this.base(other(pl)), mine = this.base(pl)
      if (t - p.out < JAIL) continue
      if (!p.carry && Math.hypot(p.x - goal.x, p.y - goal.y) < R + 18) {
        p.carry = true
        this.spark(goal.x, goal.y, 0.8, C.yellow)
        this.pop('Got it!', { players: [pl], size: 36, color: C.yellow, hold: 0.2 })
        this.pop('Thief!', { players: [other(pl)], size: 38, color: C.red, hold: 0.3 })
        sfx('go')
        buzz(22)
      } else if (p.carry && Math.hypot(p.x - mine.x, p.y - mine.y) < BASE_R) {
        p.carry = false
        this.score[pl]++
        this.confetti(mine.x, mine.y, [PLAYER_COLOR[pl], C.white, C.yellow], 34)
        this.pop('Captured!', { players: [pl], size: 46, color: C.yellow })
        buzz(35)
        if (this.score[pl] >= WIN) return this.finish(pl)
      }
    }
    if (this.left <= 0) {
      this.left = 0
      this.finish(leader(this.score))
    }
  }

  caught(pl) {
    const p = this.p[pl]
    this.puff(p.x, p.y, '#FFF6E4', 14, 8)
    Object.assign(p, this.home(pl), { vx: 0, vy: 0, carry: false, out: this.time })
    this.pop('Caught!', { players: [pl], size: 40, color: C.red, hold: 0.4 })
    this.pop('Got you!', { players: [other(pl)], size: 36, color: C.yellow, hold: 0.3 })
    this.shake(6)
    sfx('hit')
    buzz(30)
  }
}

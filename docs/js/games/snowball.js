// Snowball Fight: slide to dodge behind your snow wall, flick forward to throw. Walls crumble. First to 7 hits.

import { Scene, PLAYERS, Flick, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { THREE, View3D, Pieces, ball, blob, block, outline, toon } from '../three-kit.js'

const WIN = 7, R = 24, BALL = 11, HOME = 74, AMMO = 3, RELOAD = 0.85, STUN = 0.8, SPEED = 430, WALLS = 4, HP = 3

export class SnowballFight extends Scene {
  get hint() { return 'Slide to dodge · flick forward to throw' }

  build() {
    this.score = [0, 0]
    this.p = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, HOME, pl), vx: 0, vy: 0, lx: this.W / 2, want: this.W / 2, id: null, flick: new Flick(), ammo: AMMO, load: 0, hit: -9, threw: -9 }))
    const gap = this.W / WALLS
    this.walls = PLAYERS.flatMap(pl => Array.from({ length: WALLS }, (_, i) => ({ pl, i, hp: HP, at: -9, ...this.sp(gap * (i + 0.5), this.H * 0.56 + (i % 2 ? 26 : -8), pl) })))
    this.balls = []
    this.running = false
    this.grow = 9
  }

  begin() { this.running = true }

  get crowd() { return [[44, this.W]] }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, 8, HOME - 36, this.W - 16, 72, PLAYER_COLOR[pl] + '26', { stroke: PLAYER_COLOR[pl] + '99', line: 4, r: 36 })
    })
    ctx.setLineDash([16, 14])
    ctx.beginPath()
    ctx.moveTo(0, this.midY)
    ctx.lineTo(this.w, this.midY)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(90,150,210,0.4)'
    ctx.stroke()
    ctx.setLineDash([])
  }

  wall3(pl) {
    const g = new THREE.Group()
    g.rows = Array.from({ length: HP }, (_, k) => {
      const row = new THREE.Group()
      for (const s of [-1, 1]) {
        const b = block('#D3E6F8', 30, 13, 24)
        b.position.set(s * 15 + (k % 2 ? 4 : -2), k * 12, 0)
        row.add(b)
      }
      g.add(row)
      return row
    })
    const flag = block(PLAYER_COLOR[pl], 16, 4, 10)
    flag.position.set(0, HP * 12 + 2, 0)
    g.rows[HP - 1].add(flag)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    this.walls3 = this.walls.map(w => v.at(v.add(this.wall3(w.pl)), w))
    this.balls3 = new Pieces(v, kind => ball(String(kind).endsWith('0') ? '#C9E0FF' : '#FFD0D6', String(kind).startsWith('ammo') ? 8 : BALL))
    // Someone just hit turns into a snowman for a moment.
    this.snow3 = PLAYERS.map(pl => {
      const g = new THREE.Group(), m = outline(new THREE.Mesh(new THREE.SphereGeometry(R * 1.14, 24, 16), toon('#F7FCFF')), [1.08, 1.08, 1.08])
      m.position.y = R
      const nose = outline(new THREE.Mesh(new THREE.ConeGeometry(5, 18, 10), toon('#FF8F3A')), [1.2, 1.1, 1.2])
      nose.position.set(0, R * 2.2, 0)
      nose.rotation.x = 0.5
      g.add(m, nose)
      for (const k of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
        e.position.set(k * 9, R * 2.04, -9)
        g.add(e)
      }
      g.rotation.y = this.angle(pl)
      return v.add(g)
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.balls3.begin()
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.blobs3[pl], cold = t - p.hit < STUN, foe = this.p[other(pl)]
      v.at(m, p, t - p.threw < 0.2 ? Math.sin(((t - p.threw) / 0.2) * Math.PI) * 14 : 0)
      m.look(foe.x - p.x, foe.y - p.y)
      this.snow3[pl].visible = cold
      const k = (t - p.hit) / STUN
      v.at(this.snow3[pl], { x: p.x + (k > 0.6 ? Math.sin(t * 60) * 2.5 : 0), y: p.y }, 0)
      this.snow3[pl].scale.setScalar(Math.min(1, k * 8))
      for (let i = 0; i < p.ammo; i++) this.balls3.put('ammo' + pl, this.sp(this.W / 2 + (i - 1) * 24, 24, pl), 0)
    }
    this.walls.forEach((w, i) => {
      const m = this.walls3[i], k = t - w.at
      m.rows.forEach((row, n) => { row.visible = n < w.hp })
      m.position.x = w.x - this.w / 2 + (k < 0.3 ? Math.sin(k * 60) * 4 * (1 - k / 0.3) : 0)
    })
    for (const b of this.balls) this.balls3.put('ball' + b.pl, b, 12 + Math.sin(Math.min(1, b.age / 0.9) * Math.PI) * 26)
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (p.ammo < AMMO) {
        const q = this.sp(this.W / 2 + (p.ammo - 1) * 24, 24, pl)
        circle(ctx, q.x, q.y, 9)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(60,110,170,0.35)'
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(q.x, q.y, 9, -Math.PI / 2, -Math.PI / 2 + (1 - p.load / RELOAD) * Math.PI * 2)
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.stroke()
      }
    }
    this.drawScore(ctx, this.score, this.H - 34, 22, this.W - 46)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== null) return
    const l = this.lp(x, y, pl)
    p.id = id
    p.grab = l.x - p.want
    p.flick.reset()
    p.flick.add(l, this.time)
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id === null) return this.touchDown(id, x, y, pl)
    if (p.id !== id) return
    const l = this.lp(x, y, pl)
    p.flick.add(l, this.time)
    p.want = Math.max(R, Math.min(this.W - R, l.x - p.grab))
    const v = p.flick.velocity
    if (v.y > 420 && v.y > Math.abs(v.x) * 0.5 && this.time - p.threw > 0.28) this.throw(pl, v)
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  throw(pl, v) {
    const p = this.p[pl], t = this.time
    if (!this.running || this.over || !p.ammo || t - p.hit < STUN) return
    p.ammo--
    p.threw = t
    p.flick.reset()
    // Mostly straight ahead: the flick only bends the aim.
    const a = Math.max(-0.75, Math.min(0.75, Math.atan2(v.x, v.y))), s = this.sv(Math.sin(a) * SPEED, Math.cos(a) * SPEED, pl)
    this.balls.push({ pl, x: p.x, y: p.y, vx: s.x, vy: s.y, age: 0 })
    sfx('shoot')
  }

  tick(dt) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (t - p.hit > STUN) p.lx += Math.max(-560 * dt, Math.min(560 * dt, (p.want - p.lx) * Math.min(1, dt * 18)))
      const q = this.sp(p.lx, HOME, pl)
      p.vx = (q.x - p.x) / Math.max(dt, 0.001)
      p.x = q.x
      p.y = q.y
      if (p.ammo < AMMO && this.running) {
        p.load = p.load > 0 ? p.load - dt : RELOAD
        if (p.load <= 0) {
          p.ammo++
          p.load = p.ammo < AMMO ? RELOAD : 0
        }
      }
    }
    if (!this.running || this.over) return
    // Fresh snow: the weakest wall of each side grows back a row now and then.
    if (t > this.grow) {
      this.grow = t + 6
      for (const pl of PLAYERS) {
        const low = this.walls.filter(w => w.pl === pl).sort((a, b) => a.hp - b.hp)[0]
        if (low.hp < HP) {
          low.hp++
          low.at = t
          this.puff(low.x, low.y, '#FFFFFF', 10, 5)
        }
      }
    }
    const hits = []
    this.balls = this.balls.filter(b => {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.age += dt
      const wall = this.walls.find(w => w.pl !== b.pl && w.hp && Math.abs(w.x - b.x) < 30 + BALL * 0.5 && Math.abs(w.y - b.y) < 12 + BALL)
      if (wall) {
        wall.hp--
        wall.at = t
        this.splat(b)
        return false
      }
      const foe = this.p[other(b.pl)]
      if (t - foe.hit > STUN + 0.5 && Math.hypot(foe.x - b.x, foe.y - b.y) < R + BALL - 3) {
        hits.push(b)
        this.splat(b)
        return false
      }
      return b.x > -20 && b.x < this.w + 20 && b.y > -20 && b.y < this.h + 20
    })
    for (const b of hits) {
      const foe = this.p[other(b.pl)]
      foe.hit = t
      foe.hitAt = t
      foe.hitBy = 1.2
      this.score[b.pl]++
      this.confetti(foe.x, foe.y, [PLAYER_COLOR[b.pl], C.white, '#BFE8FF'], 20)
      this.pop('Brrr!', { players: [other(b.pl)], size: 40, color: '#BFE8FF', hold: 0.3 })
      buzz(30)
    }
    const s = this.score
    if (s[0] >= WIN || s[1] >= WIN) this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
  }

  splat(b) {
    this.puff(b.x, b.y, '#FFFFFF', 9, 7)
    sfx('splat')
  }
}

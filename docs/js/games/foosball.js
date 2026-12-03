// Table Football: one finger slides your rods, a tap with another one kicks. First to 5 goals.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { THREE, View3D, ball, block, outline, toon, rolling, spots } from '../three-kit.js'
import { clampSpeed } from '../physics.js'

const WIN = 5, R = 11, MAN = 13, KICK = 0.22, SHOT = 860
const WALL = 1, BALL = 2, MEN = [4, 8]

export class TableFootball extends Scene {
  get hint() { return 'Slide to move your rods · tap with another finger to kick' }

  build() {
    const { W, H, field: f } = this
    this.score = [0, 0]
    this.goal = W * 0.23
    const gl = W / 2 - this.goal, gr = W / 2 + this.goal, d = Math.max(R * 2 + 8, Math.min(40, f.y - 6))
    for (const pl of PLAYERS) {
      const pts = [[0, H], [0, 18], [18, 0], [gl, 0], [gl, -d], [gr, -d], [gr, 0], [W - 18, 0], [W, 18], [W, H]]
      for (let i = 0; i < pts.length - 1; i++) this.wall(...pts[i], ...pts[i + 1], pl, WALL)
    }
    /** Local height of each rod and where its men stand, as offsets from the rod's middle. */
    this.rods = [{ y: 36, at: [0] }, { y: H * 0.34, at: [-W * 0.17, W * 0.17] }, { y: H * 0.74, at: [-W * 0.27, 0, W * 0.27] }]
    this.p = PLAYERS.map(() => ({ x: 0, want: 0, id: null, kick: -9, taps: new Map(), base: 0, from: 0 }))
    this.men = PLAYERS.map(pl => this.rods.flatMap(rod => rod.at.map(dx => Object.assign(this.world.body({ r: MAN, m: Infinity, e: 0.6, cat: MEN[pl], mask: BALL }), { rod, dx, pl, last: -9 }))))
    this.limit = W * 0.5 - W * 0.27 - MAN - 2
    this.ball = this.world.body({ x: this.w / 2, y: this.midY, r: R, m: 0.4, e: 0.8, damping: 0.3, cat: BALL, mask: WALL | MEN[0] | MEN[1] })
    this.phase = 'wait'
    this.still = 0
    this.place()
  }

  place() { for (const pl of PLAYERS) for (const m of this.men[pl]) Object.assign(m, this.sp(this.W / 2 + this.p[pl].x + m.dx, m.rod.y, pl)) }

  begin() { this.serve(Math.random() < 0.5 ? 0 : 1) }

  serve(pl) {
    const s = this.sv((Math.random() - 0.5) * 160, -180, pl)
    this.shot = null
    Object.assign(this.ball, { x: this.w / 2, y: this.midY, vx: s.x, vy: s.y })
    this.phase = 'play'
  }

  get crowd() { return [[44, this.W / 2 - this.goal - 14], [this.W / 2 + this.goal + 14, this.W]] }

  drawStatic(ctx) {
    const { W, H, field: f } = this, chalk = 'rgba(255,255,255,0.85)'
    this.ground(ctx, 'carnival')
    box(ctx, f.x - 10, f.y - 10, f.w + 20, f.h + 20, '#7A4A2A', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, f.x, f.y, f.w, f.h, '#37A862', { r: 16 })
    const n = 12, sh = f.h / n
    for (let i = 0; i < n; i += 2) box(ctx, f.x, f.y + i * sh, f.w, sh, '#41B56D', { r: i ? 0 : 16 })
    seg(ctx, f.x, this.midY, f.x + f.w, this.midY, chalk, 4)
    circle(ctx, this.w / 2, this.midY, 52)
    ctx.lineWidth = 4
    ctx.strokeStyle = chalk
    ctx.stroke()
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, W * 0.2, 0, W * 0.6, H * 0.22, null, { stroke: chalk, line: 4, r: 8 })
      const d = Math.min(40, f.y - 6)
      box(ctx, W / 2 - this.goal, -d, this.goal * 2, d + 2, '#24213B', { r: 8 })
      for (let x = W / 2 - this.goal + 10; x < W / 2 + this.goal; x += 11) seg(ctx, x, -d + 2, x, -1, 'rgba(255,255,255,0.35)', 1.5)
      for (const s of [-1, 1]) {
        circle(ctx, W / 2 + s * this.goal, 0, 7)
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    })
    box(ctx, f.x, f.y, f.w, f.h, null, { stroke: C.ink, line: 4, r: 16 })
  }

  man3(pl) {
    const g = new THREE.Group(), color = PLAYER_COLOR[pl], swing = new THREE.Group()
    const body = block(color, 19, 22, 12)
    body.position.y = -14
    const shorts = block('#FFFDF7', 18, 9, 11)
    shorts.position.y = -20
    const foot = block('#24213B', 16, 9, 15)
    foot.position.y = -29
    const head = outline(new THREE.Mesh(new THREE.SphereGeometry(9, 18, 14), toon('#FFD9B0')), [1.15, 1.15, 1.15])
    head.position.y = 15
    const hair = outline(new THREE.Mesh(new THREE.SphereGeometry(9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#3B2A22')), [1.12, 1.1, 1.12])
    hair.position.set(0, 16, 3)
    hair.rotation.x = 0.5
    swing.add(body, shorts, foot, head, hair)
    for (const k of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * 3.6, 21, -6)
      swing.add(eye)
    }
    swing.position.y = 32
    g.add(swing)
    g.swing = swing
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.rods3 = PLAYERS.map(pl => this.rods.map(rod => {
      const g = new THREE.Group()
      const bar = outline(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, this.W + 80, 14), toon('#D5DBE8')), [1.4, 1, 1.4])
      bar.rotation.z = Math.PI / 2
      bar.castShadow = true
      const grip = outline(new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 26, 16), toon(PLAYER_COLOR[pl])), [1.15, 1.06, 1.15])
      grip.rotation.z = Math.PI / 2
      grip.position.x = (pl ? -1 : 1) * (this.W / 2 + 4)
      g.add(bar, grip)
      g.bar = bar
      return v.add(g)
    }))
    this.men3 = PLAYERS.map(pl => this.men[pl].map(() => v.add(this.man3(pl))))
    this.ball3 = v.add(ball('#FFFFFF', R, spots('#FFFFFF', '#24213B', 10, 0.07)))
    this.roll3 = rolling(this.ball3, R)
    this.trail3 = v.trail('#FFFFFF', R)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, b = this.ball
    for (const pl of PLAYERS) {
      const p = this.p[pl], k = (t - p.kick) / KICK, a = k < 0 || k > 1 ? 0 : k < 0.2 ? -0.5 * (k / 0.2) : k < 0.55 ? -0.5 + 1.75 * ((k - 0.2) / 0.35) : 1.25 * (1 - (k - 0.55) / 0.45)
      this.rods.forEach((rod, i) => {
        const g = this.rods3[pl][i]
        v.at(g, this.sp(this.W / 2 + p.x, rod.y, pl), 32)
      })
      this.men[pl].forEach((m, i) => {
        const g = this.men3[pl][i]
        v.at(g, { x: m.x, y: m.y })
        g.swing.rotation.x = -a
      })
    }
    v.at(this.ball3, b)
    this.roll3(b)
    this.trail3(b, 0, this.phase === 'play')
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.H * 0.54, 22, 36)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id === null) {
      p.id = id
      p.from = this.lp(x, y, pl).x
      p.base = p.x
      p.moved = 0
      p.down = this.time
    } else this.kick(pl)
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl], l = this.lp(x, y, pl)
    if (p.id === null) return this.touchDown(id, x, y, pl)
    if (p.id !== id) return
    p.moved = Math.max(p.moved, Math.abs(l.x - p.from))
    p.want = Math.max(-this.limit, Math.min(this.limit, p.base + (l.x - p.from) * 1.15))
    if (Math.abs(p.base + (l.x - p.from) * 1.15) > this.limit) {
      p.base = p.want
      p.from = l.x
    }
  }

  touchUp(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== id) return
    p.id = null
    // A short tap with the only finger down kicks too.
    if (p.moved < 10 && this.time - p.down < 0.25) this.kick(pl)
  }

  kick(pl) {
    const p = this.p[pl]
    if (this.time - p.kick < KICK + 0.05) return
    p.kick = this.time
    sfx('tick')
  }

  tick(dt) {
    const b = this.ball
    for (const pl of PLAYERS) {
      const p = this.p[pl], was = p.x
      p.x += Math.max(-900 * dt, Math.min(900 * dt, (p.want - p.x) * Math.min(1, dt * 24)))
      const speed = this.sv((p.x - was) / Math.max(dt, 0.001), 0, pl).x
      for (const m of this.men[pl]) m.vx = speed
    }
    this.place()
    if (this.phase !== 'play') return
    const free = this.shot && this.time < this.shot.until ? this.shot.pl : null
    b.mask = WALL | (free === 0 ? 0 : MEN[0]) | (free === 1 ? 0 : MEN[1])
    for (const pl of PLAYERS) {
      const p = this.p[pl], k = this.time - p.kick
      if (k < 0.04 || k > 0.15) continue
      for (const m of this.men[pl]) {
        const l = this.lp(b.x, b.y, pl), dx = l.x - (this.W / 2 + p.x + m.dx), dy = l.y - m.rod.y
        if (Math.abs(dx) > MAN + R || dy < -8 || dy > MAN + R + 12 || this.time - m.last < 0.25) continue
        m.last = this.time
        // A shot flies past the kicker's own men.
        this.shot = { pl, until: this.time + 0.6 }
        const s = this.sv(dx * 13 + (Math.random() - 0.5) * 40, SHOT, pl)
        b.vx = s.x
        b.vy = s.y
        this.spark(b.x, b.y, 0.9, C.yellow)
        sfx('hit')
        buzz(16)
      }
    }
    clampSpeed(b, 950)
    // A ball nobody can reach gets a little push.
    if (Math.hypot(b.vx, b.vy) < 40) {
      this.still += dt
      if (this.still > 1.2) {
        this.still = 0
        const a = Math.random() * Math.PI * 2
        b.vx = Math.cos(a) * 190
        b.vy = Math.sin(a) * 190
        this.puff(b.x, b.y, '#FFFFFF', 8, 4)
      }
    } else this.still = 0
    const y = this.lp(b.x, b.y, 0).y
    if (y < -R) this.scored(1)
    else if (y > this.H * 2 + R) this.scored(0)
  }

  scored(pl) {
    const b = this.ball
    this.phase = 'goal'
    this.score[pl]++
    this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
    this.pop('GOAL!', { players: [pl], size: 60, color: C.yellow })
    this.pop('Oops!', { players: [other(pl)], size: 40 })
    buzz(40)
    b.vx = b.vy = 0
    if (this.score[pl] >= WIN) return this.finish(pl)
    this.after(1.2, () => this.serve(other(pl)))
  }
}

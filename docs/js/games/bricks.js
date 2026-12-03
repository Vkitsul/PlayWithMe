// Brick Buster: a wall stands between the two players. Break through with your ball and send it past the other paddle.
// Bricks grow back, star bricks give one more ball. First to 7.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { THREE, View3D, Pieces, ball, block, outline, toon } from '../three-kit.js'

const WIN = 7, COLS = 7, ROWS = 6, R = 10, PAD = 88, PAD_Y = 74, SPEED = 330, BACK = 2.2, BH = 27
const COLORS = ['#FF6FB0', '#FF9240', '#FFD23F', '#5ED67A', '#3FC7E8', '#9B6BE8']

export class BrickBuster extends Scene {
  get hint() { return 'Drag your paddle · break the wall, beat the other side' }

  build() {
    this.score = [0, 0]
    this.bw = this.W / COLS
    this.x0 = this.field.x
    this.y0 = this.midY - (ROWS * BH) / 2
    this.bricks = Array.from({ length: COLS * ROWS }, (_, i) => ({ i, on: true, star: false, t0: -9 }))
    this.stars(3)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, id: null, hit: -9 }))
    this.balls = []
    this.regrow = BACK
    this.running = false
    this.trail = []
  }

  stars(n) {
    const pool = this.bricks.filter(b => b.on && !b.star && b.i >= COLS && b.i < COLS * (ROWS - 1)).sort(() => Math.random() - 0.5)
    for (const b of pool.slice(0, n)) b.star = true
  }

  begin() {
    this.running = true
    for (const pl of PLAYERS) this.serve(pl)
  }

  serve(pl) {
    const p = this.sp(this.p[pl].x, PAD_Y + 26, pl), a = (Math.random() - 0.5) * 0.9, v = this.sv(Math.sin(a) * SPEED, Math.cos(a) * SPEED, pl)
    this.balls.push({ x: p.x, y: p.y, vx: v.x, vy: v.y, owner: pl, t0: this.time })
  }

  rect(b) { return { x: this.x0 + (b.i % COLS) * this.bw, y: this.y0 + Math.floor(b.i / COLS) * BH, w: this.bw, h: BH } }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    const f = this.field
    box(ctx, f.x - 6, f.y - 2, f.w + 12, f.h + 4, '#1D2560', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < 60; i++) {
      circle(ctx, f.x + ((i * 83) % f.w), f.y + ((i * 197) % f.h), 1 + (i % 3) * 0.6)
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fill()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const g = ctx.createLinearGradient(0, 0, 0, 120)
      g.addColorStop(0, PLAYER_COLOR[pl] + '99')
      g.addColorStop(1, PLAYER_COLOR[pl] + '00')
      ctx.fillStyle = g
      ctx.fillRect(-4, 2, this.W + 8, 118)
    })
  }

  brick3(kind) {
    const g = block(kind === 'star' ? '#FFF6D8' : COLORS[kind], this.bw - 5, 18, BH - 5)
    const s = new THREE.Mesh(new THREE.BoxGeometry(this.bw * 0.5, 1, 4), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 }))
    s.position.set(-this.bw * 0.1, 18.6, -BH * 0.22)
    if (kind !== 'star') g.add(s)
    else {
      const shape = new THREE.Shape()
      for (let i = 0; i < 10; i++) shape[i ? 'lineTo' : 'moveTo'](Math.sin((i * Math.PI) / 5) * (i % 2 ? 4.4 : 9.5), Math.cos((i * Math.PI) / 5) * (i % 2 ? 4.4 : 9.5))
      const star = outline(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false }), toon('#FFC93D')), [1.25, 1.25, 1.2])
      star.rotation.x = -Math.PI / 2
      star.position.y = 19
      g.add(star)
    }
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.bricks3 = new Pieces(v, k => this.brick3(k))
    this.balls3 = new Pieces(v, pl => ball(pl ? '#FF8A96' : '#7FB2FF', R))
    this.pads3 = PLAYERS.map(pl => {
      const g = new THREE.Group(), bar = block(PLAYER_COLOR[pl], PAD, 16, 22)
      g.add(bar)
      for (const k of [-1, 1]) {
        const cap = outline(new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 18, 22), toon('#FFFDF7')), [1.16, 1.1, 1.16])
        cap.position.set(k * (PAD / 2 - 6), 9, 0)
        cap.castShadow = true
        g.add(cap)
      }
      g.rotation.y = this.angle(pl)
      return v.add(g)
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const q of this.trail) {
      circle(ctx, q.x, q.y, R * Math.max(0, 1 - (t - q.t) / 0.22))
      ctx.globalAlpha = 0.35
      ctx.fillStyle = PLAYER_COLOR[q.owner]
      ctx.fill()
      ctx.globalAlpha = 1
    }
    this.bricks3.begin()
    for (const b of this.bricks) {
      if (!b.on) continue
      const r = this.rect(b), k = Math.min(1, (t - b.t0) / 0.3)
      this.bricks3.put(b.star ? 'star' : Math.floor(b.i / COLS) % COLORS.length, { x: r.x + r.w / 2, y: r.y + r.h / 2 }, b.star ? Math.abs(Math.sin(t * 4 + b.i)) * 4 : 0, Math.max(0.01, k))
    }
    this.balls3.begin()
    for (const q of this.balls) this.balls3.put(q.owner, q, 2, Math.min(1, (t - q.t0) / 0.2 + 0.3))
    PLAYERS.forEach(pl => {
      const p = this.p[pl], k = Math.max(0, 1 - (t - p.hit) / 0.18), m = this.pads3[pl]
      v.at(m, this.sp(p.x, PAD_Y - k * 6, pl))
      m.scale.set(1 + k * 0.08, 1, 1 - k * 0.15)
    })
    v.draw(ctx)
    this.drawScore(ctx, this.score, 24, 24)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== null) return
    p.id = id
    p.want = this.lp(x, y, pl).x
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].want = this.lp(x, y, pl).x }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    const t = this.time
    for (const p of this.p) {
      const want = Math.max(PAD / 2, Math.min(this.W - PAD / 2, p.want)), step = 1150 * dt
      p.x += Math.max(-step, Math.min(step, want - p.x))
    }
    this.trail = this.trail.filter(q => t - q.t < 0.22)
    if (!this.running || this.over) return
    const n = 4
    for (const q of [...this.balls]) {
      this.trail.push({ x: q.x, y: q.y, t, owner: q.owner })
      for (let i = 0; i < n && this.balls.includes(q); i++) this.fly(q, dt / n)
    }
    this.regrow -= dt
    if (this.regrow <= 0) {
      this.regrow = BACK
      const gone = this.bricks.filter(b => !b.on && this.balls.every(q => {
        const r = this.rect(b)
        return Math.abs(q.x - r.x - r.w / 2) > r.w || Math.abs(q.y - r.y - r.h / 2) > r.h * 2
      }))
      const b = gone[Math.floor(Math.random() * gone.length)]
      if (b) Object.assign(b, { on: true, t0: t, star: Math.random() < 0.08 })
    }
  }

  fly(q, dt) {
    const f = this.field
    q.x += q.vx * dt
    q.y += q.vy * dt
    if (q.x < f.x + R && q.vx < 0) this.bounce(q, 'x', f.x + R)
    if (q.x > f.x + f.w - R && q.vx > 0) this.bounce(q, 'x', f.x + f.w - R)
    for (const b of this.bricks) {
      if (!b.on) continue
      const r = this.rect(b), nx = Math.max(r.x, Math.min(r.x + r.w, q.x)), ny = Math.max(r.y, Math.min(r.y + r.h, q.y)), dx = q.x - nx, dy = q.y - ny
      if (dx * dx + dy * dy > R * R) continue
      // Bounce off the side it came through.
      const overX = r.w / 2 + R - Math.abs(q.x - r.x - r.w / 2), overY = r.h / 2 + R - Math.abs(q.y - r.y - r.h / 2)
      if (overX < overY) q.vx = Math.abs(q.vx) * Math.sign(q.x - r.x - r.w / 2 || 1)
      else q.vy = Math.abs(q.vy) * Math.sign(q.y - r.y - r.h / 2 || 1)
      this.smash(b, q)
      break
    }
    for (const pl of PLAYERS) {
      const l = this.lp(q.x, q.y, pl), v = this.lv(q, pl)
      if (v.y < 0 && l.y < PAD_Y + 11 + R && l.y > PAD_Y - 12 && Math.abs(l.x - this.p[pl].x) < PAD / 2 + R * 0.7) {
        // Where it lands on the paddle decides the angle.
        const a = ((l.x - this.p[pl].x) / (PAD / 2 + R)) * 1.05, speed = Math.min(620, Math.hypot(q.vx, q.vy) * 1.025 + 3), out = this.sv(Math.sin(a) * speed, Math.cos(a) * speed, pl)
        q.vx = out.x
        q.vy = out.y
        q.owner = pl
        this.p[pl].hit = this.time
        this.spark(q.x, q.y, 0.5, PLAYER_COLOR[pl])
        sfx('tap')
        buzz(10)
      } else if (l.y < 6) return this.goal(q, pl)
    }
    // Never a ball that only goes sideways.
    if (Math.abs(q.vy) < 90) q.vy = 90 * Math.sign(q.vy || (Math.random() - 0.5))
  }

  /** A ball's speed as its player sees it. */
  lv(q, pl) { return pl ? { x: -q.vx, y: q.vy } : { x: q.vx, y: -q.vy } }

  bounce(q, axis, at) {
    q.x = at
    q.vx *= -1
    sfx('tick')
  }

  smash(b, q) {
    const r = this.rect(b), x = r.x + r.w / 2, y = r.y + r.h / 2
    b.on = false
    this.puff(x, y, b.star ? C.yellow : COLORS[Math.floor(b.i / COLS) % COLORS.length], 8, 6)
    sfx('pop')
    if (!b.star) return
    b.star = false
    this.confetti(x, y, [C.yellow, C.white, PLAYER_COLOR[q.owner]], 20)
    if (this.balls.length < 4) this.balls.push({ ...q, x, y, vx: -q.vx, vy: q.vy, t0: this.time })
    this.pop('Extra ball!', { players: [q.owner], size: 34, color: C.yellow, hold: 0.3 })
  }

  goal(q, pl) {
    const w = other(pl)
    this.balls.splice(this.balls.indexOf(q), 1)
    this.score[w]++
    this.confetti(q.x, q.y, [PLAYER_COLOR[w], C.yellow, C.white], 26)
    this.pop('Through!', { players: [w], size: 40, color: C.yellow, hold: 0.3 })
    this.shake(8)
    sfx('boom')
    buzz(34)
    if (this.score[w] >= WIN) return this.finish(w)
    if (this.balls.length < 2) this.after(0.8, () => !this.over && this.balls.length < 2 && this.serve(pl))
  }
}

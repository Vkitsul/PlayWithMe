// Mini golf: both players putt the same hole at the same time, each in their own half.
// Pull back and let go to putt. Five holes; fewest strokes wins.

import { Scene, PLAYERS, leader, buzz } from '../engine.js'
import { World, speed } from '../physics.js'
import { C, PLAYER_COLOR, disc, box, seg, label, circle } from '../draw.js'
import { THREE, View3D, ball, puck, block, toon, outline } from '../three-kit.js'

const WALL = 1, BALL = 2
const BALL_R = 7, CUP_R = 11, MAX_STROKES = 8, MAX_PULL = 140
// Holes in local units: x as a fraction of the width, y of the half's height (0 = own edge, 1 = center line).
const HOLES = [
  { par: 2, tee: [0.5, 0.12], cup: [0.5, 0.84] },
  { par: 3, tee: [0.5, 0.12], cup: [0.5, 0.86], walls: [[0.22, 0.5, 0.78, 0.5]] },
  { par: 3, tee: [0.5, 0.12], cup: [0.5, 0.88], bumpers: [[0.3, 0.45, 0.07], [0.7, 0.45, 0.07], [0.5, 0.66, 0.08]] },
  { par: 4, tee: [0.15, 0.12], cup: [0.17, 0.86], walls: [[0, 0.38, 0.68, 0.38], [0.32, 0.66, 1, 0.66]] },
  { par: 3, tee: [0.5, 0.1], cup: [0.5, 0.88], sand: [[0.2, 0.34, 0.6, 0.18]], water: [[0, 0.6, 0.32, 0.15], [0.68, 0.6, 0.32, 0.15]] },
]
const NAMES = { '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }

export class MiniGolf extends Scene {
  get hint() { return 'Pull back and let go · fewest strokes wins' }

  build() {
    this.hole = 0
    this.totals = [0, 0]
    this.loadHole()
  }

  get def() { return HOLES[this.hole] }
  /** Local point from hole units. */
  at([u, v]) { return { x: u * this.W, y: v * this.H } }
  inRect(p, [u, v, w, h]) { return p.x > u * this.W && p.x < (u + w) * this.W && p.y > v * this.H && p.y < (v + h) * this.H }

  loadHole() {
    const d = this.def, { W, H } = this
    this.world = new World()
    this.next = false
    for (const pl of PLAYERS) {
      this.wall(0, 0, W, 0, pl, WALL)
      this.wall(0, 0, 0, H, pl, WALL)
      this.wall(W, 0, W, H, pl, WALL)
      for (const [x1, y1, x2, y2] of d.walls || []) this.wall(x1 * W, y1 * H, x2 * W, y2 * H, pl, WALL)
      for (const [u, v, r] of d.bumpers || []) this.world.body({ ...this.sp(u * W, v * H, pl), r: r * W, m: Infinity, e: 0.9, cat: WALL, mask: BALL })
    }
    this.world.seg(this.field.x, this.midY, this.field.x + W, this.midY, WALL)
    this.players = PLAYERS.map(pl => {
      const tee = this.at(d.tee)
      const ball = this.world.body({ ...this.sp(tee.x, tee.y, pl), r: BALL_R, m: 1, e: 0.75, damping: 1.3, cat: BALL, mask: WALL })
      return { pl, ball, strokes: 0, done: false, last: { x: ball.x, y: ball.y }, aim: null, dir: { x: 0, y: 0 }, power: 0, scale: 1 }
    })
    if (this.bg) this.paintBackground()
  }

  drawStatic(ctx) {
    const d = this.def, { W, H } = this
    this.ground(ctx, 'forest')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, 0, 0, W, H, '#5DC77D', { stroke: '#8A5A3B', line: 8 })
      // Mown in a checkered pattern, with daisies along the edges.
      const q = W / 8
      for (let i = 0; i < 8; i++) for (let j = 0; j * q < H; j++) if ((i + j) % 2) box(ctx, i * q, j * q, q, Math.min(q, H - j * q), 'rgba(255,255,255,0.1)')
      for (let i = 0; i < 12; i++) {
        const x = i % 2 ? 10 + ((i * 13) % 14) : W - 10 - ((i * 17) % 14), y = ((i * 83) % (H - 40)) + 20
        for (let k = 0; k < 5; k++) {
          circle(ctx, x + Math.cos(k * 1.257) * 3.4, y + Math.sin(k * 1.257) * 3.4, 2.4)
          ctx.fillStyle = i % 3 ? '#FFFDF7' : '#FFB7C9'
          ctx.fill()
        }
        circle(ctx, x, y, 2.2)
        ctx.fillStyle = '#FFC93D'
        ctx.fill()
      }
      for (const [u, v, w, h] of d.sand || []) box(ctx, u * W, v * H, w * W, h * H, '#F3D9A4', { stroke: '#D8B878', line: 3, r: 18 })
      for (const [u, v, w, h] of d.water || []) {
        box(ctx, u * W, v * H, w * W, h * H, '#4FB3E8', { stroke: '#2E88C0', line: 3, r: 14 })
        for (let k = 1; k <= 2; k++) {
          const y = (v + (h * k) / 3) * H
          seg(ctx, (u + 0.06) * W, y, (u + w - 0.06) * W, y, 'rgba(255,255,255,0.6)', 2)
        }
      }
      for (const [x1, y1, x2, y2] of d.walls || []) {
        seg(ctx, x1 * W, y1 * H, x2 * W, y2 * H, C.ink, 12)
        seg(ctx, x1 * W, y1 * H, x2 * W, y2 * H, '#C98A55', 7)
      }
      for (const [u, v, r] of d.bumpers || []) {
        disc(ctx, u * W, v * H, r * W, C.pink, 3, false)
        circle(ctx, u * W, v * H, r * W * 0.55)
        ctx.fillStyle = C.white
        ctx.fill()
      }
      const tee = this.at(d.tee), cup = this.at(d.cup)
      box(ctx, tee.x - 12, tee.y - 4, 24, 8, 'rgba(255,255,255,0.7)', { r: 4 })
      disc(ctx, cup.x, cup.y, CUP_R + 3, '#3E9E5E', 0, false)
      disc(ctx, cup.x, cup.y, CUP_R, C.ink, 0, false)
    })
    seg(ctx, 0, this.midY, this.w, this.midY, '#8A5A3B', 8)
  }

  /** Walls, bumpers and flags for the current hole. */
  buildCourse3D(v) {
    if (this.course3) v.scene.remove(this.course3)
    const course = this.course3 = new THREE.Group(), d = this.def, { W, H } = this
    v.scene.add(course)
    const add = obj => course.add(obj)
    for (const pl of PLAYERS) {
      for (const [x1, y1, x2, y2] of d.walls || []) {
        const wall = v.wall('#C98A55', this.sp(x1 * W, y1 * H, pl), this.sp(x2 * W, y2 * H, pl), 8, 14)
        add(wall)
      }
      for (const [u, vv, r] of d.bumpers || []) add(v.at(puck(C.pink, r * W, 16), this.sp(u * W, vv * H, pl)))
      // Flag: a pole standing in the cup, with a pennant in the player's color.
      const cup = this.sp(this.at(d.cup).x, this.at(d.cup).y, pl)
      const flag = v.at(new THREE.Group(), cup)
      const pole = outline(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 70, 8), toon('#FFFFFF')), [1.8, 1.01, 1.8])
      pole.position.y = 35
      pole.castShadow = true
      flag.add(pole)
      // Seen from above a hanging pennant is only a line, so this one flies flat at the top of the pole.
      const cloth = block(PLAYER_COLOR[pl], 28, 3, 18)
      cloth.position.set(14, 68, 0)
      flag.add(cloth)
      flag.rotation.y = pl === 0 ? 0.6 : 0.6 + Math.PI
      add(flag)
    }
    this.course3Hole = this.hole
  }

  draw(ctx) {
    const d = this.def
    const v = (this.v3 ??= new View3D(this))
    if (this.course3Hole !== this.hole) {
      v.refresh()
      this.buildCourse3D(v)
    }
    this.balls3 ??= this.players.map(() => v.add(ball(C.white, BALL_R)))
    this.players.forEach((s, i) => {
      v.at(this.balls3[i], s.ball)
      this.balls3[i].scale.setScalar(s.scale)
      this.balls3[i].visible = s.scale > 0.05
    })
    v.draw(ctx)
    for (const s of this.players) {
      const pl = s.pl, angle = this.angle(pl), b = s.ball
      if (s.aim && s.power > 0) {
        const len = 24 + s.power * 90
        ctx.save()
        ctx.setLineDash([6, 5])
        const hot = `hsl(${50 - s.power * 50}, 95%, 55%)`
        seg(ctx, b.x, b.y, b.x + s.dir.x * len, b.y + s.dir.y * len, hot, 4)
        ctx.restore()
        disc(ctx, b.x + s.dir.x * len, b.y + s.dir.y * len, 5, hot, 2, false)
      }
      const hud = this.sp(this.W / 2, 14, pl)
      label(ctx, `Hole ${this.hole + 1}/${HOLES.length} · Par ${d.par} · Strokes ${s.strokes} · Total ${this.totals[pl]}`,
        hud.x, hud.y, 13, { angle, fill: C.white, outline: C.ink })
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.players[pl]
    if (s.done || s.aim || speed(s.ball) > 0) return
    s.aim = { id, x, y }
    s.power = 0
  }

  touchMove(id, x, y, pl) {
    const s = this.players[pl]
    if (s.aim?.id !== id) return
    const px = s.aim.x - x, py = s.aim.y - y, len = Math.hypot(px, py)
    s.power = len < 8 ? 0 : Math.min(len, MAX_PULL) / MAX_PULL
    if (len >= 8) s.dir = { x: px / len, y: py / len }
  }

  touchUp(id, x, y, pl) {
    const s = this.players[pl]
    if (s.aim?.id !== id) return
    s.aim = null
    if (s.power < 0.05) return
    const b = s.ball, v = 60 + s.power * 820
    s.last = { x: b.x, y: b.y }
    b.vx = s.dir.x * v
    b.vy = s.dir.y * v
    s.strokes++
    s.power = 0
    buzz(12)
  }

  tick() {
    const d = this.def
    for (const s of this.players) {
      if (s.done) continue
      const b = s.ball, p = this.lp(b.x, b.y, s.pl)
      b.damping = (d.sand || []).some(r => this.inRect(p, r)) ? 5 : 1.3
      if ((d.water || []).some(r => this.inRect(p, r))) {
        Object.assign(b, s.last, { vx: 0, vy: 0 })
        s.strokes++
        this.pop('Splash! +1', { players: [s.pl], size: 34, hold: 0.4 })
        buzz(40)
        continue
      }
      const cup = this.at(d.cup), dist = Math.hypot(p.x - cup.x, p.y - cup.y)
      if (dist < CUP_R) {
        if (speed(b) < 320) {
          this.sink(s, cup)
          continue
        }
        // Too fast: it lips over the cup and loses some speed.
        b.vx *= 0.9
        b.vy *= 0.9
      }
      if (speed(b) < 6) {
        b.vx = b.vy = 0
        if (s.strokes >= MAX_STROKES) {
          s.done = true
          this.pop('Max strokes', { players: [s.pl], size: 30 })
        }
      }
    }
    if (!this.next && this.players.every(s => s.done)) {
      this.next = true
      this.players.forEach(s => (this.totals[s.pl] += s.strokes))
      this.after(1.6, () => {
        if (this.hole === HOLES.length - 1) this.finish(leader(this.totals.map(t => -t)))
        else {
          this.hole++
          this.loadHole()
          this.pop(`Hole ${this.hole + 1}`, { size: 44, color: C.yellow, hold: 0.5 })
        }
      })
    }
  }

  sink(s, cup) {
    const b = s.ball, to = this.sp(cup.x, cup.y, s.pl)
    s.done = true
    b.on = false
    Object.assign(b, { x: to.x, y: to.y, vx: 0, vy: 0 })
    this.tween(s, 'scale', 0, 0.25)
    const diff = s.strokes - this.def.par
    const name = s.strokes === 1 ? 'Hole in one!' : NAMES[diff] ?? (diff < 0 ? 'Amazing!' : `+${diff}`)
    this.pop(name, { players: [s.pl], size: 40, color: diff <= 0 ? C.yellow : C.white })
    if (diff <= 0) this.confetti(to.x, to.y, [PLAYER_COLOR[s.pl], C.white, C.yellow])
    buzz(30)
    const other = this.players[1 - s.pl]
    if (!other.done) this.pop('Waiting…', { players: [s.pl], at: { x: this.W / 2, y: this.H * 0.3 }, size: 24, hold: 1 })
  }
}

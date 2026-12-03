// Turn-based 8-ball on one table that fills the screen. Blue owns the blue balls, Red the red ones.
// The shooter drags back anywhere in their own half and lets go, like a slingshot.

import { Scene, BLUE, RED, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, disc, box, seg, label, circle } from '../draw.js'
import { THREE, View3D, ball, toon, outline, rolling, canvasTexture } from '../three-kit.js'
import { speed } from '../physics.js'
import { PoolRules } from '../rules.js'

const WALL = 1, BALL = 2
const MAX_PULL = 170

export class Pool extends Scene {
  get hint() { return 'Pull back and let go · pot your color, then the black' }

  build() {
    const { field: f, W } = this
    this.turn = Math.random() < 0.5 ? BLUE : RED
    this.table = { x: f.x + 18, y: f.y + 18, w: f.w - 36, h: f.h - 36 }
    const t = this.table
    this.r = Math.min(t.w / 24, 11)
    const r = this.r
    this.moving = false
    this.potted = []
    this.ownLeftBefore = 0
    this.aim = null
    this.dir = { x: 0, y: 1 }
    this.power = 0

    // Cushions leave gaps at the six pockets; a ball whose center leaves the table is potted.
    const g = r * 1.7, s = r * 1.2, midY = t.y + t.h / 2, right = t.x + t.w, bottom = t.y + t.h
    this.pockets = [
      { x: t.x, y: t.y }, { x: right, y: t.y }, { x: t.x, y: bottom }, { x: right, y: bottom },
      { x: t.x, y: midY }, { x: right, y: midY },
    ]
    const cushions = [
      [t.x + g, t.y, right - g, t.y], [t.x + g, bottom, right - g, bottom],
      [t.x, t.y + g, t.x, midY - s], [t.x, midY + s, t.x, bottom - g],
      [right, t.y + g, right, midY - s], [right, midY + s, right, bottom - g],
    ]
    for (const c of cushions) this.world.seg(...c, WALL)
    this.cushions = cushions
    for (const c of [[f.x, f.y, f.x + f.w, f.y], [f.x + f.w, f.y, f.x + f.w, f.y + f.h],
      [f.x + f.w, f.y + f.h, f.x, f.y + f.h], [f.x, f.y + f.h, f.x, f.y]]) this.world.seg(...c, WALL)

    // Triangle on the far side from the breaker, apex pointing at them, black in the middle.
    this.balls = []
    const rows = [[BLUE], [RED, BLUE], [BLUE, 'eight', RED], [RED, BLUE, RED, BLUE], [BLUE, RED, BLUE, RED, RED]]
    const d = r * 2 + 0.5
    rows.forEach((row, i) => row.forEach((kind, j) => {
      this.addBall(kind, this.sp(W / 2 + (j - i / 2) * d, f.h * 0.7 + i * d * 0.866, this.turn))
    }))
    this.cue = this.addBall('cue', this.sp(W / 2, f.h * 0.24, this.turn))
  }

  addBall(kind, p) {
    const b = this.world.body({ ...p, r: this.r, m: 1, e: 0.93, damping: 1.1, cat: BALL, mask: WALL | BALL, kind, onTable: true })
    this.balls.push(b)
    return b
  }

  begin() { this.pop('Break!', { players: [this.turn], size: 40, color: C.yellow }) }

  drawStatic(ctx) {
    const { field: f, table: t, r } = this
    this.scenery(ctx, 'tables', 'cafe')
    box(ctx, f.x, f.y, f.w, f.h, '#9C5B35', { stroke: C.ink, line: 4, r: 24 })
    box(ctx, f.x + 4, f.y + 4, f.w - 8, 5, 'rgba(255,220,170,0.4)', { r: 3 })
    box(ctx, t.x, t.y, t.w, t.h, '#1B9C77', { stroke: C.ink, line: 3, r: 4 })
    const glow = ctx.createRadialGradient(t.x + t.w / 2, t.y + t.h / 2, 10, t.x + t.w / 2, t.y + t.h / 2, t.h * 0.56)
    glow.addColorStop(0, 'rgba(120,255,200,0.28)')
    glow.addColorStop(1, 'rgba(0,50,50,0.28)')
    ctx.fillStyle = glow
    ctx.fillRect(t.x + 1.5, t.y + 1.5, t.w - 3, t.h - 3)
    // Cushions, the head strings and their spots.
    box(ctx, t.x + 3, t.y + 3, t.w - 6, t.h - 6, null, { stroke: 'rgba(5,70,55,0.5)', line: 5, r: 3 })
    for (const k of [0.25, 0.75]) {
      seg(ctx, t.x + 6, t.y + t.h * k, t.x + t.w - 6, t.y + t.h * k, 'rgba(255,255,255,0.1)', 2)
      circle(ctx, t.x + t.w / 2, t.y + t.h * k, 3)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fill()
    }
    seg(ctx, t.x, t.y + t.h / 2, t.x + t.w, t.y + t.h / 2, 'rgba(255,255,255,0.12)', 2)
    ctx.fillStyle = '#FFE9C7'
    for (let i = 1; i < 8; i++) {
      if (i === 4) continue
      for (const x of [f.x + 9, f.x + f.w - 9]) { circle(ctx, x, t.y + (t.h * i) / 8, 2.5); ctx.fill() }
    }
    for (let i = 1; i < 4; i++) {
      for (const y of [f.y + 9, f.y + f.h - 9]) { circle(ctx, t.x + (t.w * i) / 4, y, 2.5); ctx.fill() }
    }
    for (const p of this.pockets) {
      circle(ctx, p.x, p.y, r * 1.6)
      ctx.fillStyle = '#0E0F1C'
      ctx.fill()
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }

  draw(ctx) {
    this.draw3D(ctx)
    const { W, r } = this
    // Whose turn: a pulsing bar on the shooter's rail, and remaining balls in each player's margin.
    for (const pl of PLAYERS) {
      const alpha = pl === this.turn ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
      this.local(ctx, pl, () => {
        ctx.globalAlpha = alpha
        box(ctx, W * 0.25, 3, W * 0.5, 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 5 })
        ctx.globalAlpha = 1
        const left = this.balls.filter(b => b.onTable && b.kind === pl).length
        for (let i = 0; i < 7; i++) {
          ctx.globalAlpha = i < left ? 1 : 0.2
          disc(ctx, W - 10 - i * 15, this.notch ? -8 : -this.field.y / 2, 5, PLAYER_COLOR[pl], 2, false)
        }
        ctx.globalAlpha = 1
      })
    }
    if (this.aim && this.power > 0) this.drawAim(ctx)
  }

  build3D() {
    const v = new View3D(this), r = this.r
    // Cushions stand up along the table's edges, with gaps at the pockets.
    const t = this.table
    for (const [ax, ay, bx, by] of this.cushions) {
      const nx = ax === bx ? (ax === t.x ? -1 : 1) : 0, ny = ay === by ? (ay === t.y ? -1 : 1) : 0
      v.wall('#2E9C63', { x: ax + nx * 6, y: ay + ny * 6 }, { x: bx + nx * 6, y: by + ny * 6 }, 12, 12)
    }
    const eight = canvasTexture(256, 128, (c, w, h) => {
      c.fillStyle = '#2A2840'
      c.fillRect(0, 0, w, h)
      for (const cx of [w * 0.25, w * 0.75]) {
        c.fillStyle = '#FFFFFF'
        c.beginPath()
        c.ellipse(cx, h / 2, 26, 30, 0, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = C.ink
        c.font = '900 40px ui-rounded, system-ui, sans-serif'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('8', cx, h / 2 + 2)
      }
    })
    for (const b of this.balls) {
      const fill = b.kind === 'cue' ? '#FFFBF0' : b.kind === 'eight' ? '#FFFFFF' : PLAYER_COLOR[b.kind]
      b.mesh = v.add(ball(fill, r, b.kind === 'eight' ? eight : null))
      b.roll = rolling(b.mesh, r)
    }
    // Cue stick: tip at the group's origin, the rest stretching back along -x.
    this.stick3 = new THREE.Group()
    const shaft = outline(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.6, 230, 12), toon('#EDC27E')), [1.4, 1.01, 1.4])
    shaft.rotation.z = Math.PI / 2
    shaft.position.x = -115
    shaft.castShadow = true
    this.stick3.add(shaft)
    v.add(this.stick3)
    return v
  }

  draw3D(ctx) {
    const v = (this.v3 ??= this.build3D())
    for (const b of this.balls) {
      let p = b, scale = 1, sink = 0
      if (!b.onTable) {
        const k = b.potAt === undefined ? 1 : Math.min(1, (this.time - b.potAt) / 0.25)
        p = { x: b.x + (b.pocket.x - b.x) * k, y: b.y + (b.pocket.y - b.y) * k }
        scale = 1 - 0.5 * k
        sink = k * this.r * 2.5
      }
      b.mesh.visible = b.onTable || (b.potAt !== undefined && this.time - b.potAt < 0.25)
      v.at(b.mesh, p, -sink)
      b.mesh.scale.setScalar(scale)
      b.roll(p)
    }
    const aiming = this.aim && this.power > 0
    this.stick3.visible = !!aiming
    if (aiming) {
      const gap = this.r + 4 + this.power * 50
      v.at(this.stick3, { x: this.cue.x - this.dir.x * gap, y: this.cue.y - this.dir.y * gap }, this.r + 4)
      this.stick3.rotation.set(0, -Math.atan2(this.dir.y, this.dir.x), 0.12)
    }
    v.draw(ctx)
  }

  drawAim(ctx) {
    const { cue, dir, power, r } = this
    const len = this.aimLength(cue, dir)
    ctx.save()
    ctx.setLineDash([7, 6])
    seg(ctx, cue.x + dir.x * r, cue.y + dir.y * r, cue.x + dir.x * len, cue.y + dir.y * len, 'rgba(255,255,255,0.8)', 2.5)
    ctx.restore()
    circle(ctx, cue.x + dir.x * len, cue.y + dir.y * len, r)
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  /** How far the cue ball travels along `d` before touching a ball or a cushion. */
  aimLength(o, d) {
    const t = this.table, r = this.r
    const minX = t.x + r, maxX = t.x + t.w - r, minY = t.y + r, maxY = t.y + t.h - r
    let best = Infinity
    if (d.x > 0) best = Math.min(best, (maxX - o.x) / d.x)
    else if (d.x < 0) best = Math.min(best, (minX - o.x) / d.x)
    if (d.y > 0) best = Math.min(best, (maxY - o.y) / d.y)
    else if (d.y < 0) best = Math.min(best, (minY - o.y) / d.y)
    for (const b of this.balls) {
      if (!b.onTable || b === this.cue) continue
      const along = (b.x - o.x) * d.x + (b.y - o.y) * d.y
      if (along <= 0) continue
      const perp2 = (b.x - o.x) ** 2 + (b.y - o.y) ** 2 - along * along
      const reach = 4 * r * r
      if (perp2 < reach) best = Math.min(best, along - Math.sqrt(reach - perp2))
    }
    return Math.max(best, 0)
  }

  touchDown(id, x, y, pl) {
    if (pl !== this.turn || this.moving || this.aim || !this.cue.onTable) return
    this.aim = { id, x, y }
    this.power = 0
  }

  touchMove(id, x, y) {
    if (this.aim?.id !== id) return
    const px = this.aim.x - x, py = this.aim.y - y
    const len = Math.hypot(px, py)
    if (len < 10) {
      this.power = 0
      return
    }
    this.dir = { x: px / len, y: py / len }
    this.power = Math.min(len, MAX_PULL) / MAX_PULL
  }

  touchUp(id) {
    if (this.aim?.id !== id) return
    this.aim = null
    if (this.power < 0.04) return
    const v = 80 + this.power * 1550
    this.cue.vx = this.dir.x * v
    this.cue.vy = this.dir.y * v
    this.moving = true
    this.potted = []
    this.ownLeftBefore = this.balls.filter(b => b.onTable && b.kind === this.turn).length
    buzz(this.power > 0.6 ? 30 : 15)
    this.power = 0
  }

  tick() {
    if (!this.moving) return
    const t = this.table
    let still = true
    for (const b of this.balls) {
      if (!b.onTable) continue
      if (b.x < t.x || b.x > t.x + t.w || b.y < t.y || b.y > t.y + t.h) {
        this.pot(b)
        continue
      }
      if (speed(b) < 14) b.vx = b.vy = 0
      else still = false
    }
    if (still) {
      this.moving = false
      this.resolveShot()
    }
  }

  pot(b) {
    b.onTable = false
    b.on = false
    b.vx = b.vy = 0
    b.potAt = this.time
    b.pocket = this.pockets.reduce((a, p) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? p : a))
    this.potted.push(b.kind)
    buzz(10)
  }

  resolveShot() {
    const out = PoolRules.resolve(this.turn, this.potted, this.ownLeftBefore)
    if (out.win !== undefined) {
      this.pop(out.win === this.turn ? '8-BALL!' : 'Black too soon!', { size: 40, color: C.yellow, hold: 0.9 })
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[out.win], C.white, C.yellow], 50)
      this.finish(out.win)
      return
    }
    if (out.keep) this.pop('Again!', { players: [this.turn], size: 38, color: C.yellow })
    else {
      if (out.foul) {
        this.pop('Foul!', { players: [this.turn], size: 40 })
        buzz(80)
      }
      this.turn = other(this.turn)
      this.pop('Your turn', { players: [this.turn], size: 34 })
    }
    if (!this.cue.onTable) this.respotCue()
  }

  /** After a scratch the cue ball comes back on the next shooter's side, in the first free spot. */
  respotCue() {
    const { r, W } = this
    let lx = W / 2, ly = this.field.h * 0.24
    let spot = this.sp(lx, ly, this.turn)
    while (this.balls.some(b => b.onTable && b !== this.cue && Math.hypot(b.x - spot.x, b.y - spot.y) < r * 2.2)) {
      lx += r * 2.4
      if (lx > W - 30) {
        lx = 30
        ly += r * 2.4
      }
      spot = this.sp(lx, ly, this.turn)
    }
    Object.assign(this.cue, spot, { vx: 0, vy: 0, on: true, onTable: true, potAt: undefined })
  }
}

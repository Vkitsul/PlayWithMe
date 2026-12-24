// Feather Duel: one feather floats between you. Tap beside it and a puff of air pushes it away from your finger, the
// closer the stronger. You can only puff from your own half, and it always drifts towards the nearer end, faster the
// longer the rally lasts. Let it land at your end and they score. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'

export const GOAL = 5, REACH = 130, PUFF = 420, PULL = 45, GROW = 50, DRAG = 1.1, MAX = 520, REST = 0.35, SIDE = 24, LAND = 70

/** The push a tap at (x, y) gives a feather at (fx, fy): away from the finger, nothing beyond REACH. */
export function puff(fx, fy, x, y) {
  const d = Math.hypot(fx - x, fy - y)
  if (d > REACH) return null
  const k = (PUFF * (1 - (0.6 * d) / REACH)) / (d || 1)
  return d ? { x: (fx - x) * k, y: (fy - y) * k } : { x: 0, y: -Math.sign(y) * PUFF }
}

export class FeatherDuel extends Scene {
  get hint() { return 'Tap beside the feather to puff it away · don’t let it land at your end · first to five' }

  build() {
    this.score = [0, 0]
    this.rest = [0, 0]
    this.puffs = []
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  /** The feather, measured from the middle of the field: +y is towards Blue. It starts off towards `pl`. */
  serve(pl) {
    this.served = this.time
    this.trail = []
    this.f = { x: 0, y: pl === 0 ? 1 : -1, a: 0, w: 0, rock: Math.random() * 6, vx: (Math.random() - 0.5) * 120, vy: pl === 0 ? 70 : -70 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (const pl of PLAYERS) {
      const a = this.sp(0, LAND - 18, pl), b = this.sp(this.W, LAND - 18, pl)
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.lineWidth = 6
      ctx.setLineDash([16, 12])
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.hold || this.time < this.rest[pl]) return
    const f = this.f, p = puff(f.x, f.y, x - this.w / 2, y - this.midY)
    this.rest[pl] = this.time + REST
    this.puffs.push({ x, y, at: this.time })
    sfx(p ? 'shoot' : 'tick')
    if (!p) return
    f.vx += p.x
    f.w += (p.x > 0 ? 1 : -1) * 9 * Math.min(1, Math.hypot(p.x, p.y) / PUFF)
    f.vy += p.y
    const v = Math.hypot(f.vx, f.vy)
    if (v > MAX) (f.vx *= MAX / v), (f.vy *= MAX / v)
  }

  tick(dt) {
    if (this.hold) return
    const f = this.f, edge = this.W / 2 - SIDE
    // It rocks from side to side as it falls and slides the way it leans; a puff sets it spinning.
    f.rock += dt * 3.1
    f.w += ((Math.sin(f.rock) * 0.75 + f.vx * 0.0022 - f.a) * 26 - f.w * 4.2) * dt
    f.a += f.w * dt
    f.vx += Math.sin(f.rock) * 150 * dt
    this.trail.push({ x: f.x, y: f.y, at: this.time })
    this.trail = this.trail.filter(t => this.time - t.at < 0.45)
    f.vy += Math.sign(f.y || 1) * (PULL + GROW * (this.time - this.served)) * dt
    f.vx *= 1 - DRAG * dt
    f.vy *= 1 - DRAG * dt
    f.x += f.vx * dt
    f.y += f.vy * dt
    if (Math.abs(f.x) > edge) (f.x = Math.sign(f.x) * edge), (f.vx *= -0.7)
    if (Math.abs(f.y) < this.H - LAND) return
    const loser = f.y > 0 ? 0 : 1, pl = 1 - loser
    this.score[pl]++
    sfx('boom')
    buzz(20)
    this.pop('Point!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.hold = true
    this.after(1, () => {
      this.hold = false
      this.serve(loser)
    })
  }

  draw(ctx) {
    this.puffs = this.puffs.filter(p => this.time - p.at < 0.3)
    for (const p of this.puffs) {
      const k = (this.time - p.at) / 0.3
      ctx.globalAlpha = 1 - k
      // A burst of air: curls that fly out from the finger.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + p.x, r = 14 + k * 52
        ctx.beginPath()
        ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 9, a - 1.4, a + 1.6)
        ctx.lineWidth = 5 * (1 - k) + 1
        ctx.lineCap = 'round'
        ctx.strokeStyle = C.white
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    const f = this.f
    // A mascot on a cloud follows the feather from each side.
    for (const pl of PLAYERS) {
      const x = this.w / 2 + f.x * 0.7, y = this.sp(0, LAND + 10, pl).y, a = this.angle(pl), down = pl ? -1 : 1, blow = this.puffs.some(p => (p.y > this.midY) === !pl)
      for (const ink of [true, false]) for (const k of [-1, 0, 1]) disc(ctx, x + k * 20, y + down * (18 - (k ? 0 : 3)), (k ? 13 : 17) + (ink ? 4 : 0), ink ? C.ink : C.white, 0, false)
      blob(ctx, x, y, blow ? 21 : 18, PLAYER_COLOR[pl], { angle: a, look: { x: this.w / 2 + f.x, y: this.midY + f.y }, mood: blow ? 'wow' : 'happy' })
    }
    ctx.beginPath()
    for (const t of this.trail) ctx.lineTo(this.w / 2 + t.x, this.midY + t.y)
    ctx.lineWidth = 7
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.stroke()
    ctx.save()
    ctx.translate(this.w / 2 + f.x, this.midY + f.y)
    ctx.rotate(f.a)
    ctx.scale(1.3, 1.3 * (0.72 + 0.28 * Math.cos(f.rock)))
    ctx.beginPath()
    ctx.moveTo(-34, 0)
    ctx.quadraticCurveTo(-10, -22, 30, -6)
    ctx.quadraticCurveTo(36, 0, 30, 6)
    ctx.quadraticCurveTo(-10, 22, -34, 0)
    const g = ctx.createLinearGradient(-34, 0, 34, 0)
    g.addColorStop(0, '#FFFFFF')
    g.addColorStop(0.55, '#FFE9A8')
    g.addColorStop(1, '#FF9F5A')
    ctx.fillStyle = g
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-48, 0)
    ctx.lineTo(24, 0)
    for (const x of [-16, -2, 12]) (ctx.moveTo(x, 0), ctx.lineTo(x + 8, -8), ctx.moveTo(x, 0), ctx.lineTo(x + 8, 8))
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}

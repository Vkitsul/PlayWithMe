// Tunnel Race: your miner digs down through soil, clay and rock. Tap left, right or below your miner to dig that way:
// soil takes one tap, clay two, rock five, so going round can beat going through. Same ground for both. First to the
// treasure at the bottom.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg, shine } from '../draw.js'

export const COLS = 7, DEPTH = 45, CELL = 48, MINER_Y = 265, TAPS = [0, 1, 2, 5], COLORS = ['#4A3426', '#B57A4A', '#8F5636', '#8C8C9E']

/** Taps needed for every square, row by row; the miner starts in a free square at the top. */
export function soil(random = Math.random) {
  const g = Array.from({ length: DEPTH }, () => Array.from({ length: COLS }, () => { const r = random(); return r < 0.4 ? 1 : r < 0.65 ? 2 : 3 }))
  g[0] = g[0].map(() => 1)
  g[0][3] = 0
  return g.map(row => row.map(k => TAPS[k]))
}

/** The square a tap at (dx, dy) from the miner means, as [columns, rows]: the side the tap is furthest towards. */
export const toward = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : dy < 0 ? [0, 1] : null)

/** One dig from (c, r): breaks the square a little, and the miner moves in once it is clear. Changes `left`. */
export function dig(left, c, r, [dc, dr]) {
  const nc = c + dc, nr = r + dr
  if (nc < 0 || nc >= COLS || nr >= DEPTH) return null
  if (left[nr][nc] > 0) left[nr][nc]--
  return left[nr][nc] === 0 ? { c: nc, r: nr } : { c, r }
}

export class TunnelRace extends Scene {
  get hint() { return 'Tap left, right or below your miner to dig · rock takes five taps, so go round · first to the bottom' }

  build() {
    this.soil = soil()
    this.p = PLAYERS.map(() => ({ c: 3, r: 0, x: 3, y: 0, left: this.soil.map(row => [...row]) }))
  }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  cellX(c) { return this.W / 2 + (c - (COLS - 1) / 2) * CELL }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const dir = toward(l.x - this.cellX(me.c), l.y - MINER_Y), to = dir && dig(me.left, me.c, me.r, dir)
    if (!to) return
    const moved = to.c !== me.c || to.r !== me.r
    sfx(moved ? 'pop' : 'tap')
    buzz(5)
    // Clods fly from wherever the pick lands.
    const hit = this.sp(this.cellX(me.c + dir[0]), MINER_Y - dir[1] * CELL * 0.6, pl), kind = this.soil[me.r + dir[1]]?.[me.c + dir[0]] ?? 1
    this.puff(hit.x, hit.y, COLORS[Math.max(1, TAPS.indexOf(kind))], 9, 5)
    if (kind > 2) this.spark(hit.x, hit.y, 0.4, C.yellow)
    me.dig = { dir, t: this.time }
    if (!moved) return
    Object.assign(me, to)
    this.tween(me, 'x', to.c, 0.1)
    this.tween(me, 'y', to.r, 0.1)
    if (me.r === DEPTH - 1) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), f = this.field
      ctx.save()
      ctx.beginPath()
      ctx.rect(f.x, pl === 0 ? this.midY + 2 : f.y + 38, f.w, this.H - 40)
      ctx.clip()
      for (let r = Math.max(0, Math.floor(me.y) - 3); r < Math.min(DEPTH, me.y + 7); r++) {
        for (let c = 0; c < COLS; c++) {
          const p = this.sp(this.cellX(c), MINER_Y - (r - me.y) * CELL, pl), full = this.soil[r][c], left = me.left[r][c]
          box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, left ? COLORS[TAPS.indexOf(full)] : COLORS[0], { stroke: left ? 'rgba(36,33,59,0.6)' : null, line: 2.5, r: left ? 9 : 0 })
          const kind = TAPS.indexOf(full), z = (r * 7 + c * 13) % 10
          if (left) {
            // Light on top, pebbles in the soil, cracks once it has been struck.
            box(ctx, p.x - CELL / 2 + 6, p.y - CELL / 2 + 4, CELL - 12, 4, 'rgba(255,255,255,0.22)', { r: 2 })
            for (const [u, v, q] of [[-13 + z, 11, 3.5], [12 - z, -9, 2.6], [9, 12 - z * 0.6, 2]]) disc(ctx, p.x + u, p.y + v, q, kind === 3 ? 'rgba(255,255,255,0.28)' : 'rgba(50,24,10,0.28)', 0, false)
            if (left < full) { ctx.beginPath(); ctx.moveTo(p.x - 14, p.y - 15); ctx.lineTo(p.x - 3, p.y - 4); ctx.lineTo(p.x - 9, p.y + 6); if (left < full - 1) { ctx.moveTo(p.x - 3, p.y - 4); ctx.lineTo(p.x + 12, p.y + 1); ctx.lineTo(p.x + 16, p.y + 14) } ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(30,16,10,0.75)'; ctx.stroke() }
          } else if (z < 3) disc(ctx, p.x + z * 5 - 6, p.y + 6, 2.5, 'rgba(255,220,170,0.16)', 0, false)
          if (r === DEPTH - 1) { disc(ctx, p.x, p.y, 14, C.yellow, 3.5, false); shine(ctx, p.x, p.y, 14) }
          else if (left > 1) label(ctx, `${left}`, p.x, p.y, 17, { angle: a, alpha: 0.85 })
        }
      }
      // The lamp on the helmet lights the tunnel round the miner; the pick swings at the rock.
      const m = this.sp(this.cellX(me.x), MINER_Y, pl), g = ctx.createRadialGradient(m.x, m.y, 30, m.x, m.y, 230), swing = me.dig ? Math.max(0, 1 - (this.time - me.dig.t) / 0.22) : 0, side = me.dig?.dir[0] ?? 0
      g.addColorStop(0, 'rgba(255,230,150,0.2)')
      g.addColorStop(0.35, 'rgba(20,12,30,0.05)')
      g.addColorStop(1, 'rgba(20,12,30,0.62)')
      ctx.fillStyle = g
      ctx.fillRect(f.x, pl === 0 ? this.midY : f.y, f.w, this.H)
      blob(ctx, m.x, m.y, 18, PLAYER_COLOR[pl], { angle: a, mood: swing > 0.4 ? 'wow' : 'happy' })
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.arc(0, -7, 16, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      seg(ctx, -19, -7, 19, -7, C.ink, 6)
      disc(ctx, 0, -15, 5, '#FFFBE0', 3, false)
      ctx.rotate((side < 0 ? 1 : side > 0 ? 0 : 0.6) * Math.PI * 0.5 - swing * 0.9)
      seg(ctx, 10, 8, 25, -4, C.ink, 7)
      seg(ctx, 10, 8, 25, -4, '#B9794A', 3)
      ctx.beginPath()
      ctx.moveTo(16, -14)
      ctx.quadraticCurveTo(29, -9, 32, 6)
      ctx.lineCap = 'round'
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = '#DDE3EE'
      ctx.stroke()
      ctx.restore()
      ctx.restore()
      const t = this.sp(this.W / 2, 18, pl)
      label(ctx, `Depth ${me.r} of ${DEPTH - 1} · them ${this.p[1 - pl].r}`, t.x, t.y, 17, { angle: a })
    }
  }
}

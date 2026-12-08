// Tea Tiles, a solitaire of stacked tiles: tap two free tiles with the same picture to clear them. A tile is free when
// nothing lies on it and its left or right side is open. Every deal can be cleared; if you get stuck the tiles are
// shuffled, which costs 15 seconds.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, shuffle, formatScore } from '../solo.js'

const PENALTY = 15, KINDS = 12

/** The pile: a 6 by 8 floor without corners, then smaller floors on top. */
export const LAYOUT = (() => {
  const out = []
  for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) if (!((r === 0 || r === 7) && (c === 0 || c === 5))) out.push({ c, r, z: 0 })
  for (let r = 1; r < 7; r++) for (let c = 1; c < 5; c++) out.push({ c, r, z: 1 })
  for (let r = 2; r < 6; r++) for (let c = 2; c < 4; c++) out.push({ c, r, z: 2 })
  for (let r = 3; r < 5; r++) for (let c = 2; c < 4; c++) out.push({ c, r, z: 3 })
  return out
})()

const key = (c, r, z) => `${c},${r},${z}`

/** Whether tile `t` is free among the tiles still in `left` (a Set of keys). */
export const free = (t, left) => !left.has(key(t.c, t.r, t.z + 1)) && (!left.has(key(t.c - 1, t.r, t.z)) || !left.has(key(t.c + 1, t.r, t.z)))

/** Gives each tile in `tiles` a picture so that they can all be cleared: pairs are taken off free tiles in turn. */
export function paint(tiles, random = Math.random) {
  for (;;) {
    const left = new Set(tiles.map(t => key(t.c, t.r, t.z))), order = []
    while (left.size) {
      const open = tiles.filter(t => left.has(key(t.c, t.r, t.z)) && free(t, left))
      if (open.length < 2) break
      const [a, b] = shuffle(open, random)
      order.push([a, b])
      left.delete(key(a.c, a.r, a.z))
      left.delete(key(b.c, b.r, b.z))
    }
    if (left.size) continue
    const kinds = shuffle([...Array(KINDS).keys()], random)
    order.forEach(([a, b], k) => (a.kind = b.kind = kinds[k % KINDS]))
    return tiles
  }
}

/** Little pictures for the tiles, `s` across. */
function picture(ctx, kind, x, y, s) {
  const ink = () => {
    ctx.lineWidth = Math.max(1.5, s * 0.06)
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
  const dot = (dx, dy, r, fill) => {
    circle(ctx, x + dx * s, y + dy * s, r * s)
    ctx.fillStyle = fill
    ctx.fill()
    ink()
  }
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  switch (kind) {
    case 0: // blossom
      for (let k = 0; k < 5; k++) dot(Math.cos(k * 1.257 - 1.57) * 0.2, Math.sin(k * 1.257 - 1.57) * 0.2, 0.15, '#FF9EC4')
      dot(0, 0, 0.1, C.yellow)
      break
    case 1: // leaf
      ctx.beginPath()
      ctx.moveTo(x - s * 0.32, y + s * 0.3)
      ctx.quadraticCurveTo(x - s * 0.35, y - s * 0.35, x + s * 0.32, y - s * 0.3)
      ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.3, x - s * 0.32, y + s * 0.3)
      ctx.fillStyle = '#6CCB5F'
      ctx.fill()
      ink()
      ctx.beginPath()
      ctx.moveTo(x - s * 0.25, y + s * 0.22)
      ctx.lineTo(x + s * 0.2, y - s * 0.2)
      ink()
      break
    case 2: // moon
      ctx.beginPath()
      ctx.arc(x, y, s * 0.32, 0.6, Math.PI * 2 - 0.6)
      ctx.arc(x + s * 0.16, y - s * 0.06, s * 0.24, Math.PI * 2 - 0.9, 0.9, true)
      ctx.closePath()
      ctx.fillStyle = '#FFD23D'
      ctx.fill()
      ink()
      break
    case 3: // star
      ctx.beginPath()
      for (let p = 0; p < 10; p++) {
        const a = -Math.PI / 2 + (p * Math.PI) / 5, r = (p % 2 ? 0.16 : 0.36) * s
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      }
      ctx.closePath()
      ctx.fillStyle = '#FF9F3D'
      ctx.fill()
      ink()
      break
    case 4: // heart
      ctx.beginPath()
      ctx.moveTo(x, y + s * 0.3)
      ctx.bezierCurveTo(x - s * 0.5, y - s * 0.05, x - s * 0.2, y - s * 0.45, x, y - s * 0.16)
      ctx.bezierCurveTo(x + s * 0.2, y - s * 0.45, x + s * 0.5, y - s * 0.05, x, y + s * 0.3)
      ctx.fillStyle = '#FF5A6B'
      ctx.fill()
      ink()
      break
    case 5: // drop
      ctx.beginPath()
      ctx.moveTo(x, y - s * 0.38)
      ctx.quadraticCurveTo(x + s * 0.32, y + s * 0.05, x, y + s * 0.32)
      ctx.quadraticCurveTo(x - s * 0.32, y + s * 0.05, x, y - s * 0.38)
      ctx.fillStyle = '#4FB4FF'
      ctx.fill()
      ink()
      break
    case 6: // fish
      ctx.beginPath()
      ctx.moveTo(x - s * 0.18, y)
      ctx.lineTo(x - s * 0.4, y - s * 0.18)
      ctx.lineTo(x - s * 0.4, y + s * 0.18)
      ctx.closePath()
      ctx.fillStyle = '#2FC4C0'
      ctx.fill()
      ink()
      ctx.beginPath()
      ctx.ellipse(x + s * 0.05, y, s * 0.28, s * 0.18, 0, 0, Math.PI * 2)
      ctx.fill()
      ink()
      dot(0.17, -0.04, 0.04, C.ink)
      break
    case 7: // cherries
      ctx.beginPath()
      ctx.moveTo(x - s * 0.15, y + s * 0.1)
      ctx.quadraticCurveTo(x, y - s * 0.3, x + s * 0.15, y - s * 0.38)
      ctx.moveTo(x + s * 0.17, y + s * 0.12)
      ctx.quadraticCurveTo(x + s * 0.12, y - s * 0.2, x + s * 0.15, y - s * 0.38)
      ctx.lineWidth = s * 0.06
      ctx.strokeStyle = '#3F8F3F'
      ctx.stroke()
      dot(-0.16, 0.18, 0.15, '#E8303F')
      dot(0.18, 0.2, 0.15, '#E8303F')
      break
    case 8: // mushroom
      box(ctx, x - s * 0.1, y, s * 0.2, s * 0.32, '#FFF1DC', { stroke: C.ink, line: Math.max(1.5, s * 0.06), r: s * 0.06 })
      ctx.beginPath()
      ctx.arc(x, y + s * 0.04, s * 0.34, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = '#FF5A4F'
      ctx.fill()
      ink()
      for (const [dx, dy] of [[-0.15, -0.1], [0.12, -0.16], [0.02, -0.02]]) {
        circle(ctx, x + dx * s, y + dy * s, s * 0.05)
        ctx.fillStyle = C.white
        ctx.fill()
      }
      break
    case 9: // sun
      for (let k = 0; k < 8; k++) {
        ctx.beginPath()
        ctx.moveTo(x + Math.cos(k * 0.785) * s * 0.25, y + Math.sin(k * 0.785) * s * 0.25)
        ctx.lineTo(x + Math.cos(k * 0.785) * s * 0.38, y + Math.sin(k * 0.785) * s * 0.38)
        ctx.lineWidth = s * 0.07
        ctx.strokeStyle = '#FF9F3D'
        ctx.stroke()
      }
      dot(0, 0, 0.2, '#FFD23D')
      break
    case 10: // cloud
      for (const [dx, dy, r] of [[-0.18, 0.06, 0.16], [0.18, 0.06, 0.16], [0, -0.06, 0.2]]) dot(dx, dy, r, '#E8F4FF')
      box(ctx, x - s * 0.18, y + s * 0.02, s * 0.36, s * 0.18, '#E8F4FF', { r: s * 0.05 })
      break
    default: // teacup
      ctx.beginPath()
      ctx.arc(x + s * 0.24, y, s * 0.1, -Math.PI / 2, Math.PI / 2)
      ctx.lineWidth = s * 0.07
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x - s * 0.3, y - s * 0.14)
      ctx.lineTo(x + s * 0.24, y - s * 0.14)
      ctx.quadraticCurveTo(x + s * 0.22, y + s * 0.3, x - s * 0.03, y + s * 0.3)
      ctx.quadraticCurveTo(x - s * 0.28, y + s * 0.3, x - s * 0.3, y - s * 0.14)
      ctx.fillStyle = '#8FD8A8'
      ctx.fill()
      ink()
  }
  ctx.restore()
}

export class TeaTiles extends Solo {
  get hint() { return 'Tap two free tiles that match · free: nothing on top, a side open' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.tw = Math.floor(Math.min((a.w - 30) / 6, (a.h - 40) / (8 * 1.22)))
    this.th = Math.round(this.tw * 1.22)
    this.lift = Math.max(5, Math.round(this.tw * 0.15))
    this.ox = Math.round(this.w / 2 - (6 * this.tw) / 2 + this.lift * 1.5)
    this.oy = Math.round(a.y + (a.h - 8 * this.th) / 2 + this.lift * 1.5)
    this.tiles = paint(LAYOUT.map(t => ({ ...t })))
    this.left = new Set(this.tiles.map(t => key(t.c, t.r, t.z)))
    this.sel = null
    this.gone = []
    this.penalty = 0
  }

  get total() { return this.elapsed + this.penalty }

  pos(t) { return { x: this.ox + t.c * this.tw - t.z * this.lift, y: this.oy + t.r * this.th - t.z * this.lift } }
  isIn(t) { return this.left.has(key(t.c, t.r, t.z)) }

  touchDown(id, x, y) {
    if (this.over) return
    // The highest free tile under the finger.
    const hit = this.tiles.filter(t => this.isIn(t)).sort((a, b) => b.z - a.z).find(t => {
      const p = this.pos(t)
      return x >= p.x && x <= p.x + this.tw && y >= p.y && y <= p.y + this.th
    })
    if (!hit) return
    if (!free(hit, this.left)) {
      this.wrong = { t: hit, at: this.time }
      return buzz(6)
    }
    if (this.sel === hit) {
      this.sel = null
      return sfx('tick')
    }
    if (this.sel && this.sel.kind === hit.kind) {
      for (const t of [this.sel, hit]) {
        this.left.delete(key(t.c, t.r, t.z))
        this.gone.push({ t, at: this.time })
        const p = this.pos(t)
        this.puff(p.x + this.tw / 2, p.y + this.th / 2, '#FFF6E4', 8, 4)
      }
      this.sel = null
      sfx('pop')
      buzz(12)
      return this.after(0.05, () => this.check())
    }
    this.sel = hit
    sfx('tick')
  }

  check() {
    const open = this.tiles.filter(t => this.isIn(t) && free(t, this.left))
    if (!this.left.size) {
      this.live = false
      this.stopped = this.time
      this.confetti(this.w / 2, this.h / 2, [C.yellow, '#FF9EC4', '#8FD8A8', C.white], 50)
      this.say('All clear!', this.w / 2, this.h / 2, { size: 44, color: C.yellow, hold: 0.6 })
      sfx('cheer')
      return this.after(1.4, () => this.finish(Math.round(this.total)))
    }
    const kinds = open.map(t => t.kind)
    if (kinds.some((k, i) => kinds.indexOf(k) !== i)) return
    this.penalty += PENALTY
    this.say(`Stuck! Shuffle +${PENALTY}s`, this.w / 2, this.h / 2, { size: 30, hold: 0.5 })
    sfx('splat')
    paint(this.tiles.filter(t => this.isIn(t)))
  }

  drawStatic(ctx) { this.backdrop(ctx, 'tea', 'tables') }

  draw(ctx) {
    const t = this.time, { tw, th, lift } = this
    const order = this.tiles.filter(x => this.isIn(x)).sort((a, b) => a.z - b.z || a.r - b.r || b.c - a.c)
    for (const tile of order) {
      const p = this.pos(tile), open = free(tile, this.left), sel = this.sel === tile
      const shake = this.wrong?.t === tile && t - this.wrong.at < 0.25 ? Math.sin(t * 60) * 2 : 0
      const up = sel ? 5 : 0, x = p.x + shake, y = p.y - up
      box(ctx, x + lift * 0.6, y + lift * 1.6, tw, th, `rgba(36,33,59,${0.25 + tile.z * 0.06})`, { r: 8 })
      box(ctx, x + lift * 0.5, y + lift, tw, th, ['#C9A77A', '#B9925F', '#A87F4C', '#966E3C'][tile.z], { stroke: C.ink, line: 2.5, r: 8 })
      box(ctx, x, y, tw, th, sel ? '#FFF3B0' : open ? '#FFF8E8' : '#E6DCC6', { stroke: sel ? '#E0A21E' : C.ink, line: sel ? 4 : 2.5, r: 8 })
      if (!open) ctx.globalAlpha = 0.55
      picture(ctx, tile.kind, x + tw / 2, y + th / 2, tw * 0.82)
      ctx.globalAlpha = 1
    }
    for (const g of this.gone) {
      const k = (t - g.at) / 0.35
      if (k >= 1) continue
      const p = this.pos(g.t)
      ctx.globalAlpha = 1 - k
      box(ctx, p.x, p.y - k * 40, tw, th, '#FFF8E8', { stroke: C.ink, line: 2.5, r: 8 })
      picture(ctx, g.t.kind, p.x + tw / 2, p.y - k * 40 + th / 2, tw * 0.82 * (1 + k * 0.3))
      ctx.globalAlpha = 1
    }
    this.gone = this.gone.filter(g => t - g.at < 0.35)
    this.drawHud(ctx, formatScore(this.total, 'time'), { title: 'TIME', extra: ['LEFT', String(this.left.size)] })
  }
}

// Three Jugs, a very old puzzle: pour water from one jug into another until one of them holds just the asked litres. A pour
// only stops when one jug is empty or the other is full. Tap from, then to, or drag. The same jugs for both. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const LEVELS = [[2, 3], [4, 4], [5, 7]], SETS = [[8, 5, 3], [7, 4, 3], [9, 5, 2], [10, 7, 3], [9, 7, 4], [8, 5, 2], [10, 6, 3]]
const LITRE = 17, FLOOR = 92, WIDE = 84, GAP = 112, POUR = 0.5

export function pour(water, size, from, to) {
  const n = Math.min(water[from], size[to] - water[to]), out = [...water]
  out[from] -= n
  out[to] += n
  return out
}

/** Every amount that can be had in some jug, with the fewest pours it takes. */
export function amounts(size) {
  const start = [size[0], 0, 0], seen = new Set([start.join()]), best = new Map()
  for (let row = [start], n = 0; row.length; n++) {
    for (const w of row) for (const v of w) if (v && !best.has(v)) best.set(v, n)
    const next = []
    for (const w of row) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) {
      const t = a === b ? w : pour(w, size, a, b)
      if (!seen.has(t.join())) (seen.add(t.join()), next.push(t))
    }
    row = next
  }
  return best
}

export function task([low, high], random = Math.random) {
  const all = SETS.flatMap(size => [...amounts(size)].filter(([, n]) => n >= low && n <= high).map(([want]) => ({ size, want })))
  return all[Math.floor(random() * all.length)]
}

export class ThreeJugs extends Scene {
  get hint() { return 'Tap a jug, then the one to pour into · get just the asked litres in any jug · first to three' }

  build() {
    this.all = LEVELS.map(l => task(l))
    this.p = PLAYERS.map(() => ({ k: 0, water: [this.all[0].size[0], 0, 0], pick: -1, id: null, act: null, tilt: [0, 0, 0], sway: [0, 0, 0] }))
  }

  jug(x, y, pl) {
    const l = this.lp(x, y, pl), i = Math.round((l.x - this.W / 2) / GAP) + 1
    return i < 0 || i > 2 || l.y < FLOOR - 24 || l.y > FLOOR + 10 * LITRE + 30 ? -1 : i
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.jug(x, y, pl)
    if (!this.live || this.over || i < 0 || me.fresh) return
    if (me.pick >= 0) return this.move(pl, i)
    if (!me.water[i]) return
    Object.assign(me, { pick: i, id })
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], i = this.jug(x, y, pl)
    if (me.id !== id) return
    me.id = null
    if (!this.over && me.pick >= 0 && i >= 0 && i !== me.pick) this.move(pl, i)
  }

  move(pl, to) {
    const me = this.p[pl], from = me.pick, { size, want } = this.all[me.k]
    Object.assign(me, { pick: -1, id: null })
    if (from === to) return
    const was = me.water
    me.water = pour(me.water, size, from, to)
    const n = was[from] - me.water[from]
    if (n) me.act = { from, to, n, was, size, t: this.time }
    sfx('splash')
    buzz(6)
    if (!me.water.includes(want)) return
    sfx('cheer')
    if (me.k === LEVELS.length - 1) return this.finish(pl)
    me.k++
    this.after(POUR + 0.35, () => (me.water = [this.all[me.k].size[0], 0, 0], me.act = null, me.fresh = null))
    me.fresh = { size, want }
    this.pop('Just right!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  /** The water swings in every jug that is moved or poured into. */
  tick(dt) {
    for (const me of this.p) for (const i of [0, 1, 2]) {
      const u = me.act ? (this.time - me.act.t) / POUR : 1
      if (u < 1 && (i === me.act.from || i === me.act.to)) me.sway[i] += (i === me.act.from ? 6 : Math.sin(this.time * 31) * 9) * dt
      me.sway[i] += (-me.tilt[i] * 90 - me.sway[i] * 2.4) * dt
      me.tilt[i] = Math.max(-0.3, Math.min(0.3, me.tilt[i] + me.sway[i] * dt))
    }
  }

  /** A glass jug standing on the origin, with a mark for every litre; `lean` is how the water stands in it. */
  glass(ctx, cap, litres, lean, bright) {
    const h = cap * LITRE + 10, w = WIDE / 2
    for (const [q, col] of [[15, C.ink], [7, 'rgba(255,255,255,0.95)']]) { ctx.beginPath(); ctx.moveTo(w - 2, -h * 0.78); ctx.quadraticCurveTo(w + 17, -h * 0.72, w - 2, -h * 0.25); ctx.lineWidth = q; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke() }
    const shape = () => { ctx.beginPath(); ctx.moveTo(-w - 9, -h - 5); ctx.quadraticCurveTo(-w, -h, -w, -h + 12); ctx.lineTo(-w, -10); ctx.quadraticCurveTo(-w, 0, -w + 10, 0); ctx.lineTo(w - 10, 0); ctx.quadraticCurveTo(w, 0, w, -10); ctx.lineTo(w, -h); ctx.closePath() }
    shape()
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fill()
    if (litres > 0.02) {
      const y = -4 - litres * LITRE
      ctx.save()
      shape()
      ctx.clip()
      ctx.beginPath()
      ctx.moveTo(-w * 3, y + lean * w * 3)
      ctx.lineTo(w * 3, y - lean * w * 3)
      ctx.lineTo(w * 3, 90)
      ctx.lineTo(-w * 3, 90)
      ctx.closePath()
      ctx.fillStyle = '#4FB4FF'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-w * 3, y + lean * w * 3)
      ctx.lineTo(w * 3, y - lean * w * 3)
      ctx.lineWidth = 6
      ctx.strokeStyle = '#BFE6FF'
      ctx.stroke()
      for (let k = 0; k < 3; k++) { const u = (this.time * 0.4 + k * 0.37) % 1; if (u * litres * LITRE < litres * LITRE - 8) disc(ctx, (k - 1) * 20 + 4, -6 - u * litres * LITRE, 2.4, 'rgba(255,255,255,0.7)', 0, false) }
      ctx.restore()
    }
    for (let k = 1; k <= cap; k++) seg(ctx, -w + 4, -4 - k * LITRE, -w + (k % 5 ? 11 : 18), -4 - k * LITRE, 'rgba(36,33,59,0.55)', 2)
    seg(ctx, w - 11, -14, w - 11, -h + 18, 'rgba(255,255,255,0.75)', 5)
    shape()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = bright ? '#FFB800' : C.ink
    ctx.stroke()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { size, want } = me.fresh ?? this.all[me.k], on = this.live || this.over
      const act = me.act && this.time - me.act.t < POUR ? me.act : null, u = act ? (this.time - act.t) / POUR : 1
      // The jug that pours is drawn last, over the other two.
      if (on) [0, 1, 2].sort((p, q) => (act?.from === p) - (act?.from === q)).forEach(i => {
        const cap = size[i], x = this.W / 2 + (i - 1) * GAP, lift = me.pick === i ? 12 : 0, gives = act?.from === i
        const flow = Math.max(0, Math.min(1, (u - 0.25) / 0.55)), litres = act ? act.was[i] + (gives ? -act.n : act.to === i ? act.n : 0) * flow : me.water[i]
        const n = this.sp(x, FLOOR + lift + (cap * LITRE) / 2, pl), c = this.sp(x, FLOOR - 18, pl)
        this.facing(ctx, x, FLOOR + lift, pl, () => {
          if (!gives) { ctx.beginPath(); ctx.ellipse(6, 3 + lift, 48, 8, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(36,33,59,0.2)'; ctx.fill(); return this.glass(ctx, cap, litres, me.tilt[i], me.pick === i) }
          // Up, over the other jug, tipped with its spout above it, and back.
          const go = Math.sin(Math.min(1, u / 0.25, (1 - u) / 0.2) * Math.PI / 2), side = Math.sign(act.to - i), h = cap * LITRE + 10, top = size[act.to] * LITRE + 34, tip = go * (0.9 + 0.4 * (1 - litres / cap))
          const lipX = (act.to - i) * GAP, px = lipX * go - side * (WIDE / 2) * go * Math.cos(tip) - side * h * Math.sin(tip) * go, py = -(top - h * Math.cos(tip) + WIDE / 2 * Math.sin(tip)) * go
          if (flow > 0 && flow < 1) { const low = -8 - (act.was[act.to] + act.n * flow) * LITRE; for (const [w, col] of [[13, C.ink], [8, '#4FB4FF'], [3, '#BFE6FF']]) seg(ctx, lipX, -top + 4, lipX, low, col, w); for (const s of [-1, 1]) disc(ctx, lipX + s * (8 + Math.sin(this.time * 40) * 5), low - 6 - Math.abs(Math.sin(this.time * 30 + s)) * 9, 3.5, '#BFE6FF', 1.5, false) }
          ctx.translate(px, py)
          ctx.rotate(side * tip)
          ctx.scale(-side, 1)
          this.glass(ctx, cap, litres, tip * 0.75, false)
        })
        if (gives) return
        label(ctx, `${Math.round(litres)}`, n.x, n.y, 32, { angle: a })
        label(ctx, `holds ${cap}`, c.x, c.y, 15, { angle: a })
      })
      const w = this.sp(this.W / 2, 322, pl), t = this.sp(this.W / 2, 34, pl)
      if (on) label(ctx, `Get ${want} litre${want > 1 ? 's' : ''}`, w.x, w.y, 28, { angle: a, fill: C.yellow })
      label(ctx, `Task ${me.k + 1} of ${LEVELS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

// Harbour: boats lie across the harbour and yours wants out to sea. Boats only go forwards and backwards; drag them aside
// until your own can leave at the top. The same harbours for both. First out of three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 5, LEVELS = 3
const CELL = 58, MID = 212

const cells = b => Array.from({ length: b.len }, (_, k) => (b.up ? (b.y + k) * N + b.x : b.y * N + b.x + k))

/** Boat i moved by one square, or null when something is in the way. */
export function nudge(boats, i, d) {
  const b = boats[i], to = { ...b, x: b.x + (b.up ? 0 : d), y: b.y + (b.up ? d : 0) }
  if (to.x < 0 || to.y < 0 || to.x + (b.up ? 1 : b.len) > N || to.y + (b.up ? b.len : 1) > N) return null
  const full = new Set(boats.flatMap((o, k) => (k === i ? [] : cells(o))))
  return cells(to).some(c => full.has(c)) ? null : boats.map((o, k) => (k === i ? to : o))
}

/** Boat 0, the player's own, is at the top. */
export const out = boats => boats[0].y + boats[0].len === N

/** Fewest moves (a boat going any distance is one) to get out, or -1. */
export function fewest(boats) {
  const key = s => s.map(b => (b.up ? b.y : b.x)).join(''), seen = new Set([key(boats)])
  for (let row = [boats], n = 0; row.length; n++) {
    if (row.some(out)) return n
    const next = []
    for (const s of row) for (let i = 0; i < s.length; i++) for (const d of [1, -1]) for (let t = nudge(s, i, d); t; t = nudge(t, i, d)) if (!seen.has(key(t))) (seen.add(key(t)), next.push(t))
    row = next
  }
  return -1
}

/** Harbours that take 3 to 4, 5 to 6 and 7 to 9 moves, found beforehand: the search is too slow for a phone. Every boat is
 * its left column, bottom row and length, then u for up and down or r for left and right; the first one is the player's. */
export const HARBOURS = [
  ['402u 302u 032u 243r 123r 233r 013r', '102u 412u 202u 032r 143r 312u 302r', '002u 032r 142r 332u 302r 212r 222u', '102u 213r 002u 142r 432u 122r 203r', '102u 212u 142r 412u 302r 003u 332u', '002u 032r 212r 342r 422u 042r 222r', '002u 313u 032r 042r 222u 103r 422u', '202u 122u 302r 232r 142r 222r 022u', '102u 312u 022u 133r 202r 402u 142r', '202u 422u 222r 002r 302u 012u 113u', '102u 402u 002u 043r 132r 422u 222r', '202u 122r 132r 002r 012u 342r 402u', '002u 322r 133r 112r 043r 022r 202r', '202u 132u 312r 322u 122r 432u 022u', '002u 032r 143r 113r 322r 022r 203r', '102u 212u 302r 042r 032r 322u 412u', '202u 122u 242r 303u 012r 423u 232r', '002u 242r 112r 042r 202r 422u 023r', '202u 112u 242r 313u 012u 032u 132r', '102u 123r 312r 142r 202u 332r 302r', '402u 302u 112r 342r 123u 322r 002r', '202u 032u 242r 132r 302r 322u 002r', '202u 322r 132r 002r 332r 032u 112u', '202u 222r 302u 123u 012r 332u 412u'],
  ['102u 332r 302r 123r 412u 143r 012u', '402u 332r 202r 322r 122u 222u 342r', '302u 023r 102u 032u 422u 402u 143r', '002u 213r 022r 242r 222r 042r 332r', '402u 132u 212r 243r 112u 022u 322r', '302u 032u 332r 012u 223r 112r 002r', '302u 022u 222u 243r 403u 132u 332r', '302u 233r 142r 212u 022u 002r 322r', '002u 213r 043r 102r 232r 032r 423u', '202u 302u 242r 022r 412u 222r 132r', '002u 412u 232u 042r 302u 222r 202u', '002u 032r 323u 223u 102r 302u 412u', '102u 212u 142r 422u 323u 032u 312r', '302u 202u 122r 132u 232r 432u 032u', '002u 042r 023r 432u 322u 032r 403u', '402u 103r 042r 322r 012u 232u 342r', '002u 422u 222r 033r 022r 143r 102r', '002u 322r 242r 213u 032r 302u 042r', '302u 143r 023u 233r 012r 002r 403u', '402u 132u 222r 112u 102r 243r 332r', '202u 142r 232r 432u 122r 032r 002u', '302u 222r 232u 042r 102u 003u 332r', '002u 033r 123r 212r 242r 432u 042r', '302u 212u 232u 122u 322r 002u 102r'],
  ['102u 202u 032r 313u 423u 143r 302r', '002u 312r 023r 232r 043r 432u 032r', '102u 222u 323u 432u 032r 043r 203r', '102u 142r 003u 332u 322r 222u 202u', '002u 112r 232u 032r 302u 222r 102r', '402u 012r 223r 102r 332r 122u 243r', '302u 233r 243r 002r 023u 403u 123u', '302u 012r 142r 322r 003r 133r 023u', '402u 342r 222u 332r 322r 202r 142r', '102u 202r 323u 042r 002u 033r 432u', '102u 432u 122r 203r 412u 143r 232r', '102u 313u 032r 432u 203r 003u 242r', '002u 232u 022r 302r 042r 212u 323u', '402u 123u 003u 213u 243r 102r 332r', '002u 413u 212r 232u 122r 102r 032r', '102u 413u 122r 033r 042r 203r 003u', '302u 403u 123u 003r 242r 332r 022u', '302u 412u 023r 132u 243r 202u 332r', '102u 123r 012u 142r 332u 033r 412u', '102u 232u 212u 022r 202r 042r 403u', '102u 142r 323u 202u 302r 413u 032r', '102u 032r 432u 323u 213u 202r 142r', '302u 023r 012r 002r 232r 032u 243r', '402u 103u 023u 222r 332r 232u 202r'],
]

/** One of the stored harbours, half of the time seen in a mirror. */
export function harbour(level, random = Math.random) {
  const all = HARBOURS[level], flip = random() < 0.5
  return all[Math.floor(random() * all.length)].split(' ').map(b => {
    const [x, y, len] = b, up = b[3] === 'u'
    return { x: flip ? N - x - (up ? 1 : +len) : +x, y: +y, len: +len, up }
  })
}

export class Harbour extends Scene {
  get hint() { return 'Drag boats forwards and back · get yours out at the top · first out of three harbours' }

  build() {
    this.all = Array.from({ length: LEVELS }, (_, i) => harbour(i))
    this.p = PLAYERS.map(() => ({ k: 0, boats: this.all[0], id: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.floor((l.x - this.W / 2) / CELL + N / 2), r = Math.floor((l.y - MID) / CELL + N / 2)
    if (!this.live || this.over || me.id !== null || c < 0 || r < 0 || c >= N || r >= N) return
    const i = me.boats.findIndex(b => cells(b).includes(r * N + c))
    if (i >= 0) Object.assign(me, { id, i, from: l })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    const l = this.lp(x, y, pl), axis = me.boats[me.i].up ? 'y' : 'x'
    for (let off = l[axis] - me.from[axis]; Math.abs(off) > CELL / 2; off = l[axis] - me.from[axis]) {
      const d = Math.sign(off), to = nudge(me.boats, me.i, d)
      if (!to) return
      me.boats = to
      me.from[axis] += d * CELL
      sfx('tick')
      buzz(4)
      if (!out(to)) continue
      sfx('cheer')
      if (me.k === LEVELS - 1) return this.finish(pl)
      Object.assign(me, { k: me.k + 1, id: null })
      me.boats = this.all[me.k]
      return this.pop('Ahoy!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
    }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  /** A boat from above, bow up; your own has a sail, the others carry crates. */
  boat(ctx, long, color, mine) {
    const h = long / 2, hull = g => { ctx.beginPath(); ctx.moveTo(0, -h + g); ctx.bezierCurveTo(24 - g, -h + 16 + g, 24 - g, -h + 30, 23 - g, 0); ctx.lineTo(21 - g, h - 6 - g); ctx.quadraticCurveTo(0, h + 2 - g, -21 + g, h - 6 - g); ctx.lineTo(-23 + g, 0); ctx.bezierCurveTo(-24 + g, -h + 30, -24 + g, -h + 16 + g, 0, -h + g); ctx.closePath() }
    ctx.save()
    ctx.translate(3, 5)
    hull(0)
    ctx.fillStyle = 'rgba(10,40,80,0.35)'
    ctx.fill()
    ctx.restore()
    hull(0)
    ctx.lineJoin = 'round'
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    hull(7)
    ctx.fillStyle = '#C98A4B'
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let y = -h; y < h; y += 11) seg(ctx, -24, y, 24, y, 'rgba(60,30,14,0.3)', 2)
    ctx.restore()
    if (mine) {
      ctx.beginPath()
      ctx.moveTo(0, -h + 26)
      ctx.quadraticCurveTo(26 + Math.sin(this.time * 3) * 3, 0, 17, h - 22)
      ctx.lineTo(0, h - 26)
      ctx.closePath()
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.stroke()
      seg(ctx, 0, -h + 24, 0, h - 20, C.ink, 6)
      label(ctx, '★', 8, 6, 14, { fill: color, outline: null })
    } else for (let y = -h + 40; y < h - 18; y += 34) { box(ctx, -11, y - 10, 22, 22, '#F2D49B', { stroke: C.ink, line: 3, r: 4 }); seg(ctx, -8, y - 7, 8, y + 9, 'rgba(120,70,30,0.6)', 3) }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = N * CELL, at = (x, y) => this.sp(this.W / 2 + (x - N / 2) * CELL, MID + (y - N / 2) * CELL, pl)
      // A plank pier round still water; posts at the corners.
      box(ctx, m.x - s / 2 - 13, m.y - s / 2 - 13, s + 26, s + 26, '#B9794A', { stroke: C.ink, line: 4, r: 14 })
      for (let k = 1; k < 16; k++) for (const e of [-1, 1]) { const t = (k / 16) * (s + 26) - s / 2 - 13; seg(ctx, m.x + t, m.y + e * (s / 2 + 3), m.x + t, m.y + e * (s / 2 + 11), 'rgba(36,20,10,0.4)', 2.5); seg(ctx, m.x + e * (s / 2 + 3), m.y + t, m.x + e * (s / 2 + 11), m.y + t, 'rgba(36,20,10,0.4)', 2.5) }
      box(ctx, m.x - s / 2, m.y - s / 2, s, s, '#2F8FC0', { stroke: C.ink, line: 3.5, r: 8 })
      for (let k = 0; k < 9; k++) { const x = m.x - s / 2 + 28 + ((k * 97) % (s - 56)), y = m.y - s / 2 + 22 + ((k * 61) % (s - 44)), w = Math.sin(this.time * 1.5 + k) * 6; ctx.beginPath(); ctx.moveTo(x - 12 + w, y); ctx.quadraticCurveTo(x - 6 + w, y - 5, x + w, y); ctx.quadraticCurveTo(x + 6 + w, y + 5, x + 12 + w, y); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke() }
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(ctx, m.x + u * (s / 2 + 6), m.y + v * (s / 2 + 6), 9, '#8A5A3C', 3.5)
      // The gap in the pier right above your own boat.
      const gate = at(this.all[me.k][0].x + 0.5, N + 0.14)
      if (this.live || this.over) box(ctx, gate.x - CELL / 2, gate.y - 8, CELL, 16, '#7BD88F', { stroke: C.ink, line: 3, r: 5 })
      if (this.live || this.over) me.boats.forEach((b, i) => {
        // Boats glide to the square they were pushed to, and rock on the water.
        const all = me.shown?.k === me.k ? me.shown : (me.shown = { k: me.k, at: me.boats.map(o => ({ x: o.x, y: o.y })) }), o = all.at[i], sx = b.x - o.x, sy = b.y - o.y
        o.x += sx * 0.28
        o.y += sy * 0.28
        this.facing(ctx, this.W / 2 + (o.x + (b.up ? 1 : b.len) / 2 - N / 2) * CELL, MID + (o.y + (b.up ? b.len : 1) / 2 - N / 2) * CELL, pl, () => {
          if (!b.up) ctx.rotate(Math.PI / 2)
          ctx.rotate(Math.sin(this.time * 1.7 + i * 2) * 0.018)
          this.boat(ctx, b.len * CELL - 9, i ? ['#E2BE86', '#D9977A', '#B9C98A', '#C9A6D9'][i % 4] : PLAYER_COLOR[pl], !i)
        })
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `Harbour ${me.k + 1} of ${LEVELS} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

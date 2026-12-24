// Five Changes: two pictures of the same shelf, but five things differ in the second one: a colour, a shape, or
// something missing. Both players get the same pair. Tap a change in either picture; a wrong tap locks you out
// for a moment. First to find all five wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const COLS = 3, ROWS = 4, CHANGES = 5, LOCK = 1
const COLORS = ['#E0364F', '#3F7FE0', '#3FBF5A', '#FFC93D', '#A45BD8', '#FF8F3A']
const SHAPES = ['circle', 'square', 'triangle', 'diamond']

/** The first picture, and the second one with exactly CHANGES things changed. */
export function pictures(random = Math.random) {
  const pick = a => a[Math.floor(random() * a.length)]
  const a = Array.from({ length: COLS * ROWS }, () => ({ shape: pick(SHAPES), color: pick(COLORS) }))
  const b = a.map(x => ({ ...x })), slots = [...a.keys()].sort(() => random() - 0.5).slice(0, CHANGES)
  for (const i of slots) {
    const kind = Math.floor(random() * 3)
    if (kind === 0) b[i].color = pick(COLORS.filter(c => c !== a[i].color))
    else if (kind === 1) b[i].shape = pick(SHAPES.filter(s => s !== a[i].shape))
    else b[i].gone = true
  }
  return { a, b, slots }
}

export class FiveChanges extends Scene {
  get hint() { return 'The right picture has five changes · tap them in either picture · wrong taps lock you out · first to five' }

  build() {
    this.pics = pictures()
    this.p = PLAYERS.map(() => ({ found: [], lock: -9, miss: null }))
    this.k = Math.min((this.W - 50) / (2 * COLS), (this.H - 120) / ROWS)
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  /** Cell i of picture side (0 left, 1 right) in local coordinates. */
  cell(side, i) {
    const k = this.k, x0 = this.W / 2 + (side ? 8 : -8 - COLS * k)
    return { x: x0 + ((i % COLS) + 0.5) * k, y: 80 + (ROWS - Math.floor(i / COLS) - 0.5) * k }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.lock < LOCK) return
    const l = this.lp(x, y, pl)
    let hit = null
    for (const side of [0, 1]) for (let i = 0; i < COLS * ROWS; i++) {
      const c = this.cell(side, i)
      if (Math.abs(c.x - l.x) < this.k / 2 && Math.abs(c.y - l.y) < this.k / 2) hit = i
    }
    if (hit === null) return
    if (me.found.includes(hit)) return
    if (!this.pics.slots.includes(hit)) {
      Object.assign(me, { lock: this.time, miss: l })
      sfx('thud')
      return buzz(30)
    }
    me.found.push(hit)
    ;(me.when ??= {})[hit] = this.time
    sfx('pop')
    buzz(8)
    if (me.found.length === CHANGES && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  shape(ctx, x, y, r, it, a) {
    if (it.gone) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    // A ball, a present, a party hat or a kite: the shape says which, the color is its own.
    ctx.scale(r / 14, r / 14)
    ctx.beginPath()
    ctx.ellipse(0, 15, 13, 3.5, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(60,30,14,0.25)'
    ctx.fill()
    ctx.lineJoin = 'round'
    const inked = (pts, col, w = 3) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = C.ink; ctx.stroke() }
    if (it.shape === 'circle') {
      disc(ctx, 0, 0, 14, it.color, 3, false)
      ctx.beginPath()
      ctx.ellipse(0, 0, 14, 5, -0.4, 0, Math.PI * 2)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.stroke()
      shine(ctx, 0, 0, 14)
    } else if (it.shape === 'square') {
      box(ctx, -13, -6, 26, 20, it.color, { stroke: C.ink, line: 3, r: 3 })
      box(ctx, -3, -5, 6, 18, C.white)
      box(ctx, -15, -9, 30, 7, it.color, { stroke: C.ink, line: 3, r: 3 })
      for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * 5, -12, 5, 3, e * 0.5, 0, Math.PI * 2); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke() }
    } else if (it.shape === 'triangle') {
      inked([[0, -13], [12, 13], [-12, 13]], it.color)
      for (const [x, y, q] of [[-4, 8, 2.4], [4, 5, 2.4], [0, -3, 2]]) disc(ctx, x, y, q, C.white, 0, false)
      disc(ctx, 0, -14, 4, C.white, 2.5, false)
    } else {
      ctx.beginPath()
      ctx.moveTo(0, 9)
      ctx.quadraticCurveTo(8, 12, 4, 17)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      inked([[0, -15], [11, -3], [0, 12], [-11, -3]], it.color)
      seg(ctx, 0, -13, 0, 10, 'rgba(255,255,255,0.8)', 2)
      seg(ctx, -9, -3, 9, -3, 'rgba(255,255,255,0.8)', 2)
    }
    ctx.restore()
  }

  draw(ctx) {
    const k = this.k
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), locked = this.time - me.lock < LOCK
      for (const side of [0, 1]) {
        const c0 = this.cell(side, (ROWS - 1) * COLS), p = this.sp(c0.x - k / 2 + (COLS * k) / 2, c0.y - k / 2 + (ROWS * k) / 2, pl)
        box(ctx, p.x - (COLS * k) / 2 - 4, p.y - (ROWS * k) / 2 - 4, COLS * k + 8, ROWS * k + 8, locked ? '#FFB9C0' : '#FFE9BF', { stroke: C.ink, line: 4.5, r: 10 })
        // A set of shelves; the boards sit under each row as its player sees it.
        for (let r = 0; r < ROWS; r++) { const q = this.sp(c0.x - k / 2 + (COLS * k) / 2, c0.y + k * (r - 0.42), pl); box(ctx, q.x - (COLS * k) / 2, q.y - 3.5, COLS * k, 7, '#C98A4B', { stroke: C.ink, line: 2.5, r: 2 }) }
        const pic = side ? this.pics.b : this.pics.a
        pic.forEach((it, i) => {
          const c = this.cell(side, i), q = this.sp(c.x, c.y, pl)
          this.shape(ctx, q.x, q.y, k * 0.3, it, a)
          if (me.found.includes(i)) {
            // Ringed by hand, one stroke that overlaps itself.
            const u = Math.min(1, (this.time - me.when[i]) / 0.28)
            for (const [w, col] of [[8, C.white], [4.5, PLAYER_COLOR[pl]]]) { ctx.beginPath(); for (let n = 0; n <= 24 * u; n++) { const t = (n / 24) * 6.9 - 1.9, d = k * (0.43 + n * 0.0022); ctx.lineTo(q.x + Math.cos(t) * d, q.y + Math.sin(t) * d * 0.96) } ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
          }
        })
      }
      if (locked && me.miss) {
        const q = this.sp(me.miss.x, me.miss.y, pl)
        disc(ctx, q.x, q.y, 10, '#E0364F', 2, false)
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, locked ? 'Not there!' : `Found ${me.found.length} of ${CHANGES} · them ${this.p[1 - pl].found.length}`, t.x, t.y, 17, { angle: a, fill: locked ? '#FFB3BB' : C.white })
    }
  }
}

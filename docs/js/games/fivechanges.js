// Five Changes: two pictures of the same shelf, but five things differ in the second one: a colour, a shape, or
// something missing. Both players get the same pair. Tap a change in either picture; a wrong tap locks you out
// for a moment. First to find all five wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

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
    ctx.beginPath()
    if (it.shape === 'circle') ctx.arc(0, 0, r, 0, Math.PI * 2)
    else if (it.shape === 'square') ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7)
    else if (it.shape === 'triangle') { ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath() }
    else { ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath() }
    ctx.fillStyle = it.color
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    const k = this.k
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), locked = this.time - me.lock < LOCK
      for (const side of [0, 1]) {
        const c0 = this.cell(side, (ROWS - 1) * COLS), p = this.sp(c0.x - k / 2 + (COLS * k) / 2, c0.y - k / 2 + (ROWS * k) / 2, pl)
        box(ctx, p.x - (COLS * k) / 2 - 4, p.y - (ROWS * k) / 2 - 4, COLS * k + 8, ROWS * k + 8, locked ? '#FFD6DB' : '#FFFDF7', { stroke: C.ink, line: 4, r: 10 })
        const pic = side ? this.pics.b : this.pics.a
        pic.forEach((it, i) => {
          const c = this.cell(side, i), q = this.sp(c.x, c.y, pl)
          this.shape(ctx, q.x, q.y, k * 0.3, it, a)
          if (me.found.includes(i)) {
            ctx.beginPath()
            ctx.arc(q.x, q.y, k * 0.44, 0, Math.PI * 2)
            ctx.lineWidth = 4
            ctx.strokeStyle = PLAYER_COLOR[pl]
            ctx.stroke()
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

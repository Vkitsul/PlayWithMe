// Missing Piece: a painting with a hole, and four pieces below. Only one fits: the others are a little off or upside down.
// The same paintings for both. First to mend six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'

export const GOAL = 6, WIDE = 300, HIGH = 170, HOLE = 68, FREEZE = 3
const PAINT = ['#FF5A5A', '#FFD34D', '#4C9BFF', '#7BD88F', '#FF9ECF', '#A86BF0', '#FF8A3D', '#5FD3D3', '#FFFDF3', '#3B3A5A']

/** Shapes from the back to the front, the hole, and four pieces: [x, y, turned] of the part of the painting they show. */
export function painting(random = Math.random) {
  const pick = n => Math.floor(random() * n)
  for (;;) {
    const back = pick(PAINT.length)
    const shapes = Array.from({ length: 30 }, () => ({ kind: pick(3), x: pick(WIDE), y: pick(HIGH), r: 16 + pick(26), a: random() * Math.PI, c: pick(PAINT.length) }))
    const hole = { x: 40 + pick(WIDE - 80 - HOLE), y: 26 + pick(HIGH - 52 - HOLE) }, mid = { x: hole.x + HOLE / 2, y: hole.y + HOLE / 2 }
    // Something has to happen around the middle of the hole, or the pieces look alike.
    if (shapes.filter(s => Math.abs(Math.hypot(s.x - mid.x, s.y - mid.y) - s.r) < HOLE / 3).length < 5) continue
    const d = random() < 0.5 ? 1 : -1, wrong = [[hole.x + 24 * d, hole.y, false], [hole.x, hole.y - 22 * d, false], [hole.x, hole.y, true]]
    const answer = pick(4), pieces = wrong.sort(() => random() - 0.5)
    pieces.splice(answer, 0, [hole.x, hole.y, false])
    return { back, shapes, hole, pieces, answer }
  }
}

/** Paints the part of the picture inside w by h at (x, y); the canvas is already turned so that the part starts at 0, 0. */
function part(ctx, { back, shapes }, x, y, w, h) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  ctx.fillStyle = PAINT[back]
  ctx.fillRect(0, 0, w, h)
  ctx.translate(-x, -y)
  for (const s of shapes) {
    ctx.beginPath()
    if (s.kind === 0) ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    else for (let k = 0; k < (s.kind === 1 ? 4 : 3); k++) { const t = s.a + (k * 2 * Math.PI) / (s.kind === 1 ? 4 : 3); ctx.lineTo(s.x + Math.cos(t) * s.r * 1.2, s.y + Math.sin(t) * s.r * 1.2) }
    ctx.closePath()
    ctx.fillStyle = PAINT[s.c]
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
  ctx.restore()
}

export class MissingPiece extends Scene {
  get hint() { return 'Which piece fills the hole? Some are shifted, one is upside down · first to mend six' }

  build() {
    this.all = Array.from({ length: GOAL }, () => painting())
    this.p = PLAYERS.map(() => ({ k: 0, wrong: -9, at: -1 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.x - this.W / 2) / 88 + 1.5)
    if (!this.live || this.over || this.time - me.wrong < FREEZE || i < 0 || i > 3 || l.y < 56 || l.y > 150) return
    if (i !== this.all[me.k].answer) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === GOAL - 1) return this.finish(pl)
    me.k++
    this.pop('It fits!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], wrong = this.time - me.wrong < FREEZE
      const frame = (x, y, w, h, go, line = C.ink) => {
        const p = this.sp(x, y, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        ctx.translate(-w / 2, -h / 2)
        go()
        ctx.lineWidth = 5
        ctx.strokeStyle = line
        ctx.strokeRect(0, 0, w, h)
        ctx.restore()
      }
      if (this.live || this.over) {
        frame(this.W / 2, 264, WIDE, HIGH, () => {
          part(ctx, g, 0, 0, WIDE, HIGH)
          ctx.fillStyle = C.white
          ctx.fillRect(g.hole.x, g.hole.y, HOLE, HOLE)
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.strokeRect(g.hole.x, g.hole.y, HOLE, HOLE)
        })
        const q = this.sp(this.W / 2 - WIDE / 2 + g.hole.x + HOLE / 2, 264 + HIGH / 2 - g.hole.y - HOLE / 2, pl)
        label(ctx, '?', q.x, q.y, 40, { angle: a })
        g.pieces.forEach(([x, y, turned], i) => frame(this.W / 2 + (i - 1.5) * 88, 104, HOLE, HOLE, () => {
          if (turned) (ctx.translate(HOLE, HOLE), ctx.rotate(Math.PI))
          ctx.globalAlpha = wrong ? 0.4 : 1
          part(ctx, g, x, y, HOLE, HOLE)
          ctx.globalAlpha = 1
        }, wrong && me.at === i ? '#E0364F' : C.ink))
      }
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `Painting ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

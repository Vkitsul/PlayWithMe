// Two Dials: the left dial moves your pen sideways, the right one up and down, and it draws as it goes. Turn both at once to
// cut corners. Draw over the star and the next one lights up. The same stars for both. First to eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 8, REACH = 17
const AREA = { x: 30, y: 180, w: 318, h: 186 }, DIALS = [{ x: 96, y: 104 }, { x: 282, y: 104 }], TURN = 130 / (Math.PI * 2)

/** Stars in the area, each one a good way from the last. */
export function stars(n, random = Math.random) {
  const all = [{ x: AREA.w / 2, y: AREA.h / 2 }]
  while (all.length <= n) {
    const s = { x: 24 + random() * (AREA.w - 48), y: 24 + random() * (AREA.h - 48) }, o = all.at(-1)
    if (Math.abs(s.x - o.x) > 50 && Math.abs(s.y - o.y) > 30) all.push(s)
  }
  return all.slice(1)
}

/** The short way round from one angle to another. */
export const turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

export class TwoDials extends Scene {
  get hint() { return 'Turn the left dial to go sideways, the right one to go up and down · first to draw through eight stars' }

  build() {
    this.all = stars(GOAL)
    this.p = PLAYERS.map(() => ({ k: 0, pen: { x: AREA.w / 2, y: AREA.h / 2 }, line: [], hands: new Map(), turn: [0, 0] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), d = l.x < this.W / 2 ? 0 : 1, o = DIALS[d]
    if (l.y < AREA.y - 4) this.p[pl].hands.set(id, { d, a: Math.atan2(l.y - o.y, l.x - o.x) })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], h = me.hands.get(id)
    if (!h || !this.live || this.over) return
    const l = this.lp(x, y, pl), o = DIALS[h.d], a = Math.atan2(l.y - o.y, l.x - o.x), by = turned(h.a, a), [axis, size] = [['x', 'w'], ['y', 'h']][h.d]
    h.a = a
    me.turn[h.d] += by
    // Clockwise, to the player, is right or up.
    me.pen[axis] = Math.max(6, Math.min(AREA[size] - 6, me.pen[axis] - by * TURN))
    const e = me.line.at(-1)
    if (!e || Math.hypot(e.x - me.pen.x, e.y - me.pen.y) > 4) me.line = [...me.line.slice(-220), { ...me.pen }]
    const s = this.all[me.k]
    if (Math.hypot(s.x - me.pen.x, s.y - me.pen.y) > REACH) return
    buzz(8)
    if (++me.k === GOAL) {
      sfx('cheer')
      me.k = GOAL - 1
      return this.finish(pl)
    }
    sfx('pop')
  }

  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = q => this.sp(AREA.x + q.x, AREA.y + q.y, pl), t = this.sp(this.W / 2, 30, pl), c = at({ x: AREA.w / 2, y: AREA.h / 2 })
      box(ctx, c.x - AREA.w / 2, c.y - AREA.h / 2, AREA.w, AREA.h, '#F4F1E6', { stroke: C.ink, line: 6, r: 16 })
      ctx.beginPath()
      me.line.forEach((q, i) => { const p = at(q); ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y) })
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(60,60,90,0.45)'
      ctx.stroke()
      if (this.live || this.over) { const s = at(this.all[me.k]); label(ctx, '★', s.x, s.y, 34 + Math.sin(this.time * 6) * 3, { angle: a, fill: C.yellow }) }
      const p = at(me.pen)
      disc(ctx, p.x, p.y, 8, PLAYER_COLOR[pl], 4)
      DIALS.forEach((o, d) => {
        const q = this.sp(o.x, o.y, pl), w = this.sp(o.x + Math.cos(Math.PI / 2 + me.turn[d]) * 32, o.y + Math.sin(Math.PI / 2 + me.turn[d]) * 32, pl)
        disc(ctx, q.x, q.y, 52, '#D9D3E8', 6)
        seg(ctx, q.x, q.y, w.x, w.y, C.ink, 9)
        disc(ctx, w.x, w.y, 11, PLAYER_COLOR[pl], 4)
        label(ctx, d ? '↕' : '↔', q.x, q.y, 26, { angle: a, fill: C.white })
      })
      label(ctx, `Star ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

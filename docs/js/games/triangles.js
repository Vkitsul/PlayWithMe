// How Many Triangles? Big ones count too, and those made of several pieces. (Scene from Clock Time.)

import { C, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** `rays` lines from the top to the base and `floors` lines across: every pair of rays makes a triangle with every floor. */
export const count = (rays, floors) => ((rays * (rays - 1)) / 2) * floors

export function figure(random = Math.random) {
  const rays = 3 + Math.floor(random() * 3), floors = 1 + Math.floor(random() * (rays === 5 ? 2 : 3)), right = count(rays, floors), wrong = new Set([(rays - 1) * floors])
  wrong.delete(right)
  while (wrong.size < 3) { const w = right + Math.floor(random() * 9) - 4; if (w > 1 && w !== right) wrong.add(w) }
  const answer = Math.floor(random() * 4), choices = [...wrong].map(String)
  choices.splice(answer, 0, `${right}`)
  // Where the inner rays meet the base and how high the floors lie, 0 to 1.
  const split = n => [...Array(n - 1).keys()].map(k => (k + 1 + (random() - 0.5) * 0.35) / n)
  return { rays: [0, ...split(rays - 1), 1], floors: [0, ...split(floors)], top: 0.25 + random() * 0.5, choices, answer }
}

export class Triangles extends ClockTime {
  get hint() { return 'Count every triangle, the big ones too · first to seven' }
  ask() { return figure() }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  prompt(ctx, pl) {
    if (!this.live && !this.over) return
    const { rays, floors, top } = this.q, T = { x: 60 + top * 258, y: 372 }, at = (u, f) => { const b = { x: 54 + u * 270, y: 182 }; return this.sp(b.x + (T.x - b.x) * f, b.y + (T.y - b.y) * f, pl) }
    const lines = [...rays.map(u => [at(u, 0), at(u, 1)]), ...floors.map(f => [at(0, f), at(1, f)])], [p, q, r] = [at(0, 0), at(1, 0), at(0, 1)]
    const shape = pts => { ctx.beginPath(); for (const o of pts) ctx.lineTo(o.x, o.y); ctx.closePath() }
    // A stained-glass window: every pane its own color, lead between them.
    shape([p, q, r].map(o => ({ x: o.x, y: o.y + 8 })))
    ctx.lineJoin = 'round'
    ctx.lineWidth = 16
    ctx.strokeStyle = 'rgba(60,40,20,0.3)'
    ctx.stroke()
    shape([p, q, r])
    ctx.lineWidth = 18
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 9
    ctx.strokeStyle = '#A5693B'
    ctx.stroke()
    const GLASS = ['#FFB3C7', '#FFE08A', '#9FD8F5', '#B9E6A0', '#D3BBF7'], up = [...floors, 1]
    for (let j = 0; j < up.length - 1; j++) for (let k = 0; k < rays.length - 1; k++) { shape([at(rays[k], up[j]), at(rays[k + 1], up[j]), at(rays[k + 1], up[j + 1]), at(rays[k], up[j + 1])]); ctx.fillStyle = GLASS[(k + j * 2) % 5]; ctx.fill() }
    for (const [a, b] of lines) seg(ctx, a.x, a.y, b.x, b.y, C.ink, 5)
  }
}

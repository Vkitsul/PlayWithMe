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
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.lineTo(q.x, q.y)
    ctx.lineTo(r.x, r.y)
    ctx.closePath()
    ctx.fillStyle = '#FFE9B0'
    ctx.fill()
    for (const [a, b] of lines) seg(ctx, a.x, a.y, b.x, b.y, C.ink, 5)
  }
}

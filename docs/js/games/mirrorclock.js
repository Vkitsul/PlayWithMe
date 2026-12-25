// Mirror Clock: you see the clock in a mirror, so it goes the other way round. What time is it really? (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime, question } from './clocktime.js'

const flip = t => { const n = (1440 - ((t.h % 12) * 60 + t.m)) % 720; return { h: Math.floor(n / 60) || 12, m: n % 60 } }
const text = ({ h, m }) => `${h}:${String(m).padStart(2, '0')}`

/** A clock question whose wrong answers hold the time you would read without thinking of the mirror. */
export function mirrored(random = Math.random) {
  for (;;) {
    const q = question(random), seen = flip(q.time), trap = text(seen)
    if (trap === q.choices[q.answer]) continue
    if (!q.choices.includes(trap)) q.choices[(q.answer + 1 + Math.floor(random() * 3)) % 4] = trap
    return { ...q, seen }
  }
}

export class MirrorClock extends ClockTime {
  get hint() { return 'A clock in the mirror runs backwards · tap the real time · first to seven' }
  ask() { return mirrored() }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  get numbered() { return false }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 272, pl)
    box(ctx, m.x - 112, m.y - 108, 224, 216, '#F0B73E', { stroke: C.ink, line: 5, r: 30 })
    box(ctx, m.x - 98, m.y - 94, 196, 188, '#D5F1F7', { stroke: C.ink, line: 4, r: 20 })
    this.clock(ctx, pl, a, this.live || this.over ? this.q.seen : { h: 12, m: 0 }, this.W / 2, 272, 82)
    // The figures are the wrong way round too.
    for (const [t, dx, dy] of [['12', 0, 53], ['3', -54, 0], ['6', 0, -53], ['9', 54, 0]]) {
      const p = this.sp(this.W / 2 + dx, 272 + dy, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      ctx.scale(-1, 1)
      label(ctx, t, 0, 0, 17, { fill: C.ink, outline: null })
      ctx.restore()
    }
  }
}

// Twins: twelve little monsters, and only two of them are exactly alike. Tap the one and then the other. The same crowd for
// both; a wrong pair stops you for a moment. First to find five pairs.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const GOAL = 5, FREEZE = 1.5, MANY = 12
const COLORS = ['#7BD88F', '#FFB347', '#8FC7FF', '#D9A6FF'], GAPX = 88, GAPY = 92

/** Twelve monsters as [colour, eyes, horns, mouth], eleven of them different, the last one a twin. Two colours at a time, so
 * colour alone gives nothing away. */
export function crowd(random = Math.random) {
  const a = Math.floor(random() * 4), colors = [a, (a + 1 + Math.floor(random() * 3)) % 4], all = []
  for (const c of colors) for (let e = 1; e < 4; e++) for (let h = 0; h < 3; h++) for (let m = 0; m < 3; m++) all.push([c, e, h, m])
  const some = all.sort(() => random() - 0.5).slice(0, MANY - 1)
  return [...some, some[0]].sort(() => random() - 0.5)
}

export class Twins extends Scene {
  get hint() { return 'Tap the two monsters that are exactly alike · first to find five pairs' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.all = crowd()
    this.pair = this.all.flatMap((m, i) => (this.all.some((o, j) => j !== i && `${o}` === `${m}`) ? [i] : []))
    this.done = false
    this.p = PLAYERS.map(() => ({ pick: -1, frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  at(i) { return { x: this.W / 2 + ((i % 4) - 1.5) * GAPX, y: 108 + Math.floor(i / 4) * GAPY } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.all.findIndex((_, k) => Math.abs(this.at(k).x - l.x) < GAPX / 2 && Math.abs(this.at(k).y - l.y) < GAPY / 2)
    if (!this.live || this.over || this.done || i < 0 || this.time - me.frozen < FREEZE) return
    if (me.pick < 0 || me.pick === i) {
      me.pick = me.pick === i ? -1 : i
      return sfx('tick')
    }
    const right = this.pair.includes(i) && this.pair.includes(me.pick)
    if (!right) {
      Object.assign(me, { pick: -1, frozen: this.time })
      sfx('splat')
      return buzz(25)
    }
    this.done = true
    this.score[pl]++
    sfx('cheer')
    buzz(10)
    this.pop('Twins!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.6, () => this.next())
  }

  monster(ctx, [c, eyes, horns, mouth], x, y, a) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a + Math.sin(this.time * 2.2 + x * 0.3 + y) * 0.06)
    // Little feet, then the body with a pale tummy.
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 11, 24, 8, 5, 0, 0, Math.PI * 2); ctx.fillStyle = COLORS[c]; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.stroke() }
    for (const h of [[], [0], [-12, 12]][horns]) for (const [col, w] of [[C.ink, 11], [C.cream, 5]]) seg(ctx, h, -18, h * 1.4, -32, col, w)
    disc(ctx, 0, 0, 25, COLORS[c], 4, false)
    disc(ctx, 0, 11, 11.5, 'rgba(255,255,255,0.32)', 0, false)
    shine(ctx, 0, 0, 25)
    for (let e = 0; e < eyes; e++) {
      const ex = (e - (eyes - 1) / 2) * 14
      disc(ctx, ex, -6, 6.5, C.white, 2.5, false)
      disc(ctx, ex, -6, 2.5, C.ink, 0, false)
    }
    ctx.beginPath()
    if (mouth === 2) ctx.ellipse(0, 11, 5, 6, 0, 0, Math.PI * 2)
    else if (mouth) ctx.arc(0, 5, 9, 0.35, Math.PI - 0.35)
    else (ctx.moveTo(-8, 11), ctx.lineTo(8, 11))
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = ctx.fillStyle = C.ink
    mouth === 2 ? ctx.fill() : ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wrong = this.time - me.frozen < FREEZE
      if (this.live || this.over) this.all.forEach((m, i) => {
        const at = this.at(i), up = i === me.pick || (this.done && this.pair.includes(i)) ? 6 + Math.abs(Math.sin(this.time * 7)) * (this.done ? 9 : 2) : 0, q = { x: at.x + (wrong ? Math.sin(this.time * 45 + i) * 3 * Math.max(0, 1 - (this.time - me.frozen) / 0.5) : 0), y: at.y + up }, p = this.sp(q.x, q.y, pl), base = this.sp(at.x, at.y, pl), col = this.done && this.pair.includes(i) ? C.yellow : i === me.pick ? PLAYER_COLOR[pl] : wrong ? '#A7A3B8' : C.cream
        box(ctx, base.x - 40, base.y - 37, 80, 84, 'rgba(14,8,40,0.55)', { r: 18 })
        box(ctx, p.x - 40, p.y - 42, 80, 84, col, { stroke: C.ink, line: 4, r: 18 })
        const c = this.sp(q.x, q.y - 5, pl)
        this.monster(ctx, m, c.x, c.y, a)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}

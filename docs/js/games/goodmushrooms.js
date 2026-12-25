// Good Mushrooms: some of them are bad, and what makes them bad is a secret: the colour, the spots, the size, or two of these
// together. Pick one and see. Work out the rule and pick only the good ones. The same wood for both. First through three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const N = 4, WOODS = 3, SICK = 3.5
const CELL = 72, MID = 208, CAPS = ['#E8484F', '#8A5CC9', '#FFC93D']

const R = (n, random) => Math.floor(random() * n)

/** A rule: one trait, or from the second wood on two traits that must both be there. */
export function secret(level, random = Math.random) {
  const one = [{ cap: R(3, random) }, { spots: random() < 0.5 }, { big: random() < 0.5 }].sort(() => random() - 0.5)
  return level ? { ...one[0], ...one[1] } : one[0]
}

export const bad = (rule, m) => Object.entries(rule).every(([k, v]) => m[k] === v)

/** Sixteen mushrooms, four to eight of them bad. */
export function wood(level, random = Math.random) {
  for (;;) {
    const rule = secret(level, random), all = Array.from({ length: N * N }, () => ({ cap: R(3, random), spots: random() < 0.5, big: random() < 0.5 })), n = all.filter(m => bad(rule, m)).length
    if (n >= 4 && n <= 8) return { rule, all }
  }
}

export class GoodMushrooms extends Scene {
  get hint() { return 'Pick the good mushrooms · find out what makes one bad: colour, spots, size · first through three woods' }

  build() {
    this.woods = Array.from({ length: WOODS }, (_, i) => wood(i))
    this.p = PLAYERS.map(() => ({ k: 0, got: new Set(), sick: -9 }))
  }

  xy(i) { return { x: this.W / 2 + ((i % N) - 1.5) * CELL, y: MID + (Math.floor(i / N) - 1.5) * CELL } }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { rule, all } = this.woods[me.k]
    if (!this.live || this.over || this.time - me.sick < SICK) return
    const i = all.findIndex((_, k) => { const q = this.xy(k); return Math.abs(q.x - l.x) < CELL / 2 && Math.abs(q.y - l.y) < CELL / 2 })
    if (i < 0 || me.got.has(i)) return
    me.got.add(i)
    if (bad(rule, all[i])) {
      me.sick = this.time
      sfx('splat')
      return buzz(40)
    }
    sfx('pop')
    buzz(5)
    const at = this.sp(this.xy(i).x, this.xy(i).y, pl)
    this.puff(at.x, at.y, CAPS[all[i].cap], 8, 6)
    if (all.some((m, k) => !bad(rule, m) && !me.got.has(k))) return
    sfx('cheer')
    if (me.k === WOODS - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, got: new Set() })
    this.pop('Basket full!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  mushroom(ctx, p, a, m, gone) {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    const s = m.big ? 1.25 : 0.8
    ctx.scale(s, s)
    ctx.globalAlpha = gone ? 0.35 : 1
    // Grass and a shadow, a stalk with its skirt, and a round cap that curls in underneath.
    ctx.beginPath()
    ctx.ellipse(0, 22, 19, 5, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(16,50,30,0.35)'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.quadraticCurveTo(-6, 12, -11, 20)
    ctx.quadraticCurveTo(0, 25, 11, 20)
    ctx.quadraticCurveTo(6, 12, 7, 0)
    ctx.closePath()
    ctx.fillStyle = '#FFF3D9'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const x of [-15, 14]) for (const t of [-0.4, 0.3]) seg(ctx, x, 22, x + Math.sin(t) * 9, 22 - Math.cos(t) * 9, '#7FD07A', 2.5)
    ctx.beginPath()
    ctx.moveTo(-24, 0)
    ctx.bezierCurveTo(-25, -30, 25, -30, 24, 0)
    ctx.bezierCurveTo(20, 8, 8, 4, 0, 4)
    ctx.bezierCurveTo(-8, 4, -20, 8, -24, 0)
    ctx.closePath()
    ctx.fillStyle = CAPS[m.cap]
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(-3, -2, 16, Math.PI * 1.1, Math.PI * 1.45)
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.stroke()
    if (m.spots) for (const [x, y, r] of [[-11, -5, 4], [1, -13, 4.5], [12, -5, 3.5]]) {
      circle(ctx, x, y, r)
      ctx.fillStyle = C.white
      ctx.fill()
    }
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { rule, all } = this.woods[me.k], sick = this.time - me.sick < SICK
      if (this.live || this.over) all.forEach((m, i) => {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl), got = me.got.has(i), off = got && bad(rule, m)
        if (got && !off) return
        this.mushroom(ctx, p, a, m, off)
        if (off) label(ctx, '×', p.x, p.y, 44, { angle: a, fill: '#E0364F' })
      })
      const t = this.sp(this.W / 2, 34, pl), left = w => this.woods[w.k].all.filter((m, i) => !bad(this.woods[w.k].rule, m) && !w.got.has(i)).length, them = this.p[1 - pl]
      label(ctx, `Wood ${me.k + 1} of ${WOODS}, ${left(me)} good ones left · them ${them.k + 1}`, t.x, t.y, 17, { angle: a })
      if (sick) { const b = this.sp(this.W / 2, MID, pl); disc(ctx, b.x, b.y, 44, '#9BD37E', 5); label(ctx, 'Ugh!', b.x, b.y, 25, { angle: a }) }
    }
  }
}

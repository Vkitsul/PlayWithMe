// Lost in the Crowd: the poster shows who is missing. Only one in the crowd has the same colour, the same hat and the same tie.
// The same crowd for both; a wrong tap stops you for a moment. First to find seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label } from '../draw.js'

export const GOAL = 7, CROWD = 26, COLORS = ['#4FB4FF', '#6CCB5F', '#FFC93D', '#FF9A4D', '#B98CFF'], HATS = 4, TIES = 3
const R = 22, FREEZE = 1.5, AREA = { x: 34, y: 128, w: 310, h: 238 }

/** A crowd where the first one is the one to find, and everybody else differs from it in at least one thing. */
export function crowd(random = Math.random) {
  const pick = n => Math.floor(random() * n), one = () => ({ c: pick(COLORS.length), hat: pick(HATS), tie: pick(TIES) }), who = one(), all = [who]
  while (all.length < CROWD) {
    const o = one()
    // Half of them are cousins: they share two of the three.
    if (random() < 0.5) Object.assign(o, [{ c: who.c, hat: who.hat }, { c: who.c, tie: who.tie }, { hat: who.hat, tie: who.tie }][pick(3)])
    if (o.c !== who.c || o.hat !== who.hat || o.tie !== who.tie) all.push(o)
  }
  return all.map(o => { const a = random() * 6.28; return { ...o, x: AREA.x + random() * AREA.w, y: AREA.y + random() * AREA.h, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, z: random() } })
}

export class WantedBlob extends Scene {
  get hint() { return 'Find the one on the poster: the same colour, the same hat, the same tie · first to seven' }

  build() {
    this.score = [0, 0]
    this.stop = [-9, -9]
    this.all = crowd()
    this.found = null
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (!this.live || this.over || this.found !== null || this.time < this.stop[pl] || l.y < AREA.y - R) return
    // Whoever is missing counts first, even half behind somebody else.
    const i = this.all.findIndex(o => Math.hypot(o.x - l.x, o.y - l.y) < R + 5)
    if (i < 0) return
    if (i) {
      this.stop[pl] = this.time + FREEZE
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    this.found = pl
    sfx('pop')
    buzz(10)
    if (this.score[pl] === GOAL) return this.finish(pl)
    this.pop('Found!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.2 })
    this.after(1.1, () => {
      this.found = null
      this.all = crowd()
    })
  }

  tick(dt) {
    if (this.found !== null) return
    for (const o of this.all) {
      o.x += o.vx * dt
      o.y += o.vy * dt
      if ((o.x < AREA.x && o.vx < 0) || (o.x > AREA.x + AREA.w && o.vx > 0)) o.vx *= -1
      if ((o.y < AREA.y && o.vy < 0) || (o.y > AREA.y + AREA.h && o.vy > 0)) o.vy *= -1
    }
  }

  who(ctx, x, y, r, o, a) {
    blob(ctx, x, y, r, COLORS[o.c], { angle: a })
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(r / 22, r / 22)
    if (o.hat === 1) { box(ctx, -15, -23, 30, 6, '#2E2A4A', { stroke: C.ink, line: 2.5, r: 3 }); box(ctx, -9, -36, 18, 14, '#2E2A4A', { stroke: C.ink, line: 2.5, r: 3 }) }
    if (o.hat === 2) { disc(ctx, 0, -26, 8, '#FF5A6B', 3, false); disc(ctx, 0, -26, 3, C.white, 0, false) }
    if (o.hat === 3) { ctx.beginPath(); ctx.moveTo(-11, -18); ctx.lineTo(0, -40); ctx.lineTo(11, -18); ctx.closePath(); ctx.fillStyle = '#37C6B4'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() }
    if (o.tie) {
      ctx.beginPath()
      ctx.moveTo(-11, 11); ctx.lineTo(0, 16); ctx.lineTo(11, 11); ctx.lineTo(11, 22); ctx.lineTo(0, 17); ctx.lineTo(-11, 22)
      ctx.closePath()
      ctx.fillStyle = o.tie === 1 ? '#FF3F58' : C.white
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.restore()
  }

  draw(ctx) {
    const order = this.all.map((o, i) => i).sort((i, j) => this.all[i].z - this.all[j].z)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), stop = this.time < this.stop[pl] && !this.over, p = this.sp(this.W / 2, 72, pl), t = this.sp(this.W / 2 - 108, 72, pl), u = this.sp(this.W / 2 + 108, 72, pl)
      if (this.live || this.over) {
        for (const i of order) { const o = this.all[i], q = this.sp(o.x, o.y, pl); this.who(ctx, q.x, q.y, R, o, a) }
        if (this.found !== null || this.over) { const q = this.sp(this.all[0].x, this.all[0].y, pl); circle(ctx, q.x, q.y, R + 14); ctx.lineWidth = 7; ctx.strokeStyle = C.yellow; ctx.stroke() }
      }
      box(ctx, p.x - 42, p.y - 43, 84, 86, '#FFF1CF', { stroke: C.ink, line: 5, r: 10 })
      const w = this.sp(this.W / 2, 68, pl)
      if (this.live || this.over) this.who(ctx, w.x, w.y, 26, this.all[0], a)
      label(ctx, stop ? 'Not me!' : 'Find me!', t.x, t.y, 19, { angle: a, fill: stop ? C.yellow : C.white })
      label(ctx, `${this.score[pl]} : ${this.score[1 - pl]}`, u.x, u.y, 22, { angle: a })
    }
  }
}

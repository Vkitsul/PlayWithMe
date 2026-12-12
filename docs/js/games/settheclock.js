// Set the Clock: read the time in words and turn the hands to it. Drag near the edge to turn the long hand, the short one goes
// along; drag near the middle to turn the hours. Let go when it is right. The first right clock scores. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const GOAL = 5, DAY = 720
const MID = 232, R = 104, INNER = 52
const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
const PAST = { 5: 'five past', 10: 'ten past', 15: 'quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'quarter to', 50: 'ten to', 55: 'five to' }

/** Minutes since twelve, in words. */
export function words(t) {
  const m = t % 60, h = Math.floor(t / 60)
  return m ? `${PAST[m]} ${HOURS[(h + (m > 30 ? 1 : 0)) % 12]}` : `${HOURS[h]} o’clock`
}

export class SetTheClock extends Scene {
  get hint() { return 'Long hand: drag near the edge · short hand: drag near the middle · let go at the right time · first to five' }

  build() {
    this.score = [0, 0]
    this.p = PLAYERS.map(() => ({ t: 0 }))
    this.next()
  }

  next() {
    const from = this.want ?? 0
    do this.want = 5 * Math.floor(Math.random() * 144); while (Math.abs(this.want - from) < 60)
    this.done = false
    // Both start from the last right time.
    this.p = PLAYERS.map(() => ({ t: from, id: null, hour: false, last: 0, turned: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  angleAt(x, y, pl) { const l = this.lp(x, y, pl); return Math.atan2(l.x - this.W / 2, l.y - MID) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), d = Math.hypot(l.x - this.W / 2, l.y - MID)
    if (!this.live || this.over || this.done || me.id !== null || d > R + 40) return
    Object.assign(me, { id, hour: d < INNER, last: this.angleAt(x, y, pl), turned: 0, from: me.t })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.done) return
    const at = this.angleAt(x, y, pl)
    let d = at - me.last
    if (d > Math.PI) d -= 2 * Math.PI
    if (d < -Math.PI) d += 2 * Math.PI
    me.last = at
    me.turned += d
    const part = me.turned / (2 * Math.PI), step = me.hour ? 60 * Math.round(part * 12) : 5 * Math.round(part * 12), t = (((me.from + step) % DAY) + DAY) % DAY
    if (t === me.t) return
    me.t = t
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.done || this.over || me.t !== this.want) return
    this.done = true
    this.score[pl]++
    sfx('cheer')
    buzz(10)
    this.pop('On time!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.5, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl)
      const at = (r, turn) => this.sp(this.W / 2 + Math.sin(turn * 2 * Math.PI) * r, MID + Math.cos(turn * 2 * Math.PI) * r, pl)
      disc(ctx, m.x, m.y, R + 8, C.cream, 7)
      circle(ctx, m.x, m.y, INNER)
      ctx.fillStyle = 'rgba(255,201,61,0.28)'
      ctx.fill()
      for (let h = 1; h < 13; h++) { const p = at(R - 13, h / 12); label(ctx, `${h}`, p.x, p.y, 18, { angle: a }) }
      const s = at(40, me.t / DAY), l = at(72, (me.t % 60) / 60)
      for (const [q, w] of [[s, 11], [l, 7]]) seg(ctx, m.x, m.y, q.x, q.y, C.ink, w)
      seg(ctx, m.x, m.y, s.x, s.y, PLAYER_COLOR[pl], 5)
      disc(ctx, m.x, m.y, 7, C.yellow, 3, false)
      const w = this.sp(this.W / 2, 72, pl), t = this.sp(this.W / 2, 30, pl), text = words(this.want)
      if (this.live || this.over) label(ctx, text[0].toUpperCase() + text.slice(1), w.x, w.y, 25, { angle: a, fill: C.yellow })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}

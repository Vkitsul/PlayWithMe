// Pearl Dive: hold to dive and steer with your finger; let go to float up. Pick up pearls near the sea floor, but
// they only count once you are back at the surface. Run out of air and you drop what you carry. Most pearls banked
// when time runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const TIME = 50, AIR = 6, SURFACE = 70, PEARLS = 6
const DOWN = 170, UP = 210, SIDE = 260

export class PearlDive extends Scene {
  get hint() { return 'Hold to dive, let go to rise · pearls count once you surface · watch your air' }

  build() {
    this.d = PLAYERS.map(() => ({ x: this.W / 2, y: SURFACE - 20, air: AIR, carry: 0, bank: 0, hold: null, tx: this.W / 2 }))
    this.pearls = PLAYERS.map(() => [])
    this.left = TIME
    for (const pl of PLAYERS) for (let k = 0; k < PEARLS; k++) this.spawn(pl)
  }

  spawn(pl) { this.pearls[pl].push({ x: 30 + Math.random() * (this.W - 60), y: this.H * 0.45 + Math.random() * (this.H * 0.5) }) }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    for (const pl of PLAYERS) {
      const s = this.sp(this.W / 2, SURFACE, pl)
      box(ctx, this.field.x, s.y - 2, this.w - this.field.x * 2, 4, 'rgba(255,255,255,0.6)', { r: 2 })
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.d[pl]
    me.hold = id
    me.tx = this.lp(x, y, pl).x
  }

  touchMove(id, x, y) {
    for (const pl of PLAYERS) if (this.d[pl].hold === id) this.d[pl].tx = this.lp(x, y, pl).x
  }

  touchUp(id) { for (const me of this.d) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.d[pl], under = me.y > SURFACE
      me.y = Math.max(SURFACE - 20, Math.min(this.H - 20, me.y + (me.hold !== null && me.air > 0 ? DOWN : -UP) * dt))
      me.x += Math.max(-SIDE * dt, Math.min(SIDE * dt, me.tx - me.x))
      if (under) me.air = Math.max(0, me.air - dt)
      else {
        me.air = Math.min(AIR, me.air + dt * 3)
        if (me.carry) {
          me.bank += me.carry
          sfx('cheer')
          this.pop(`+${me.carry}`, { players: [pl], size: 30, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: 120 } })
          me.carry = 0
        }
      }
      if (under && me.air <= 0 && me.carry) {
        sfx('splat')
        buzz(30)
        this.pop('Out of air!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 120 } })
        me.carry = 0
      }
      const list = this.pearls[pl], got = list.find(p => Math.hypot(p.x - me.x, p.y - me.y) < 28)
      if (got && me.air > 0) {
        list.splice(list.indexOf(got), 1)
        me.carry++
        sfx('pop')
        buzz(5)
        this.spawn(pl)
      }
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.d.map(me => me.bank)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.d[pl], a = this.angle(pl)
      for (const p of this.pearls[pl]) {
        const q = this.sp(p.x, p.y, pl)
        disc(ctx, q.x, q.y, 13, '#F4B6C8', 3)
        disc(ctx, q.x, q.y, 7, '#FFFDF7', 0)
      }
      const p = this.sp(me.x, me.y, pl)
      blob(ctx, p.x, p.y, 20, PLAYER_COLOR[pl], { angle: a, mood: me.air < 2 && me.y > SURFACE ? 'wow' : 'happy' })
      if (me.carry) label(ctx, `🦪${me.carry}`, p.x + 26, p.y, 14, { angle: a, outline: null })
      // Air meter and score along the player's edge.
      const bar = this.sp(this.W / 2, 22, pl)
      box(ctx, bar.x - 80, bar.y - 6, 160, 12, 'rgba(36,33,59,0.4)', { r: 6 })
      box(ctx, bar.x - 80, bar.y - 6, (160 * me.air) / AIR, 12, me.air < 2 ? '#FF5A6B' : '#7CC4F0', { r: 6 })
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.bank}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}

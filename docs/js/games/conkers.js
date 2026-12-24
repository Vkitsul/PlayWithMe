// Conkers: take turns. Your conker swings on its string; tap when it is right in the middle to smack the other
// one. A clean hit cracks it twice, a glancing one once. Six cracks and a conker breaks.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const HP = 6
const SWING = 0.55, HIT = 0.18

/** 2 for a clean hit, 1 for a glancing one, 0 for a miss: `off` is how far from the middle, from 0 to 1. */
export const damage = off => (off < 0.12 ? 2 : off < 0.35 ? 1 : 0)

export class Conkers extends Scene {
  get countdown() { return false }
  get hint() { return 'On your turn, tap when your conker swings through the middle' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.hp = [HP, HP]
    this.speed = 2.4
    this.swingT = 0
    this.strike = null
    this.sway = PLAYERS.map(() => ({ a: 0, w: 0 }))
    this.len = this.H - 120
  }

  begin() { this.swingT = this.time }

  /** A conker that was hit swings on its string until it hangs still. */
  tick(dt) { for (const s of this.sway) (s.w += (-Math.sin(s.a) * 34 - s.w * 1.5) * dt), (s.a += s.w * dt) }

  /** Swing angle of the striker's conker now. */
  theta() { return Math.sin((this.time - this.swingT) * this.speed) * SWING }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.strike || pl !== this.turn) return
    const th = this.theta(), off = Math.abs(Math.sin(th)) / Math.sin(SWING), dmg = damage(off), foe = 1 - pl
    this.strike = { th, t0: this.time, dmg }
    sfx(dmg ? 'hit' : 'shoot')
    this.after(HIT, () => {
      if (dmg) {
        this.hp[foe] = Math.max(0, this.hp[foe] - dmg)
        const p = this.sp(this.W / 2, this.len + 60, foe)
        this.puff(p.x, p.y, '#B5794A', 10, 6)
        this.confetti(p.x, p.y, ['#9A5426', '#C27A44', '#EBD2A8'], dmg * 12)
        this.sway[foe].w += (th < 0 ? -1 : 1) * dmg * 3.2
        this.shake(dmg * 3)
        buzz(dmg * 20)
      }
      this.pop(dmg === 2 ? 'Smash!' : dmg ? 'Crack!' : 'Miss', { players: PLAYERS, size: 30, color: dmg ? C.yellow : C.white, hold: 0.2, at: { x: this.W / 2, y: this.H * 0.4 } })
    })
    this.after(0.9, () => {
      this.strike = null
      if (!this.hp[foe]) {
        this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
        return this.finish(pl)
      }
      this.turn = foe
      this.speed += 0.12
      this.swingT = this.time
    })
  }

  conker(ctx, pl, th, reach) {
    const top = this.sp(this.W / 2, 50, pl), l = this.len + reach
    const end = this.sp(this.W / 2 + Math.sin(th) * l, 50 + Math.cos(th) * l, pl)
    seg(ctx, top.x, top.y, end.x, end.y, C.ink, 7)
    seg(ctx, top.x, top.y, end.x, end.y, '#F7E3BC', 3.5)
    // A shiny chestnut with its pale cap and a face that feels the cracks.
    blob(ctx, end.x, end.y, 28, '#9A5426', { angle: this.angle(pl), look: this.sp(this.W / 2, this.H * 1.4, pl), mood: this.hp[pl] <= 2 ? 'sad' : reach > 20 ? 'wow' : 'happy' })
    this.facing(ctx, this.W / 2 + Math.sin(th) * l, 50 + Math.cos(th) * l, pl, () => {
      ctx.rotate(th)
      ctx.beginPath()
      ctx.ellipse(0, 23, 12, 5, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#EBD2A8'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
    // Cracks show the damage taken.
    for (let k = 0; k < HP - this.hp[pl]; k++) {
      const a = k * 2.1 + pl
      seg(ctx, end.x + Math.cos(a) * 26, end.y + Math.sin(a) * 26, end.x + Math.cos(a + 0.25) * 17, end.y + Math.sin(a + 0.25) * 17, C.ink, 3), seg(ctx, end.x + Math.cos(a + 0.25) * 17, end.y + Math.sin(a + 0.25) * 17, end.x + Math.cos(a - 0.1) * 9, end.y + Math.sin(a - 0.1) * 9, C.ink, 2.5)
    }
    disc(ctx, top.x, top.y, 13, PLAYER_COLOR[pl], 3)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      let th = this.sway[pl].a, reach = 0
      if (pl === this.turn && !this.over) {
        const st = this.strike
        if (st) {
          const k = Math.min(1, (this.time - st.t0) / HIT), back = Math.max(0, (this.time - st.t0 - HIT) / 0.4)
          th = st.th * (1 - k)
          reach = 100 * (k < 1 ? k : Math.max(0, 1 - back))
        } else if (this.live) th = this.theta()
      }
      this.conker(ctx, pl, th, reach)
      for (let k = 0; k < HP; k++) {
        const t = this.sp(this.W - 26 - k * 22, 30, pl)
        label(ctx, '♥', t.x, t.y, 20, { angle: this.angle(pl), fill: k < this.hp[pl] ? '#FF5A6B' : 'rgba(255,255,255,0.3)' })
      }
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 100, this.strike ? '' : 'Tap in the middle!')
  }
}

// Pig Dice: the classic push-your-luck dice game. On your turn roll as often as you like, adding each roll to the
// turn's pot. Hold to bank the pot; roll a 1 and the pot is lost. First to bank 50 wins.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { dice3, tumble, lay } from '../dice3.js'

export const GOAL = 50
const DIE = 54, ROLL_TIME = 0.6

export class PigDice extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll to grow your pot · Hold to bank it · a 1 loses the pot' }

  build() {
    this.score = [0, 0]
    this.pot = 0
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.face = 1
    this.yaw = 0
    // 'roll' (choose), 'rolling', 'bust' (a 1, passing the turn)
    this.phase = 'roll'
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    box(ctx, this.w / 2 - 90, this.midY - 70, 180, 140, '#2F7A55', { stroke: C.ink, line: 5, r: 30 })
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.die = dice3(v, 1, DIE)[0]
    return v
  }

  /** The two buttons, in the player's local frame. */
  pads() { return [{ name: 'Roll', x: this.W / 2 - 78 }, { name: 'Hold', x: this.W / 2 + 78 }].map(b => ({ ...b, y: 74 })) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, pl = this.turn
    const p = { x: this.w / 2, y: this.midY }
    if (this.phase === 'rolling') v.at(this.die, p, tumble(this.die, t, 0, DIE))
    else {
      lay(this.die, this.face, this.angle(pl) + this.yaw)
      v.at(this.die, p, DIE / 2)
    }
    v.draw(ctx)
    this.drawTurnBar(ctx, this.over ? -1 : pl)
    for (const who of PLAYERS) {
      const a = this.angle(who), mine = who === pl && !this.over
      // Progress to the goal: banked in color, this turn's pot striped on top.
      const bw = this.W - 48, by = 140, q = this.sp(this.W / 2, by, who)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(a)
      box(ctx, -bw / 2, -10 + 4, bw, 20, C.ink, { r: 10 })
      box(ctx, -bw / 2, -10, bw, 20, 'rgba(255,255,255,0.35)', { stroke: C.ink, line: 3, r: 10 })
      const banked = Math.min(1, this.score[who] / GOAL), pot = mine ? Math.min(1 - banked, this.pot / GOAL) : 0
      if (banked > 0) box(ctx, -bw / 2, -10, Math.max(20, bw * banked), 20, PLAYER_COLOR[who], { stroke: C.ink, line: 3, r: 10 })
      if (pot > 0) box(ctx, -bw / 2 + bw * banked - (banked > 0 ? 10 : 0), -10, bw * pot + (banked > 0 ? 10 : 0), 20, C.yellow, { stroke: C.ink, line: 3, r: 10 })
      ctx.restore()
      const s = this.sp(this.W / 2, 112, who)
      label(ctx, `${this.score[who]} of ${GOAL}`, s.x, s.y, 18, { angle: a })
      if (this.over) continue
      if (!mine) {
        const w = this.sp(this.W / 2, 74, who)
        label(ctx, 'Waiting…', w.x, w.y, 22, { angle: a, alpha: 0.6 })
        continue
      }
      const m = this.sp(this.W / 2, this.H - 104, who)
      label(ctx, this.phase === 'bust' ? 'Pig! Pot lost' : `Pot ${this.pot}`, m.x, m.y, 26, { angle: a, fill: this.phase === 'bust' ? '#FF7A85' : C.yellow, scale: this.potBump ?? 1 })
      if (this.phase !== 'roll') continue
      for (const b of this.pads()) this.button(ctx, b.name, b, who, b.name === 'Roll' ? C.yellow : this.pot ? '#8FD8A8' : '#C9C2D6', 136)
    }
  }

  touchDown(id, x, y, who) {
    if (this.over || who !== this.turn || this.phase !== 'roll') return
    const l = this.lp(x, y, who)
    const near = Math.abs(l.x - this.W / 2) < 90 && Math.abs(l.y - this.H) < 90
    const b = this.pads().find(b => Math.abs(l.x - b.x) < 72 && Math.abs(l.y - b.y) < 30)
    if (b?.name === 'Roll' || near) return this.roll()
    if (b?.name === 'Hold' && this.pot) this.hold()
  }

  roll() {
    this.phase = 'rolling'
    sfx('tap')
    buzz(10)
    this.after(ROLL_TIME, () => {
      this.face = 1 + Math.floor(Math.random() * 6)
      this.yaw = Math.random() - 0.5
      buzz(16)
      if (this.face === 1) {
        this.phase = 'bust'
        this.pot = 0
        sfx('splat')
        this.shake(4)
        return this.after(1.2, () => this.pass())
      }
      this.pot += this.face
      this.bump(this, 'potBump', 1.3)
      sfx('pop')
      this.phase = 'roll'
      // Reaching the goal banks at once.
      if (this.score[this.turn] + this.pot >= GOAL) this.hold()
    })
  }

  hold() {
    const pl = this.turn
    this.score[pl] += this.pot
    this.pot = 0
    sfx('hit')
    const p = this.sp(this.W / 2, 140, pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 12)
    if (this.score[pl] >= GOAL) {
      this.pop('Fifty!', { players: [pl], size: 44, color: C.yellow, hold: 0.9 })
      return this.finish(pl)
    }
    this.phase = 'wait'
    this.after(0.5, () => this.pass())
  }

  pass() {
    this.turn = other(this.turn)
    this.pot = 0
    this.phase = 'roll'
  }
}

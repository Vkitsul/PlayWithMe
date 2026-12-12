// Mexico (rules in rules/mexico.js): throw, then keep it or throw again. The dice are drawn as in Pig Dice (games/pig.js).

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { dice3, tumble, lay } from '../dice3.js'
import * as rules from '../rules/mexico.js'

const DIE = 52, ROLL = 0.6

export class Mexico extends Scene {
  get countdown() { return false }
  get hint() { return 'The higher die first, doubles are better, 21 is best · throw again or keep it · the lower throw loses a life' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.rolling = false
    this.yaw = [0.2, -0.3]
  }

  drawStatic(ctx) {
    this.ground(ctx, 'festival')
    box(ctx, this.w / 2 - 110, this.midY - 62, 220, 124, '#2F7A55', { stroke: C.ink, line: 5, r: 30 })
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.dice = dice3(v, 2, DIE)
    return v
  }

  pads() { return [{ name: 'Throw', x: this.W / 2 - 78 }, { name: 'Keep', x: this.W / 2 + 78 }].map(b => ({ ...b, y: 84 })) }

  touchDown(id, x, y, pl) {
    const s = this.s, l = this.lp(x, y, pl)
    if (!this.live || this.over || pl !== s.turn || this.rolling || s.loser !== null) return
    const b = this.pads().find(q => Math.abs(l.x - q.x) < 72 && Math.abs(l.y - q.y) < 32)
    if (b?.name === 'Throw' && rules.canThrow(s)) this.toss()
    else if (b?.name === 'Keep' && s.dice) this.keep()
  }

  toss() {
    this.rolling = true
    sfx('roll')
    buzz(10)
    this.after(ROLL, () => {
      this.s = rules.toss(this.s, [0, 1].map(() => 1 + Math.floor(Math.random() * 6)))
      this.yaw = [Math.random() - 0.5, Math.random() - 0.5]
      this.rolling = false
      sfx('pop')
      if (rules.worth(this.s.dice) === 1000) (sfx('cheer'), this.pop('Mexico!', { size: 44, color: C.yellow, hold: 0.4 }))
      // Nothing left to decide after the last throw.
      if (!rules.canThrow(this.s)) this.after(0.9, () => this.keep())
      this.rolling = !rules.canThrow(this.s)
    })
  }

  keep() {
    this.s = rules.keep(this.s)
    this.rolling = false
    sfx('tap')
    const { loser, cost } = this.s
    if (loser === null) return
    sfx(loser < 0 ? 'tick' : 'splat')
    if (loser < 0) this.pop('A tie!', { size: 34, color: C.white, hold: 0.4 })
    else this.pop(cost > 1 ? 'Two lives!' : 'A life!', { players: [loser], size: 36, color: C.white, hold: 0.4 })
    this.after(1.8, () => {
      const w = rules.winner(this.s)
      if (w !== null) return this.finish(w)
      this.s = rules.next(this.s)
    })
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), s = this.s, show = s.dice ?? s.kept[s.first] ?? [2, 1]
    this.dice.forEach((d, k) => {
      const p = { x: this.w / 2 + (k ? 42 : -42), y: this.midY }
      if (this.rolling && rules.canThrow(s)) return v.at(d, p, tumble(d, this.time + k, 0, DIE))
      lay(d, show[k], this.angle(s.turn) + this.yaw[k])
      v.at(d, p, DIE / 2)
    })
    v.draw(ctx)
    this.drawTurnBar(ctx, this.over || s.loser !== null ? -1 : s.turn)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), mine = pl === s.turn && s.loser === null && !this.over
      for (let k = 0; k < rules.LIVES; k++) { const q = this.sp(this.W / 2 + (k - 2) * 34, 142, pl); disc(ctx, q.x, q.y, 12, k < s.lives[pl] ? PLAYER_COLOR[pl] : 'rgba(0,0,0,0.25)', 4, false) }
      const t = this.sp(this.W / 2, 34, pl), r = this.sp(this.W / 2, 190, pl), o = this.sp(this.W / 2, 226, pl)
      const own = mine ? s.dice : s.kept[pl], other = s.kept[1 - pl]
      if (own) label(ctx, `You: ${rules.read(own)}`, r.x, r.y, 26, { angle: a, fill: C.yellow })
      if (other) label(ctx, `Them: ${rules.read(other)}`, o.x, o.y, 20, { angle: a })
      label(ctx, mine ? `Throw ${Math.min(s.throws + 1, s.most)} of ${s.most}` : 'Waiting…', t.x, t.y, 18, { angle: a, alpha: mine ? 1 : 0.6 })
      if (mine) for (const b of this.pads()) this.button(ctx, b.name, b, pl, b.name === 'Throw' ? (rules.canThrow(s) ? C.yellow : '#C9C2D6') : s.dice ? '#8FD8A8' : '#C9C2D6', 136)
    }
  }
}

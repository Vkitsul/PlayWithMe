// Simon Says: tap the colour only when Simon says so. "Simon says: tap blue!" — first to tap blue scores. Just "Tap
// blue!" — keep your hands still: tapping then freezes you and costs a point. First to seven. (Scene from Clock
// Time.)

import { buzz, sfx } from '../engine.js'
import { ClockTime, FREEZE } from './clocktime.js'

export const COLORS = ['Red', 'Blue', 'Green', 'Yellow'], TRAP = 2.2, SLOW = 4

export function question(random = Math.random) {
  const k = Math.floor(random() * 4), simon = random() < 0.6
  return { simon, text: `${simon ? 'Simon says: tap' : 'Tap'} ${COLORS[k].toLowerCase()}!`, choices: COLORS, answer: simon ? k : -1 }
}

export class SimonSays extends ClockTime {
  get hint() { return 'Tap the colour only when Simon says so · first to seven' }
  ask() {
    this.asked = this.time
    return question()
  }
  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE || this.q.simon) return super.touchDown(id, x, y, pl)
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(this.slot(k).x - l.x) < 80 && Math.abs(this.slot(k).y - l.y) < 27)
    if (k === undefined) return
    // Simon didn't say.
    this.frozen[pl] = this.time
    this.score[pl] = Math.max(0, this.score[pl] - 1)
    sfx('splat')
    buzz(30)
    this.pop('Simon didn’t say!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.4 })
  }

  tick() {
    if (this.wait) return
    if (this.time - this.asked > (this.q.simon ? SLOW : TRAP)) this.q = this.ask()
  }

  prompt(ctx, pl, a) {
    this.card(ctx, pl, a, this.q.text)
  }
}

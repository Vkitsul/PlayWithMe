// Ring Gates: your marble sits inside three turning rings with gaps. Tap and it flies straight up: it needs a gap in every
// ring at the very moment it gets there. The same rings for both, other ones after each escape. First to get out five
// times.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label } from '../draw.js'

export const GOAL = 5, RINGS = [48, 92, 136], GAPS = [3, 3, 2], HALF = [0.52, 0.46, 0.46], FLY = 430, BALL = 8, WAIT = 1.3
const MID = 224, UP = Math.PI / 2

/** How each ring turns: where it starts and how fast. Neighbours turn against each other. */
const rings = random => { const way = random() < 0.5 ? 1 : -1; return RINGS.map((_, i) => ({ from: random() * 6.28, turn: way * (i % 2 ? -1 : 1) * (0.9 + random() * 0.8) })) }

/** Whether ring i has a gap straight up at time t. */
export function open(lv, i, t) {
  const every = (2 * Math.PI) / GAPS[i], a = (((UP - lv[i].from - lv[i].turn * t) % every) + every) % every
  return Math.min(a, every - a) < HALF[i]
}

/** The longest wait for a way out in the first minute and a half. */
export function longest(lv) {
  let last = 0, worst = 0
  for (let t = 0; t < 90; t += 0.05) if (RINGS.every((r, i) => open(lv, i, t + r / FLY))) (worst = Math.max(worst, t - last)), (last = t)
  return Math.max(worst, 90 - last)
}

/** Rings that let the marble out every few seconds. */
export function level(random = Math.random) {
  for (;;) { const lv = rings(random); if (longest(lv) < 7) return lv }
}

export class RingGates extends Scene {
  get hint() { return 'Tap to shoot the marble up through the gaps of all three rings · first to escape five times' }

  build() {
    this.levels = Array.from({ length: GOAL }, () => level())
    this.p = PLAYERS.map(() => ({ n: 0, r: null, until: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.r !== null || this.time < me.until) return
    me.r = 0
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.r === null) continue
      const was = me.r
      me.r += FLY * dt
      const i = RINGS.findIndex(r => was < r && me.r >= r), p = this.sp(this.W / 2, MID + me.r, pl)
      if (i >= 0 && !open(this.levels[me.n], i, this.time)) {
        Object.assign(me, { r: null, until: this.time + WAIT, drop: { r: RINGS[i] - 14, i, t: this.time } })
        this.shake(3)
        this.puff(p.x, p.y, C.yellow, 9, 6)
        sfx('thud')
        buzz(18)
      } else if (me.r > RINGS[2] + 18) {
        Object.assign(me, { r: null, until: this.time + 0.35 })
        this.spark(p.x, p.y, 0.8, C.yellow)
        sfx('cheer')
        if (me.n === GOAL - 1) return this.finish(pl)
        me.n++
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), since = me.drop ? this.time - me.drop.t : 9
      this.local(ctx, pl, () => {
        // A little planet in the middle that everything turns round.
        const g = ctx.createRadialGradient(this.W / 2, MID, 6, this.W / 2, MID, 150)
        g.addColorStop(0, 'rgba(120,160,255,0.5)')
        g.addColorStop(1, 'rgba(120,160,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(this.W / 2 - 150, MID - 150, 300, 300)
        disc(ctx, this.W / 2, MID, 21, '#5B4FA8', 4, false)
        RINGS.forEach((r, i) => {
          const { from, turn } = this.levels[me.n][i], every = (2 * Math.PI) / GAPS[i], struck = me.drop?.i === i ? Math.sin(since * 50) * 5 * Math.max(0, 1 - since * 3) : 0
          for (const [col, w] of [[C.ink, 15], [struck ? C.white : ['#8FC7FF', '#FF8FB1', '#7BD88F'][i], 8], ['rgba(255,255,255,0.55)', 2]]) for (let k = 0; k < GAPS[i]; k++) {
            const at = from + turn * this.time + k * every
            ctx.beginPath()
            ctx.arc(this.W / 2, MID, r + struck + (w === 2 ? 1.5 : 0), at + HALF[i], at + every - HALF[i])
            ctx.lineCap = 'round'
            ctx.lineWidth = w
            ctx.strokeStyle = col
            ctx.stroke()
            // Rivets on the ends, so that the gaps stand out.
            if (w === 8) for (const e of [at + HALF[i], at + every - HALF[i]]) disc(ctx, this.W / 2 + Math.cos(e) * r, MID + Math.sin(e) * r, 7, C.white, 3, false)
          }
        })
      })
      // After a knock it drops back and bounces to a rest in the middle.
      const back = me.r === null && since < 0.9 ? me.drop.r * Math.abs(Math.cos(Math.min(1, since / 0.9) * Math.PI * 2.5)) * (1 - since / 0.9) ** 1.4 : 0, dazed = back > 0 || (me.r === null && since < WAIT)
      const b = this.sp(this.W / 2 + (back ? Math.sin(since * 12) * 7 : 0), MID + (me.r ?? back), pl), t = this.sp(this.W / 2, 34, pl)
      // The marble is the mascot: a glow where it starts, a trail while it flies.
      if (me.r === null) { circle(ctx, b.x, b.y, 22 + Math.sin(this.time * 5) * 3); ctx.fillStyle = 'rgba(255,221,90,0.3)'; ctx.fill() }
      else for (let k = 1; k < 5; k++) { const q = this.sp(this.W / 2, Math.max(MID, MID + me.r - k * 12), pl); circle(ctx, q.x, q.y, BALL + 3 - k * 2); ctx.fillStyle = `rgba(255,255,255,${0.5 - k * 0.1})`; ctx.fill() }
      blob(ctx, b.x, b.y, BALL + 4, PLAYER_COLOR[pl], { angle: a, mood: dazed ? 'sad' : me.r === null ? 'happy' : 'wow' })
      label(ctx, `Escapes ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a, fill: C.white })
    }
  }
}

// Letter Rain: letters fall from the clouds. Slide your bucket under the next letter of the word; a wrong one knocks the
// bucket over for a moment. The same rain for both. First to spell three words.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 3, STUN = 0.9, EVERY = 0.5, FALL = 125, REACH = 30
const CATCH = 104, WORDS = ['TRAIN', 'HORSE', 'CLOUD', 'BREAD', 'PLANT', 'MOUSE', 'TIGER', 'LEMON', 'PIANO', 'SMILE', 'BEACH', 'GHOST', 'STORM', 'JUICE', 'ROBIN', 'WHALE', 'CANDY', 'FLUTE', 'SPORT', 'DREAM']

/** The next drop: mostly letters of the word, so nobody waits long. */
export const drop = (word, random = Math.random) => (random() < 0.75 ? word[Math.floor(random() * word.length)] : String.fromCharCode(65 + Math.floor(random() * 26)))

export class LetterRain extends Scene {
  get hint() { return 'Catch the letters of the word in order · first to spell three words' }

  build() {
    this.score = [0, 0]
    this.words = [...WORDS].sort(() => Math.random() - 0.5)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, n: 0, until: 0 }))
    this.next()
  }

  begin() { this.clock = this.time }

  next() {
    this.word = this.words.pop()
    this.rain = []
    this.clock = this.time
    for (const me of this.p) me.n = 0
  }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) { if (this.live && !this.over) this.p[pl].x = Math.max(28, Math.min(this.W - 28, this.lp(x, y, pl).x)) }

  tick(dt) {
    if (this.hold) return
    if (this.time >= this.clock) {
      this.clock += EVERY
      let x
      do x = 30 + Math.random() * (this.W - 60); while (this.rain.length && Math.abs(this.rain.at(-1).x - x) < 60)
      this.rain.push({ x, y: this.H - 20, c: drop(this.word), done: [false, false] })
    }
    for (const r of this.rain) r.y -= FALL * dt
    for (const r of this.rain) for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (r.done[pl] || Math.abs(r.y - CATCH) > 9 || Math.abs(r.x - me.x) > REACH || this.time < me.until) continue
      r.done[pl] = true
      if (r.c !== this.word[me.n]) {
        me.until = this.time + STUN
        sfx('splat')
        buzz(25)
        continue
      }
      sfx(`note${me.n % 4}`)
      buzz(6)
      if (++me.n < this.word.length) continue
      this.score[pl]++
      this.hold = true
      sfx('cheer')
      this.pop(`${this.word}!`, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
      return this.after(1.4, () => {
        this.hold = false
        this.next()
      })
    }
    this.rain = this.rain.filter(r => r.y > 70)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), out = this.time < me.until
      for (const r of this.rain) {
        if (r.done[pl]) continue
        const p = this.sp(r.x, r.y, pl)
        disc(ctx, p.x, p.y, 17, '#8FD3FF', 4, false)
        label(ctx, r.c, p.x, p.y, 20, { angle: a })
      }
      const b = this.sp(me.x, CATCH - 12, pl)
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(a + (out ? 1.9 : 0))
      box(ctx, -25, -14, 50, 32, out ? '#8A8FA3' : PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 9 })
      ctx.restore()
      ;[...this.word].forEach((c, k) => {
        const p = this.sp(this.W / 2 + (k - (this.word.length - 1) / 2) * 36, 54, pl)
        box(ctx, p.x - 15, p.y - 15, 30, 30, k < me.n ? '#9BD37E' : k === me.n ? C.yellow : C.cream, { stroke: C.ink, line: 3, r: 7 })
        if (this.live || this.over) label(ctx, c, p.x, p.y, 19, { angle: a })
      })
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]}`, t.x, t.y, 16, { angle: a })
    }
  }
}

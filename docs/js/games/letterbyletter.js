// Letter by Letter: find the hidden word, one letter at a time. Every letter that is not in it costs a balloon; with none left you are
// out of the round. Two words of the same kind and length, so peeking does not help. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { WORDS } from './scramble.js'

export const GOAL = 3, LIVES = 7
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', BALL = ['#FF6B6B', '#FFC93D', '#7BC043', '#4C9BFF', '#B98CE8', '#FF9F45', '#4ECDC4']

/** Two different words of one theme, equally long and with equally many different letters. */
export function twoWords(random = Math.random) {
  const ok = WORDS.filter(w => w.word.length > 4), kinds = w => new Set(w).size
  for (;;) {
    const a = ok[Math.floor(random() * ok.length)], like = ok.filter(b => b.theme === a.theme && b.word !== a.word && b.word.length === a.word.length && kinds(b.word) === kinds(a.word))
    if (like.length) return { theme: a.theme, words: [a.word, like[Math.floor(random() * like.length)].word].map(w => w.toUpperCase()) }
  }
}

export class LetterByLetter extends Scene {
  get hint() { return 'Guess the word letter by letter · a wrong letter costs a balloon · first to three' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = twoWords()
    this.won1 = null
    this.p = PLAYERS.map(() => ({ said: new Set(), left: LIVES }))
  }

  key(k) { const r = Math.floor(k / 9); return { x: this.W / 2 + ((k % 9) - (r === 2 ? 3.5 : 4)) * 41, y: 148 - r * 46 } }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), word = this.q.words[pl]
    if (!this.live || this.over || this.won1 !== null || !me.left) return
    const k = [...ABC].findIndex((_, i) => Math.abs(this.key(i).x - l.x) < 20.5 && Math.abs(this.key(i).y - l.y) < 23)
    if (k < 0 || me.said.has(ABC[k])) return
    me.said.add(ABC[k])
    if (!word.includes(ABC[k])) {
      me.left--
      const b = this.ball(me.left), p = this.sp(b.x, b.y, pl)
      this.puff(p.x, p.y, BALL[me.left], 8, 6)
      sfx('splat')
      buzz(25)
      if (me.left || this.p[1 - pl].left) return
      this.won1 = -1
      return this.after(2, () => this.next())
    }
    sfx('tap')
    buzz(5)
    if ([...word].some(c => !me.said.has(c))) return
    this.won1 = pl
    sfx('cheer')
    if (++this.score[pl] === GOAL) return this.finish(pl)
    this.pop('Got it!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], at: { x: this.W / 2, y: 250 }, hold: 0.3 })
    this.after(2, () => this.next())
  }

  ball(i) { return { x: this.W / 2 + (i - 3) * 38, y: 342 + (i % 2) * 16 } }

  draw(ctx) {
    const on = this.live || this.over
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), word = this.q.words[pl], s = this.sp(this.W / 2, 20, pl), t = this.sp(this.W / 2, 196, pl), tell = this.won1 !== null || !me.left
      const hand = this.sp(this.W / 2, 290, pl)
      for (let i = 0; i < me.left; i++) {
        const b = this.ball(i), p = this.sp(b.x, b.y + Math.sin(this.time * 2 + i) * 3, pl)
        seg(ctx, p.x, p.y, hand.x, hand.y, 'rgba(36,33,59,0.5)', 2)
        disc(ctx, p.x, p.y, 17, BALL[i], 4)
      }
      if (on) [...word].forEach((c, i) => {
        const p = this.sp(this.W / 2 + (i - (word.length - 1) / 2) * 46, 245, pl), seen = me.said.has(c)
        box(ctx, p.x - 20, p.y - 24, 40, 48, seen ? C.white : '#E7E1F3', { stroke: C.ink, line: 4, r: 9 })
        if (seen || tell) label(ctx, c, p.x, p.y, 28, { angle: a, fill: seen ? C.ink : '#E0564A', outline: null })
      })
      ;[...ABC].forEach((c, k) => {
        const q = this.key(k), p = this.sp(q.x, q.y, pl), said = me.said.has(c)
        box(ctx, p.x - 18, p.y - 20, 36, 40, said ? (word.includes(c) ? '#9BE08A' : '#B9B3C9') : C.cream, { stroke: C.ink, line: 3, r: 9 })
        label(ctx, c, p.x, p.y, 20, { angle: a, alpha: said ? 0.5 : 1 })
      })
      if (on) label(ctx, me.left ? `It is one of: ${this.q.theme}` : 'Out of balloons!', t.x, t.y, 18, { angle: a, fill: C.yellow })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 15, { angle: a })
    }
  }
}

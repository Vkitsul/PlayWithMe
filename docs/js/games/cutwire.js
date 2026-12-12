// Cut the Wire: six wires and one line of advice that fits exactly one of them. Tap that wire. A wrong cut and you wait
// for the smoke to clear. The same wires and advice for both. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const GOAL = 7, WIRES = 6, FREEZE = 3
const COLORS = { red: '#F0465A', blue: '#3E7BF0', green: '#4DBB5F', yellow: '#FFC93D', white: '#FFFFFF' }
const NTH = ['first', 'second', 'third', 'fourth', 'fifth']

/** All advice that fits exactly one wire: [text, which]. */
export function advice(wires) {
  const list = [], at = c => wires.flatMap((w, i) => (w === c ? [i] : []))
  for (let i = 1; i < WIRES - 1; i++) list.push([`The ${NTH[i]} from the left`, i], [`The ${NTH[i]} from the right`, WIRES - 1 - i])
  for (const c of Object.keys(COLORS)) {
    const is = at(c)
    if (is.length === 1) {
      list.push([`The only ${c} one`, is[0]])
      if (is[0] < WIRES - 1) list.push([`Just right of the ${c} one`, is[0] + 1])
      if (is[0] > 0) list.push([`Just left of the ${c} one`, is[0] - 1])
    }
    if (is.length > 1) list.push([`The last ${c} one on the right`, is.at(-1)], [`The first ${c} one on the left`, is[0]])
    if (is.length > 2) list.push([`The second ${c} one from the left`, is[1]])
    if (!is.length) continue
    for (const d of Object.keys(COLORS)) {
      const between = wires.flatMap((_, i) => (i && i < WIRES - 1 && ((wires[i - 1] === c && wires[i + 1] === d) || (wires[i - 1] === d && wires[i + 1] === c)) ? [i] : []))
      if (c < d && between.length === 1) list.push([`Between a ${c} and a ${d} one`, between[0]])
    }
  }
  return list
}

/** Six wires, with the advice of a random kind rather than mostly counting from a side. */
export function question(random = Math.random) {
  const names = Object.keys(COLORS), wires = Array.from({ length: WIRES }, () => names[Math.floor(random() * names.length)])
  const all = advice(wires), colour = all.filter(([text]) => !/^The \w+ from/.test(text)), from = random() < 0.8 && colour.length ? colour : all
  const [text, answer] = from[Math.floor(random() * from.length)]
  return { wires, text, answer }
}

export class CutWire extends Scene {
  get hint() { return 'Read the advice and cut the one wire it fits · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = question()
    this.cut = null
  }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  x(i) { return this.W / 2 + (i - (WIRES - 1) / 2) * 54 }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = Math.round((l.x - this.x(0)) / 54)
    if (!this.live || this.over || this.cut !== null || i < 0 || i >= WIRES || l.y < 60 || l.y > 290 || this.time - this.frozen[pl] < FREEZE) return
    if (i !== this.q.answer) {
      this.frozen[pl] = this.time
      const p = this.sp(this.x(i), 170, pl)
      this.puff(p.x, p.y, '#8A8FA3', 22, 9)
      sfx('boom')
      return buzz(30)
    }
    this.cut = i
    this.score[pl]++
    sfx('pop')
    buzz(8)
    this.pop('Snip!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.2, () => {
      this.cut = null
      this.q = question()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE, show = this.live || this.over
      this.local(ctx, pl, () => {
        box(ctx, 14, 50, this.W - 28, 250, '#3B3654', { stroke: C.ink, line: 5, r: 20 })
        for (let i = 0; show && i < WIRES; i++) {
          const x = this.x(i), parts = this.cut === i ? [[72, 150], [196, 278]] : [[72, 278]]
          for (const [from, to] of parts) {
            seg(ctx, x, from, x, to, C.ink, 18)
            seg(ctx, x, from, x, to, COLORS[this.q.wires[i]], 11)
          }
        }
        for (const y of [62, 272]) box(ctx, 26, y, this.W - 52, 16, '#8A93A8', { stroke: C.ink, line: 4, r: 6 })
      })
      const q = this.sp(this.W / 2, 334, pl), t = this.sp(this.W / 2, 26, pl)
      if (show) label(ctx, frozen ? 'Wrong one! Wait…' : this.q.text, q.x, q.y, 23, { angle: a, fill: frozen ? '#FFB3BB' : C.white })
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 17, { angle: a })
    }
  }
}

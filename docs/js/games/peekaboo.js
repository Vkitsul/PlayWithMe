// Peekaboo: a picture hides under thirty-six tiles, and they drop off one by one. Who sees first what it is? A wrong guess and you
// are out until the next picture. (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** Pictures by kind, so that the wrong answers are near the right one. */
export const KINDS = [
  [['🦊', 'fox'], ['🐻', 'bear'], ['🐯', 'tiger'], ['🦁', 'lion'], ['🐼', 'panda'], ['🐨', 'koala'], ['🐮', 'cow'], ['🐷', 'pig'], ['🐸', 'frog'], ['🐵', 'monkey'], ['🐰', 'rabbit'], ['🐶', 'dog'], ['🐱', 'cat']],
  [['🦒', 'giraffe'], ['🐘', 'elephant'], ['🦓', 'zebra'], ['🐪', 'camel'], ['🐢', 'turtle'], ['🐙', 'octopus'], ['🦀', 'crab'], ['🐳', 'whale'], ['🦆', 'duck'], ['🦉', 'owl'], ['🐌', 'snail'], ['🐝', 'bee'], ['🦋', 'butterfly']],
  [['🍎', 'apple'], ['🍒', 'cherries'], ['🍓', 'strawberry'], ['🍑', 'peach'], ['🍊', 'orange'], ['🍋', 'lemon'], ['🍐', 'pear'], ['🍍', 'pineapple'], ['🍉', 'melon'], ['🍌', 'banana'], ['🍇', 'grapes'], ['🍅', 'tomato'], ['🥕', 'carrot'], ['🌽', 'corn']],
  [['🍕', 'pizza'], ['🍔', 'burger'], ['🍩', 'doughnut'], ['🍪', 'cookie'], ['🧀', 'cheese'], ['🍿', 'popcorn'], ['🍰', 'cake'], ['🍦', 'ice cream'], ['🥐', 'croissant'], ['🍳', 'fried egg'], ['🌭', 'hot dog'], ['🍟', 'chips']],
  [['🚗', 'car'], ['🚌', 'bus'], ['🚒', 'fire truck'], ['🚜', 'tractor'], ['🚀', 'rocket'], ['🚁', 'helicopter'], ['🚲', 'bicycle'], ['🚂', 'train'], ['⛵', 'sailboat'], ['🛴', 'scooter'], ['✈️', 'plane']],
  [['🎸', 'guitar'], ['🎺', 'trumpet'], ['🎻', 'violin'], ['🥁', 'drum'], ['🎹', 'piano'], ['☂️', 'umbrella'], ['⏰', 'alarm'], ['📷', 'camera'], ['🔑', 'key'], ['🎈', 'balloon'], ['🕯️', 'candle'], ['🔨', 'hammer'], ['✂️', 'scissors']],
]
export const ACROSS = 6, EVERY = 0.3
const SIZE = 204, MID = 270, mix = (a, random) => a.map(v => [random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1])

/** A picture, four names for it and the order its tiles drop off. */
export function picture(random = Math.random) {
  const kind = mix(KINDS[Math.floor(random() * KINDS.length)], random).slice(0, 4), answer = Math.floor(random() * 4)
  return { sign: kind[answer][0], choices: kind.map(k => k[1]), answer, order: mix([...Array(ACROSS * ACROSS).keys()], random) }
}

export class Peekaboo extends ClockTime {
  get hint() { return 'Tap what is under the tiles as soon as you see it · a wrong guess and you miss that picture · first to seven' }

  ask() {
    this.out = [false, false]
    this.at = this.time
    return picture()
  }

  begin() { this.at = this.time }

  drawStatic(ctx) { this.ground(ctx, 'carnival') }

  touchDown(id, x, y, pl) {
    if (this.out[pl]) return
    super.touchDown(id, x, y, pl)
    if (this.frozen[pl] !== this.time || this.over) return
    this.out[pl] = true
    if (!this.out.every(Boolean)) return
    // Nobody got it: show it and go on.
    this.wait = true
    this.after(1.2, () => {
      this.wait = false
      this.q = this.ask()
    })
  }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, MID, pl), side = SIZE / ACROSS, gone = this.wait || this.over ? 99 : this.live ? Math.floor((this.time - this.at) / EVERY) : 0
    box(ctx, m.x - SIZE / 2 - 8, m.y - SIZE / 2 - 8, SIZE + 16, SIZE + 16, '#FFFDF4', { stroke: C.ink, line: 5, r: 16 })
    label(ctx, this.q.sign, m.x, m.y, 168, { angle: a, outline: null })
    for (const i of this.q.order.slice(gone)) {
      // The picture turns with its reader, and so do the tiles.
      const p = this.sp(this.W / 2 + ((i % ACROSS) - (ACROSS - 1) / 2) * side, MID + (Math.floor(i / ACROSS) - (ACROSS - 1) / 2) * side, pl)
      box(ctx, p.x - side / 2, p.y - side / 2, side, side, (i + Math.floor(i / ACROSS)) % 2 ? '#C98A4B' : '#B5763A', { stroke: C.ink, line: 2, r: 4 })
    }
    if (this.out[pl] && !this.wait) label(ctx, 'Not this time…', m.x, m.y, 26, { angle: a, fill: C.yellow })
  }
}

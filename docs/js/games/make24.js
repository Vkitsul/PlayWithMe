// Make 24: four numbers, four signs. Tap a number, a sign, then another number to put the two together; get the
// last one to 24. Every hand can be done. As many as you can in two minutes.

import { buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Solo, tile } from '../solo.js'

const TIME = 120, GOAL = 24, OPS = ['+', '−', '×', '÷']

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
/** Numbers are kept as fractions [top, bottom] so 8 ÷ 3 × 9 comes out exact. */
const frac = (n, d = 1) => (d < 0 ? frac(-n, -d) : [n / (gcd(n, d) || 1), d / (gcd(n, d) || 1)])
export function apply(op, [a, b], [c, d]) {
  if (op === '+') return frac(a * d + c * b, b * d)
  if (op === '−') return frac(a * d - c * b, b * d)
  if (op === '×') return frac(a * c, b * d)
  return c === 0 ? null : frac(a * d, b * c)
}
const show = ([n, d]) => (d === 1 ? `${n}` : `${n}/${d}`)

/** Whether these numbers can make 24. */
export function solvable(nums) {
  if (nums.length === 1) return nums[0][0] === GOAL && nums[0][1] === 1
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) {
    if (i === j) continue
    const rest = nums.filter((_, k) => k !== i && k !== j)
    for (const op of OPS) {
      const v = apply(op, nums[i], nums[j])
      if (v && solvable([...rest, v])) return true
    }
  }
  return false
}

export function deal(random = Math.random) {
  for (;;) {
    const nums = Array.from({ length: 4 }, () => frac(1 + Math.floor(random() * 9)))
    if (solvable(nums)) return nums
  }
}

export class Make24 extends Solo {
  get hint() { return 'Tap a number, a sign, then another number · end on 24' }

  build() {
    const a = this.area
    this.points = 0
    this.tw = Math.min(150, (a.w - 40) / 2)
    this.cx = this.w / 2
    this.top = a.y + 30
    this.ops = OPS.map((op, k) => ({ op, x: this.cx + (k - 2) * 76 + 6, y: this.top + this.tw * 2 + 50, w: 64, h: 64 }))
    this.tools = [['Reset', -1], ['Skip', 1]].map(([name, s]) => ({ name, x: this.cx + s * 80 - 68, y: this.top + this.tw * 2 + 140, w: 136, h: 54 }))
    this.next()
  }

  next() {
    this.hand = deal()
    this.reset()
  }

  reset() {
    this.nums = this.hand.map(v => ({ v }))
    this.pick = null
    this.op = null
  }

  /** The four number tiles in a square; a tile that was used up stays empty. */
  slot(k) {
    const s = this.tw
    return { x: this.cx - s - 6 + (k % 2) * (s + 12), y: this.top + Math.floor(k / 2) * (s + 12), w: s, h: s - 10 }
  }

  get left() { return Math.max(0, TIME - this.elapsed) }

  drawStatic(ctx) { this.backdrop(ctx, 'cafe', 'tables') }

  touchDown(id, x, y) {
    if (this.dead || this.t0 === undefined) return
    const hit = b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    const k = [0, 1, 2, 3].find(k => this.nums[k] && hit(this.slot(k)))
    if (k !== undefined) {
      sfx('tick')
      if (this.pick === null || k === this.pick) {
        this.pick = k === this.pick ? null : k
        this.op = null
        return
      }
      if (this.op === null) return void (this.pick = k)
      const v = apply(this.op, this.nums[this.pick].v, this.nums[k].v)
      if (!v) {
        buzz(20)
        return this.say("Can't ÷ 0", this.w / 2, this.top + this.tw, { size: 28, color: '#FF7A85' })
      }
      this.nums[this.pick] = null
      this.nums[k] = { v }
      this.bump(this.nums[k], 's', 1.25)
      this.pick = this.op = null
      sfx('tap')
      const left = this.nums.filter(Boolean)
      if (left.length === 1) this.check(left[0].v)
      return
    }
    const op = this.ops.find(hit)
    if (op && this.pick !== null) {
      this.op = op.op
      return sfx('tick')
    }
    const tool = this.tools.find(hit)
    if (tool?.name === 'Reset') this.reset()
    if (tool?.name === 'Skip') this.next()
    if (tool) sfx('pop')
  }

  check(v) {
    if (v[0] === GOAL && v[1] === 1) {
      this.points++
      this.bumpHud()
      this.confetti(this.w / 2, this.top + this.tw, [C.yellow, C.white, '#6CCB5F'], 30)
      this.say('24!', this.w / 2, this.top + this.tw, { size: 48, color: C.yellow, hold: 0.3 })
      sfx('cheer')
      buzz(15)
      this.after(0.6, () => !this.dead && this.next())
    } else {
      this.say(`${show(v)}, not 24`, this.w / 2, this.top + this.tw, { size: 30, color: '#FF7A85', hold: 0.3 })
      sfx('splat')
      buzz(25)
      this.after(0.8, () => !this.dead && this.reset())
    }
  }

  tick() {
    if (this.dead || this.left > 0) return
    this.dead = true
    this.say("Time's up!", this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
    sfx('big')
    this.after(1.4, () => this.finish(this.points))
  }

  draw(ctx) {
    for (let k = 0; k < 4; k++) {
      const s = this.slot(k), n = this.nums[k]
      if (!n) {
        tile(ctx, s.x, s.y, s.w, s.h, 'rgba(255,255,255,0.15)', { r: 22, depth: 0, line: 2, light: null })
        continue
      }
      const on = this.pick === k
      tile(ctx, s.x, s.y, s.w, s.h, on ? '#FFE48A' : C.cream, { r: 22, depth: 6, line: on ? 5 : 3 })
      const text = show(n.v)
      label(ctx, text, s.x + s.w / 2, s.y + s.h / 2 - 3, Math.min(s.h * 0.5, (s.w * 1.4) / text.length), { fill: C.ink, outline: null, scale: n.s ?? 1 })
    }
    for (const b of this.ops) {
      tile(ctx, b.x, b.y, b.w, b.h, this.op === b.op ? C.yellow : this.pick === null ? '#B9C2D6' : '#9FD8FF', { r: 20 })
      label(ctx, b.op, b.x + b.w / 2, b.y + b.h / 2 - 3, 34, { fill: C.ink, outline: null })
    }
    for (const b of this.tools) {
      tile(ctx, b.x, b.y, b.w, b.h, b.name === 'Skip' ? '#FFC1C8' : C.cream, { r: 20 })
      label(ctx, b.name, b.x + b.w / 2, b.y + b.h / 2 - 2, 22, { fill: C.ink, outline: null })
    }
    this.drawHud(ctx, this.points, { extra: ['TIME', `${Math.ceil(this.left)}`] })
  }
}

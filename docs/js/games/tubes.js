// Color Tubes: tap a tube, then another, to pour its top color across. A color can only go onto the same color
// or into an empty tube. Sort every tube to one color in as few pours as you can.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A']
const CAP = 4, KINDS = COLORS.length, TUBES = KINDS + 2

/** Pours from `a` to `b` in place; returns how many layers moved. */
export function pour(tubes, a, b) {
  const from = tubes[a], to = tubes[b]
  if (a === b || !from.length || to.length >= CAP) return 0
  const c = from[from.length - 1]
  if (to.length && to[to.length - 1] !== c) return 0
  let n = 0
  while (from.length && from[from.length - 1] === c && to.length < CAP) {
    to.push(from.pop())
    n++
  }
  return n
}

export const solved = tubes => tubes.every(t => !t.length || (t.length === CAP && t.every(c => c === t[0])))

/** Whether a deal can be sorted, by a bounded search. */
export function solvable(start, limit = 60000) {
  const seen = new Set(), stack = [start.map(t => [...t])]
  while (stack.length && seen.size < limit) {
    const s = stack.pop()
    if (solved(s)) return true
    const key = s.map(t => t.join('')).sort().join('|')
    if (seen.has(key)) continue
    seen.add(key)
    for (let a = 0; a < s.length; a++) for (let b = 0; b < s.length; b++) {
      // Pouring a single-color tube into an empty one gets nowhere.
      if (!s[b].length && s[a].every(c => c === s[a][0])) continue
      const next = s.map(t => [...t])
      if (pour(next, a, b)) stack.push(next)
    }
  }
  return false
}

export function deal(random = Math.random) {
  for (;;) {
    const balls = shuffle([...Array(KINDS * CAP).keys()].map(i => i % KINDS), random)
    const tubes = Array.from({ length: TUBES }, (_, i) => (i < KINDS ? balls.slice(i * CAP, i * CAP + CAP) : []))
    if (tubes.some(t => t.length && t.every(c => c === t[0]))) continue
    if (solvable(tubes)) return tubes
  }
}

export class ColorTubes extends Solo {
  get hint() { return 'Tap a tube, then another, to pour · one color per tube' }
  get unit() { return 'moves' }

  build() {
    const a = this.area
    this.tubes = deal()
    this.initial = this.tubes.map(t => [...t])
    this.history = []
    this.moves = 0
    this.pick = -1
    this.tw = Math.min(54, (a.w - 40) / 4 - 18, ((a.h - 150) / 2 - 26) / (0.86 * CAP))
    this.th = this.tw * 0.86 * CAP + 26
    this.rowY = [a.y + 34, a.y + 34 + this.th + 44]
    const by = this.rowY[1] + this.th + 48
    this.buttons = { undo: { x: this.w / 2 - 70, y: by }, reset: { x: this.w / 2 + 70, y: by } }
  }

  spot(i) {
    const row = Math.floor(i / 4), col = i % 4, gap = (this.field.w - 4 * this.tw) / 4
    return { x: this.field.x + gap / 2 + col * (this.tw + gap), y: this.rowY[row] }
  }

  touchDown(id, x, y) {
    if (this.over) return
    for (const [name, b] of Object.entries(this.buttons)) if (Math.abs(x - b.x) < 60 && Math.abs(y - b.y) < 24) return this.press(name)
    for (let i = 0; i < TUBES; i++) {
      const p = this.spot(i)
      if (x < p.x - 10 || x > p.x + this.tw + 10 || y < p.y - 30 || y > p.y + this.th + 10) continue
      if (this.pick < 0) {
        if (!this.tubes[i].length) return buzz(4)
        this.pick = i
        sfx('tick')
        return
      }
      if (this.pick === i) {
        this.pick = -1
        return
      }
      const before = this.tubes.map(t => [...t]), n = pour(this.tubes, this.pick, i)
      if (!n) {
        this.wrong = { i, t: this.time }
        this.pick = -1
        return buzz(6)
      }
      this.history.push(before)
      this.moves++
      this.bumpHud()
      this.poured = { from: this.pick, to: i, t: this.time, color: COLORS[this.tubes[i][this.tubes[i].length - 1]] }
      this.pick = -1
      sfx('splash')
      buzz(10)
      const t = this.tubes[i]
      if (t.length === CAP && t.every(c => c === t[0])) {
        const q = this.spot(i)
        this.confetti(q.x + this.tw / 2, q.y, [COLORS[t[0]], C.white, C.yellow], 18)
        sfx('cheer')
      }
      if (solved(this.tubes)) {
        this.say('Sorted!', this.w / 2, this.h / 2, { size: 46, color: C.yellow, hold: 0.6 })
        this.after(1, () => this.finish(this.moves))
      }
      return
    }
    this.pick = -1
  }

  press(name) {
    sfx('pop')
    this.pick = -1
    if (name === 'undo' && this.history.length) {
      this.tubes = this.history.pop()
      this.moves++
    } else if (name === 'reset') {
      this.tubes = this.initial.map(t => [...t])
      this.history = []
    }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'lab') }

  draw(ctx) {
    const { tw, th } = this, layer = (th - 26) / CAP
    for (let i = 0; i < TUBES; i++) {
      const p = this.spot(i), lift = this.pick === i ? -22 : 0, shake = this.wrong?.i === i && this.time - this.wrong.t < 0.25 ? Math.sin(this.time * 60) * 3 : 0
      const x = p.x + shake, y = p.y + lift, t = this.tubes[i]
      const full = t.length === CAP && t.every(c => c === t[0])
      // Glass, then the liquid inside, then the rim.
      box(ctx, x + 3, y + 6, tw, th, 'rgba(36,33,59,0.25)', { r: [6, 6, tw / 2, tw / 2] })
      box(ctx, x, y, tw, th, 'rgba(255,255,255,0.35)', { r: [6, 6, tw / 2, tw / 2] })
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x + 4, y + 4, tw - 8, th - 8, [3, 3, tw / 2 - 4, tw / 2 - 4])
      ctx.clip()
      t.forEach((c, k) => {
        const ly = y + th - 4 - (k + 1) * layer
        ctx.fillStyle = COLORS[c]
        ctx.fillRect(x, ly, tw, layer + 1)
        ctx.fillStyle = 'rgba(255,255,255,0.25)'
        ctx.fillRect(x, ly, tw, 4)
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        circle(ctx, x + tw * 0.3 + Math.sin(this.time * 2 + k + i) * 3, ly + layer * 0.5, 2.5)
        ctx.fill()
      })
      ctx.restore()
      box(ctx, x, y, tw, th, null, { stroke: full ? C.yellow : C.ink, line: full ? 4 : 3, r: [6, 6, tw / 2, tw / 2] })
      box(ctx, x - 5, y - 4, tw + 10, 10, '#E6F4FF', { stroke: C.ink, line: 3, r: 5 })
      box(ctx, x + tw * 0.18, y + 12, 5, th - 36, 'rgba(255,255,255,0.6)', { r: 3 })
    }
    // A drop arcing over from the last pour.
    const po = this.poured
    if (po && this.time - po.t < 0.25) {
      const k = (this.time - po.t) / 0.25, a = this.spot(po.from), b = this.spot(po.to)
      const x = a.x + this.tw / 2 + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 60 - 10
      circle(ctx, x, y, 8)
      ctx.fillStyle = po.color
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    for (const [name, b] of Object.entries(this.buttons)) {
      const off = name === 'undo' && !this.history.length
      box(ctx, b.x - 58, b.y - 18, 116, 40, C.ink, { r: 20 })
      box(ctx, b.x - 58, b.y - 21, 116, 40, off ? '#CFC8D8' : name === 'undo' ? C.yellow : C.white, { stroke: C.ink, line: 3, r: 20 })
      label(ctx, name === 'undo' ? 'Undo' : 'Restart', b.x, b.y - 1, 17, { fill: C.ink, outline: null })
    }
    this.drawHud(ctx, String(this.moves), { title: 'POURS' })
  }
}

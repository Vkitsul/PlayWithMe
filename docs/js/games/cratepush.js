// Crate Push: shove every crate onto a flower spot in the yard. Crates only go forward, one at a time, and get stuck
// in corners. Tap a spot to walk there, tap a crate next to you or swipe to push. Six yards; the score is all your steps.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, label } from '../draw.js'
import { Solo, tile } from '../solo.js'

/** # wall, $ crate, . spot, * crate on a spot, @ you, + you on a spot. `par` is the fewest steps (Tools/rules.test.mjs). */
export const LEVELS = [
  { par: 5, rows: ['#######', '#     #', '# $ . #', '#  @  #', '#######'] },
  { par: 16, rows: ['#######', '#. .  #', '# $$  #', '#  #  #', '#  @  #', '#######'] },
  { par: 18, rows: ['  ####  ', '###  ###', '#  $   #', '# #.#$ #', '#  .   #', '###@ ###', '  ####  '] },
  { par: 23, rows: [' ###### ', ' #    # ', '##$##.##', '#  $   #', '# . $. #', '### @ ##', '  ##### '] },
  { par: 24, rows: ['########', '#  .   #', '# $##$ #', '#  .@  #', '# $##  #', '#  .   #', '########'] },
  { par: 29, rows: [' ##### ', ' #   # ', ' #$# ##', '## . .#', '# $ @ #', '#     #', '#######'] },
]
const STEP = 0.08, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export function parse(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), walls = new Set(), goals = new Set(), crates = []
  let me = 0
  rows.forEach((r, y) => [...r.padEnd(w)].forEach((ch, x) => {
    const i = y * w + x
    if (ch === '#') walls.add(i)
    if ('.*+'.includes(ch)) goals.add(i)
    if ('$*'.includes(ch)) crates.push(i)
    if ('@+'.includes(ch)) me = i
  }))
  return { w, h, walls, goals, crates, me }
}

export class CratePush extends Solo {
  get unit() { return 'moves' }
  get hint() { return 'Tap to walk · tap a crate beside you or swipe to push' }

  build() {
    this.level = -1
    this.moves = 0
    this.next()
  }

  next() {
    this.level++
    this.yard = parse(LEVELS[this.level].rows)
    const a = this.area, { w, h } = this.yard
    this.k = Math.floor(Math.min((a.w - 16) / w, (a.h - 150) / h, 56))
    this.ox = Math.round(this.w / 2 - (w * this.k) / 2)
    this.oy = Math.round(a.y + (a.h - 110 - h * this.k) / 2)
    const by = this.oy + h * this.k + 24
    this.undoBtn = { x: this.w / 2 - 136, y: by, w: 128, h: 46 }
    this.resetBtn = { x: this.w / 2 + 8, y: by, w: 128, h: 46 }
    this.restart()
    if (this.level) this.paintBackground()
  }

  restart() {
    this.me = this.yard.me
    this.crates = [...this.yard.crates]
    this.history = []
    this.path = []
    this.used = 0
    this.walk = null
  }

  cell(i) { const w = this.yard.w; return { x: this.ox + (i % w + 0.5) * this.k, y: this.oy + (Math.floor(i / w) + 0.5) * this.k } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'western')
    const { w, h, walls, goals } = this.yard, k = this.k
    for (let i = 0; i < w * h; i++) {
      if (walls.has(i) || !this.inside(i)) continue
      const p = this.cell(i)
      box(ctx, p.x - k / 2, p.y - k / 2, k, k, (i % w + Math.floor(i / w)) % 2 ? '#E8C9A0' : '#F0D5AE')
    }
    for (const i of walls) {
      const p = this.cell(i)
      tile(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 6, '#9A8C80', { r: 6, depth: 4 })
    }
    for (const i of goals) {
      const p = this.cell(i)
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(p.x + Math.cos(a) * k * 0.15, p.y + Math.sin(a) * k * 0.15, k * 0.12, 0, Math.PI * 2)
        ctx.fillStyle = '#FF8FB8'
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(p.x, p.y, k * 0.09, 0, Math.PI * 2)
      ctx.fillStyle = C.yellow
      ctx.fill()
    }
  }

  /** Floor the player can ever reach (so the yard outside the walls stays bare). */
  inside(i) {
    this.floor ??= new Map()
    if (!this.floor.has(this.level)) {
      const { w, h, walls } = this.yard, seen = new Set([this.yard.me]), q = [this.yard.me]
      while (q.length) {
        const j = q.shift()
        for (const [dc, dr] of DIRS) {
          const c = j % w + dc, r = Math.floor(j / w) + dr, n = r * w + c
          if (c >= 0 && r >= 0 && c < w && r < h && !walls.has(n) && !seen.has(n)) {
            seen.add(n)
            q.push(n)
          }
        }
      }
      this.floor.set(this.level, seen)
    }
    return this.floor.get(this.level).has(i)
  }

  /** One step in a direction, pushing a crate if one is there. */
  step([dc, dr]) {
    const { w, walls } = this.yard, to = this.me + dc + dr * w
    if (walls.has(to)) return false
    const c = this.crates.indexOf(to)
    if (c >= 0) {
      const beyond = to + dc + dr * w
      if (walls.has(beyond) || this.crates.includes(beyond)) return false
      this.history.push({ me: this.me, crates: [...this.crates] })
      this.crates[c] = beyond
      sfx(this.yard.goals.has(beyond) ? 'pop' : 'tap')
      buzz(8)
    } else this.history.push({ me: this.me, crates: [...this.crates] })
    this.walk = { from: this.me, t0: this.time }
    this.me = to
    this.moves++
    this.used++
    this.bumpHud()
    if (this.crates.every(i => this.yard.goals.has(i))) this.clear()
    return true
  }

  /** Steps from the player to cell `to` around walls and crates, without pushing. */
  route(to) {
    const { w, h, walls } = this.yard, prev = new Map([[this.me, null]]), q = [this.me]
    while (q.length) {
      const i = q.shift()
      if (i === to) break
      for (const d of DIRS) {
        const c = i % w + d[0], r = Math.floor(i / w) + d[1], n = r * w + c
        if (c < 0 || r < 0 || c >= w || r >= h || walls.has(n) || this.crates.includes(n) || prev.has(n)) continue
        prev.set(n, [i, d])
        q.push(n)
      }
    }
    if (!prev.has(to)) return null
    const out = []
    for (let i = to; prev.get(i); i = prev.get(i)[0]) out.unshift(prev.get(i)[1])
    return out
  }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchUp(id, x, y) {
    const s = this.swipe
    this.swipe = null
    if (!s || s.id !== id || this.done) return
    const dx = x - s.x, dy = y - s.y
    if (Math.hypot(dx, dy) > 24) {
      this.path = []
      return this.step(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]) || buzz(4)
    }
    const hit = b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    if (hit(this.undoBtn)) return this.undo()
    if (hit(this.resetBtn)) {
      if (this.history.length) sfx('tick')
      return this.restart()
    }
    const { w, h } = this.yard, c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k), i = r * w + c
    if (c < 0 || r < 0 || c >= w || r >= h) return
    const dc = c - (this.me % w), dr = r - Math.floor(this.me / w)
    if (this.crates.includes(i)) {
      if (Math.abs(dc) + Math.abs(dr) === 1) return this.step([dc, dr]) || buzz(4)
      return buzz(4)
    }
    const path = this.route(i)
    if (!path) return buzz(4)
    this.path = path
    sfx('tick')
  }

  undo() {
    const last = this.history.pop()
    if (!last) return buzz(4)
    this.me = last.me
    this.crates = last.crates
    this.path = []
    this.walk = null
    sfx('tick')
  }

  clear() {
    this.done = true
    this.path = []
    const perfect = this.used === LEVELS[this.level].par
    this.confetti(this.w / 2, this.oy + (this.yard.h * this.k) / 2, [C.yellow, C.white, '#FF8FB8'], perfect ? 36 : 20)
    this.say(perfect ? 'Perfect!' : 'Yard done!', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.5 })
    sfx('cheer')
    if (this.level >= LEVELS.length - 1) {
      this.stopped = this.time
      return this.after(1.4, () => this.finish(this.moves))
    }
    this.after(1.2, () => {
      this.done = false
      this.next()
    })
  }

  tick() {
    if (this.path.length && (!this.walk || this.time - this.walk.t0 >= STEP) && !this.done) this.step(this.path.shift())
  }

  draw(ctx) {
    const t = this.time, k = this.k
    for (const i of this.crates) {
      const p = this.cell(i), home = this.yard.goals.has(i)
      tile(ctx, p.x - k * 0.42, p.y - k * 0.44, k * 0.84, k * 0.8, home ? '#7CC65C' : '#D98E48', { r: 6, depth: 5 })
      box(ctx, p.x - k * 0.28, p.y - k * 0.3, k * 0.56, k * 0.52, null, { stroke: 'rgba(36,33,59,0.45)', line: 2.5, r: 3 })
      if (home) label(ctx, '✓', p.x, p.y - k * 0.04, k * 0.4, { outline: null })
    }
    let p = this.cell(this.me)
    if (this.walk) {
      const f = Math.min(1, (t - this.walk.t0) / STEP), a = this.cell(this.walk.from)
      p = { x: a.x + (p.x - a.x) * f, y: a.y + (p.y - a.y) * f }
    }
    blob(ctx, p.x, p.y - 2, k * 0.36, C.blue, { blink: t % 3.4 > 3.28 })
    for (const [b, text, on] of [[this.undoBtn, 'Undo', this.history.length], [this.resetBtn, 'Restart', this.history.length]]) {
      tile(ctx, b.x, b.y, b.w, b.h, on ? C.cream : '#CFC9DA', { r: 23 })
      label(ctx, text, b.x + b.w / 2, b.y + b.h / 2, 19, { fill: C.ink, outline: null })
    }
    label(ctx, `Best route ${LEVELS[this.level].par} · you ${this.used}`, this.w / 2, this.undoBtn.y + this.undoBtn.h + 22, 15, { alpha: 0.9 })
    this.drawHud(ctx, this.moves, { title: 'STEPS', extra: ['YARD', `${this.level + 1}/${LEVELS.length}`] })
  }
}

// Window Wash: every window on your side of the building is grubby. Rub it with the sponge: only what the sponge passes
// over gets clean, so mind the corners. Now and then a pigeon drops a mess on a window, the same one for both. First to
// make every window shine wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const COLS = 3, ROWS = 3, CELLS = 6, SPONGE = 23, RUB = 1 / 150, CLEAN = 0.09, BIRD = [5, 9]
const W = 96, H = 92, TALL = 372

/** Rub the sponge at (x, y), in pixels from a pane's top left, over a grid of dirt; returns how dirty it is on average. */
export function rub(cells, x, y, by) {
  for (let k = 0; k < cells.length; k++) {
    const cx = ((k % CELLS) + 0.5) * (W / CELLS), cy = (Math.floor(k / CELLS) + 0.5) * (H / CELLS)
    if (Math.hypot(cx - x, cy - y) < SPONGE) cells[k] = Math.max(0, cells[k] - by)
  }
  return cells.reduce((s, v) => s + v, 0) / cells.length
}

export class WindowWash extends Scene {
  get hint() { return 'Rub each window clean, corners too · pigeons make a mess now and then · first to finish' }

  build() {
    this.p = PLAYERS.map(() => ({ dirt: Array(COLS * ROWS).fill(1), cells: Array.from({ length: COLS * ROWS }, () => Array(CELLS * CELLS).fill(1)), rub: new Map(), shone: Array(COLS * ROWS).fill(-9), foam: [], cv: null }))
    this.seed = Array.from({ length: 90 }, () => Math.random())
    this.bird = null
    this.nextBird = BIRD[0] + Math.random() * (BIRD[1] - BIRD[0])
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  pane(k) { return { x: this.W / 2 + ((k % COLS) - 1) * 112, y: 90 + Math.floor(k / COLS) * 108, w: W, h: H } }

  hit(l) { return [...Array(COLS * ROWS).keys()].find(k => { const p = this.pane(k); return Math.abs(l.x - p.x) < p.w / 2 && Math.abs(l.y - p.y) < p.h / 2 }) }

  touchDown(id, x, y, pl) { if (this.live && !this.over) this.p[pl].rub.set(id, this.lp(x, y, pl)) }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], last = me.rub.get(id)
    if (!last || !this.live || this.over) return
    const l = this.lp(x, y, pl), k = this.hit(l), far = Math.min(60, Math.hypot(l.x - last.x, l.y - last.y))
    me.rub.set(id, l)
    if (far > 2 && me.foam.length < 40) me.foam.push({ x: l.x + (Math.random() - 0.5) * 34, y: l.y + (Math.random() - 0.5) * 34, r: 3 + Math.random() * 6, t: this.time })
    if (k === undefined || me.dirt[k] <= 0) return
    const p = this.pane(k), c = this.grime(pl).getContext('2d')
    me.dirt[k] = rub(me.cells[k], l.x - p.x + W / 2, p.y + H / 2 - l.y, far * RUB)
    // Wipe the same spot off the picture of the dirt.
    c.save()
    c.beginPath()
    c.rect(p.x - W / 2, TALL - p.y - H / 2, W, H)
    c.clip()
    c.globalCompositeOperation = 'destination-out'
    c.globalAlpha = Math.min(1, far * RUB * 1.5)
    circle(c, l.x, TALL - l.y, SPONGE)
    c.fill()
    c.restore()
    if (me.dirt[k] > CLEAN) return
    me.dirt[k] = 0
    me.cells[k].fill(0)
    me.shone[k] = this.time
    c.clearRect(p.x - W / 2, TALL - p.y - H / 2, W, H)
    const at = this.sp(p.x, p.y, pl)
    this.spark(at.x, at.y, 0.8, '#FFFFFF')
    sfx('pop')
    buzz(6)
    if (me.dirt.every(v => v <= 0)) this.finish(pl)
  }

  /** A picture of the dirt on all windows of a player, seen their way up. */
  grime(pl) {
    const me = this.p[pl]
    if (me.cv) return me.cv
    me.cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(this.W), height: TALL })
    for (let k = 0; k < COLS * ROWS; k++) this.smear(pl, k, 1)
    return me.cv
  }

  smear(pl, k, much) {
    const p = this.pane(k), c = this.grime(pl).getContext('2d')
    c.save()
    c.beginPath()
    c.rect(p.x - W / 2, TALL - p.y - H / 2, W, H)
    c.clip()
    if (much === 1) { c.fillStyle = 'rgba(128,104,72,0.82)'; c.fillRect(p.x - W / 2, TALL - p.y - H / 2, W, H) }
    for (let i = 0; i < 14; i++) {
      const u = this.seed[(k * 9 + i) % 90], v = this.seed[(k * 9 + i * 7 + 3) % 90]
      circle(c, p.x + (u - 0.5) * W, TALL - p.y + (v - 0.5) * H, 6 + v * 15)
      c.fillStyle = i % 3 ? 'rgba(92,72,46,0.3)' : 'rgba(176,152,112,0.35)'
      c.fill()
    }
    c.restore()
  }

  touchUp(id, x, y, pl) { this.p[pl].rub.delete(id) }

  tick() {
    if (this.t0 === null) this.t0 = this.time
    if (this.time - this.t0 < this.nextBird) return
    // A pigeon drops by the same window on both sides.
    const k = Math.floor(Math.random() * COLS * ROWS)
    for (const pl of PLAYERS) {
      // A round mess in the middle of the pane.
      const me = this.p[pl], p = this.pane(k), c = this.grime(pl).getContext('2d')
      me.cells[k] = me.cells[k].map((v, i) => (Math.hypot((i % CELLS) - 2.5, Math.floor(i / CELLS) - 2.5) < 2.2 ? 1 : v))
      me.dirt[k] = me.cells[k].reduce((s, v) => s + v, 0) / me.cells[k].length
      for (const [col, r] of [['#6F7F58', 1], ['#F4F1DC', 0.8]]) for (let i = 0; i < 9; i++) { circle(c, p.x + Math.cos(i * 0.7) * (i ? 22 : 0), TALL - p.y + Math.sin(i * 0.7) * (i ? 20 : 0), (i ? 6 + (i % 3) * 3 : 24) * r); c.fillStyle = col; c.fill() }
    }
    this.bird = { k, at: this.time }
    this.nextBird = this.time - this.t0 + BIRD[0] + Math.random() * (BIRD[1] - BIRD[0])
    sfx('splat')
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], dirty = q => this.p[q].dirt.filter(v => v > 0).length
      me.foam = me.foam.filter(f => this.time - f.t < 0.9)
      // The wall, and the rooms behind the glass: sky in some, a lamp and a curtain in others.
      box(ctx, 4, -TALL + 6, this.W - 8, TALL - 44, '#D98E6B', { stroke: C.ink, line: 4, r: 10 })
      for (let r = 0; r < 14; r++) for (let q = 0; q < 6; q++) box(ctx, 14 + q * 62 + (r % 2) * 24, -TALL + 14 + r * 23, 34, 9, 'rgba(255,255,255,0.1)', { r: 3 })
      me.dirt.forEach((v, k) => {
        const p = this.pane(k), x = p.x - W / 2, y = -p.y - H / 2, since = this.time - me.shone[k]
        box(ctx, x - 5, y - 5, W + 10, H + 10, '#FFF3DE', { stroke: C.ink, line: 4, r: 7 })
        box(ctx, x, y, W, H, k % 3 === 1 ? '#FFE3A8' : '#A9DDFF', { r: 3 })
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, W, H)
        ctx.clip()
        if (k % 3 === 1) {
          seg(ctx, p.x, y, p.x, y + 26, C.ink, 4)
          disc(ctx, p.x, y + 32, 13, C.yellow, 3, false)
          for (const s of [-1, 1]) box(ctx, p.x + s * 40 - 13, y - 4, 26, H + 8, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 8 })
        } else {
          for (const [dx, r] of [[-22, 11], [-6, 15], [12, 11]]) { circle(ctx, p.x + dx + Math.sin(this.time * 0.4 + k) * 12, -p.y - 8, r); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill() }
          if (k % 2) { seg(ctx, x + 70, y + H, x + 70, y + H - 26, '#3E9A50', 5); disc(ctx, x + 70, y + H - 32, 10, '#FF8FB1', 3, false); box(ctx, x + 56, y + H - 14, 28, 18, '#C9774A', { stroke: C.ink, line: 3, r: 4 }) }
        }
        ctx.restore()
        if (v > 0) return
        // A clean pane: two bright streaks, and a gleam that runs across it once.
        for (const [o, w] of [[16, 8], [30, 4]]) seg(ctx, x + o, y + H - 14, x + o + 26, y + 12, 'rgba(255,255,255,0.55)', w)
        if (since < 0.5) { ctx.globalAlpha = 1 - since * 2; box(ctx, x + since * 2 * (W - 20), y, 20, H, C.white, { r: 4 }); ctx.globalAlpha = 1 }
      })
      ctx.drawImage(this.grime(pl), 0, -TALL)
      for (const f of me.foam) { const u = (this.time - f.t) / 0.9; ctx.globalAlpha = 1 - u; disc(ctx, f.x, -f.y + u * 26, f.r * (1 - u * 0.4), 'rgba(255,255,255,0.9)', 1.5, false); ctx.globalAlpha = 1 }
      for (const l of me.rub.values()) {
        box(ctx, l.x - 25, -l.y - 17, 50, 34, C.yellow, { stroke: C.ink, line: 4, r: 9 })
        for (const [dx, dy] of [[-13, -6], [2, 5], [13, -4]]) disc(ctx, l.x + dx, -l.y + dy, 3.5, '#E0A020', 0, false)
      }
      if (this.bird && this.time - this.bird.at < 1.6) {
        // The pigeon flaps over and away.
        const p = this.pane(this.bird.k), u = (this.time - this.bird.at) / 1.6, x = p.x + (u - 0.05) * 330, y = -p.y - 40 - u * 90, flap = Math.sin(this.time * 34) * 15
        for (const s of [-1, 1]) for (const [w, col] of [[11, C.ink], [6, '#C3C6D6']]) seg(ctx, x + s * 7, y, x + s * 24, y - flap, col, w)
        blob(ctx, x, y, 14, '#9AA0B8', { mood: 'happy' })
      }
      label(ctx, `${dirty(pl)} dirty · them ${dirty(1 - pl)}`, this.W / 2, -20, 16)
    })
  }
}

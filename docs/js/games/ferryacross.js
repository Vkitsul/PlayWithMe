// Ferry Across, after the old riddle of the wolf, the goat and the cabbage: take everybody over the river. Some may never be
// left alone together. Tap who comes along, then the boat. The same crossings for both. First to finish three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

const EATS = [['fox', 'hen'], ['hen', 'corn'], ['dog', 'cat'], ['cat', 'mouse'], ['mouse', 'cheese'], ['cat', 'fish'], ['hen', 'worm'], ['mouse', 'corn']]
const PAINT = { fox: '#FF8A3D', hen: '#FFFDF3', corn: '#FFD34D', dog: '#B98A5E', cat: '#8A8FA3', mouse: '#C9C6D6', cheese: '#FFE08A', fish: '#5FD3D3', worm: '#FF9ECF' }
/** Who travels, how many fit in the boat besides the ferryman, and the fewest trips there and back. */
export const CROSSINGS = [
  [{ who: ['fox', 'hen', 'corn'], seats: 2, trips: 3 }, { who: ['dog', 'cat', 'mouse'], seats: 2, trips: 3 }, { who: ['cat', 'mouse', 'cheese'], seats: 2, trips: 3 }],
  [{ who: ['fox', 'hen', 'corn'], seats: 1, trips: 7 }, { who: ['dog', 'cat', 'mouse'], seats: 1, trips: 7 }, { who: ['cat', 'mouse', 'cheese'], seats: 1, trips: 7 }],
  [{ who: ['dog', 'cat', 'fish', 'mouse'], seats: 2, trips: 5 }, { who: ['fox', 'hen', 'corn', 'worm'], seats: 2, trips: 5 }, { who: ['cat', 'mouse', 'cheese', 'corn'], seats: 2, trips: 5 }],
]

export const pairs = who => EATS.filter(p => p.every(x => who.includes(x)))
/** Somebody on the bank would be eaten. */
export const trouble = bank => pairs(bank)[0] ?? null

/** Fewest trips to take all of them over, or -1. */
export function trips(who, seats) {
  const seen = new Set(['0']), all = 2 ** who.length - 1
  // A state is the set of those on the far side, and the side of the boat.
  for (let row = [[0, 0]], n = 0; row.length; n++) {
    if (row.some(([over]) => over === all)) return n
    const next = []
    for (const [over, side] of row) for (let load = 0; load <= all; load++) {
      const here = side ? over : all & ~over
      if ((load & here) !== load || load.toString(2).replace(/0/g, '').length > seats || trouble(who.filter((_, i) => (here & ~load) >> i & 1))) continue
      const to = [side ? over & ~load : over | load, 1 - side], key = to[1] ? `${to[0]}b` : `${to[0]}`
      if (!seen.has(key)) (seen.add(key), next.push(to))
    }
    row = next
  }
  return -1
}

export class FerryAcross extends Scene {
  get hint() { return 'Tap who comes along, then tap the river · never leave an eater with its meal · first to finish three' }

  build() {
    this.all = CROSSINGS.map(c => c[Math.floor(Math.random() * c.length)])
    this.p = PLAYERS.map(() => ({ k: 0, ...this.fresh() }))
  }

  fresh() { return { far: [], load: [], side: 0, boat: 0, stop: 0, said: '' } }

  /** Where someone is: on a bank, or on a seat of the boat. */
  xy(me, w) {
    const { who } = this.all[me.k], s = me.load.indexOf(w), x = this.W / 2 + (who.indexOf(w) - (who.length - 1) / 2) * 84
    return s >= 0 ? { x: this.W / 2 + 20 + s * 72, y: 152 + me.boat * 98 } : { x, y: me.far.includes(w) ? 320 : 78 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // The river runs across the whole screen between two sandy banks.
    for (const pl of PLAYERS) this.facing(ctx, 0, 201, pl, () => {
      const left = -this.field.x - 6, right = this.w - this.field.x + 6
      const band = (grow, col, line) => {
        ctx.beginPath()
        for (let x = left; x <= right + 12; x += 12) ctx.lineTo(x, -86 - grow + Math.sin(x * 0.045) * 4)
        for (let x = right + 12; x >= left; x -= 12) ctx.lineTo(x, 86 + grow + Math.sin(x * 0.05 + 2) * 4)
        ctx.closePath()
        ctx.fillStyle = col
        ctx.fill()
        if (line) { ctx.lineWidth = 4; ctx.strokeStyle = line; ctx.stroke() }
      }
      band(11, '#F0D79A', C.ink)
      band(0, '#4FB4E8', '#2F8FC0')
    })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { who, seats } = this.all[me.k]
    if (!this.live || this.over || this.time < me.stop) return
    const w = who.find(v => { const q = this.xy(me, v); return Math.abs(q.x - l.x) < 38 && Math.abs(q.y - l.y) < 28 })
    if (w && me.load.includes(w)) return (me.load = me.load.filter(v => v !== w)), sfx('tick')
    if (w) {
      if (me.far.includes(w) !== !!me.side || me.load.length >= seats) return buzz(10)
      me.load = [...me.load, w]
      return sfx('tap')
    }
    if (l.y < 116 || l.y > 286) return
    const bank = who.filter(v => me.far.includes(v) === !!me.side && !me.load.includes(v)), bad = trouble(bank)
    if (bad) {
      sfx('splat')
      buzz(35)
      return Object.assign(me, this.fresh(), { stop: this.time + 1.8, said: `The ${bad[0]} got the ${bad[1]}!` })
    }
    me.side = 1 - me.side
    me.stop = this.time + 0.4
    this.tween(me, 'boat', me.side, 0.35)
    sfx('splash')
    this.after(0.36, () => {
      if (this.over) return
      me.far = me.side ? [...me.far, ...me.load] : me.far.filter(v => !me.load.includes(v))
      me.load = []
      if (me.far.length < who.length) return
      sfx('cheer')
      if (me.k === CROSSINGS.length - 1) return this.finish(pl)
      Object.assign(me, this.fresh(), { k: me.k + 1 })
      this.pop('All over!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
    })
  }

  /** The face of an animal, or a meal, about 40 across. */
  beast(ctx, who) {
    const col = PAINT[who], tri = (...p) => { ctx.beginPath(); for (let k = 0; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.fill() }
    const oval = (x, y, rx, ry, fill, line = 3.5, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (line) (ctx.lineWidth = line), (ctx.strokeStyle = C.ink), ctx.stroke() }
    const eyes = (d, y, r = 2.6) => { for (const s of [-1, 1]) oval(s * d, y, r, r * 1.2, C.ink, 0) }
    ctx.lineCap = 'round'
    if (who === 'fox' || who === 'cat') {
      for (const s of [-1, 1]) { ctx.fillStyle = col; tri(s * 17, -22, s * 18, -4, s * 5, -13); ctx.fillStyle = '#FFC2CF'; ctx.beginPath(); for (const [x, y] of [[15, -16], [15, -8], [9, -12]]) ctx.lineTo(s * x, y); ctx.fill() }
      oval(0, 0, 20, 16, col)
      if (who === 'fox') for (const s of [-1, 1]) oval(s * 9, 6, 8, 7, C.white, 0)
      eyes(7, -2)
      oval(0, 6, 3, 2.4, who === 'fox' ? C.ink : '#FF9EB5', 0)
      if (who === 'cat') for (const s of [-1, 1]) for (const d of [3, 8]) seg(ctx, s * 11, d + 1, s * 23, d * 1.4 - 1, C.ink, 2)
    } else if (who === 'dog') {
      oval(0, 0, 19, 17, col)
      for (const s of [-1, 1]) oval(s * 18, -1, 6, 13, '#8A5E38', 3.5, s * -0.25)
      oval(0, 7, 10, 7.5, '#EBD0AE', 2.5)
      eyes(7, -4)
      oval(0, 4, 4, 3, C.ink, 0)
    } else if (who === 'mouse') {
      for (const s of [-1, 1]) { oval(s * 15, -12, 10, 10, col); oval(s * 15, -12, 5.5, 5.5, '#FFC2CF', 0) }
      oval(0, 2, 16, 14, col)
      eyes(6, 0)
      oval(0, 8, 3.2, 2.8, '#FF7A9A', 0)
    } else if (who === 'hen') {
      for (const x of [-6, 0, 6]) oval(x, -18 + Math.abs(x) * 0.3, 4.5, 6, '#F0465A', 3)
      oval(0, 0, 18, 17, col)
      eyes(8, -3)
      ctx.fillStyle = '#FFB02E'
      tri(-6, 1, 6, 1, 0, 9)
      oval(0, 13, 3, 4, '#F0465A', 2)
    } else if (who === 'corn') {
      oval(0, -2, 11, 20, col)
      for (const y of [-14, -8, -2, 4]) for (const x of [-5, 0, 5]) oval(x, y, 2, 2.2, '#E5A823', 0)
      for (const s of [-1, 1]) oval(s * 9, 7, 6, 15, '#5FC36A', 3.5, s * 0.45)
    } else if (who === 'cheese') {
      ctx.fillStyle = col
      tri(-21, 4, 19, -15, 21, 4)
      box(ctx, -21, 3, 42, 14, col, { stroke: C.ink, line: 3.5, r: 3 })
      for (const [x, y, r] of [[-10, 10, 3.4], [6, 9, 4], [10, -5, 3]]) oval(x, y, r, r, '#E0AE3C', 0)
    } else if (who === 'fish') {
      ctx.fillStyle = col
      tri(12, 0, 25, -11, 25, 11)
      oval(-3, 0, 19, 13, col)
      oval(-13, -3, 3, 3.4, C.ink, 0)
      for (const x of [-2, 5]) { ctx.beginPath(); ctx.arc(x, 0, 6, -1.1, 1.1); ctx.lineWidth = 2.5; ctx.strokeStyle = '#2E9C9C'; ctx.stroke() }
    } else {
      for (const [w, c] of [[17, C.ink], [10, col]]) { ctx.beginPath(); ctx.moveTo(-18, 10); ctx.bezierCurveTo(-8, -14, 2, 24, 14, -8); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke() }
      for (const x of [11, 17]) oval(x, -9, 1.9, 2.3, C.ink, 0)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { who, seats } = this.all[me.k]
      // Waves run along the river, and the boat leaves a wake.
      this.facing(ctx, 0, 201, pl, () => { for (let k = 0; k < 16; k++) { const x = ((k * 71 + this.time * 22) % (this.w + 40)) - 20 - this.field.x, y = -72 + ((k * 37) % 146); seg(ctx, x, y, x + 16, y, 'rgba(255,255,255,0.4)', 3.5) } })
      if (me.boat > 0 && me.boat < 1) this.facing(ctx, this.W / 2, 152 + me.boat * 98, pl, () => { for (const s of [-1, 1]) for (const k of [0, 1, 2]) seg(ctx, s * (66 + k * 14), (me.side ? 1 : -1) * (6 + k * 14), s * (74 + k * 14), (me.side ? 1 : -1) * (18 + k * 14), 'rgba(255,255,255,0.75)', 5) })
      const b = this.sp(this.W / 2 + (seats - 1) * 16, 152 + me.boat * 98, pl), w = 150 + (seats - 1) * 72
      box(ctx, b.x - w / 2, b.y - 32, w, 64, '#B98A5E', { stroke: C.ink, line: 5, r: 26 })
      const f = this.sp(this.W / 2 - 46, 152 + me.boat * 98, pl)
      blob(ctx, f.x, f.y, 21, PLAYER_COLOR[pl], { angle: a })
      this.facing(ctx, this.W / 2 - 46, 152 + me.boat * 98, pl, () => {
        // A straw hat and an oar for the ferryman.
        box(ctx, -23, -19, 46, 8, '#F2C14E', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, -12, -30, 24, 13, '#F2C14E', { stroke: C.ink, line: 3, r: 6 })
        for (const [w, col] of [[9, C.ink], [4.5, '#E5B073']]) seg(ctx, -26, -12, -34, 36 + Math.sin(this.time * 3) * 3, col, w)
        box(ctx, -42, 30 + Math.sin(this.time * 3) * 3, 14, 20, '#E5B073', { stroke: C.ink, line: 3, r: 6 })
      })
      if (this.live || this.over) for (const v of who) {
        const q = this.xy(me, v), p = this.sp(q.x, q.y, pl)
        // Hungry eyes: whoever could eat somebody here licks their lips by hopping about.
        const bank = who.filter(o => !me.load.includes(o) && me.far.includes(o) === me.far.includes(v)), eager = !me.load.includes(v) && pairs(bank).some(([e]) => e === v)
        this.facing(ctx, q.x, q.y + 5 + (eager ? Math.abs(Math.sin(this.time * 6)) * 5 : 0), pl, () => this.beast(ctx, v))
        const n = this.sp(q.x, q.y - 24, pl)
        label(ctx, v, n.x, n.y, 14, { angle: a })
      }
      const t = this.sp(this.W / 2, 30, pl), h = this.sp(this.W / 2, 384, pl), r = this.sp(this.W / 2, 362, pl), s = this.sp(this.W / 2, 201, pl)
      label(ctx, `Crossing ${me.k + 1} of ${CROSSINGS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
      label(ctx, 'Never alone together:', h.x, h.y, 14, { angle: a })
      if (this.live || this.over) label(ctx, pairs(who).map(p => p.join(' + ')).join(', '), r.x, r.y, 16, { angle: a })
      if (me.said && this.time < me.stop) label(ctx, me.said, s.x, s.y, 26, { angle: a, fill: C.yellow })
    }
  }
}

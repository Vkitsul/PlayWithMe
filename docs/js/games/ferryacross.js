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

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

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

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { who, seats } = this.all[me.k], m = this.sp(this.W / 2, 201, pl)
      box(ctx, m.x - this.W / 2, m.y - 86, this.W, 172, '#4FB4E8', { stroke: '#2F8FC0', line: 5, r: 10 })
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
        box(ctx, p.x - 33, p.y - 21, 66, 42, PAINT[v], { stroke: C.ink, line: 4, r: 12 })
        label(ctx, v, p.x, p.y, 17, { angle: a })
      }
      const t = this.sp(this.W / 2, 30, pl), h = this.sp(this.W / 2, 384, pl), r = this.sp(this.W / 2, 362, pl), s = this.sp(this.W / 2, 201, pl)
      label(ctx, `Crossing ${me.k + 1} of ${CROSSINGS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
      label(ctx, 'Never alone together:', h.x, h.y, 14, { angle: a })
      if (this.live || this.over) label(ctx, pairs(who).map(p => p.join(' + ')).join(', '), r.x, r.y, 16, { angle: a })
      if (me.said && this.time < me.stop) label(ctx, me.said, s.x, s.y, 26, { angle: a, fill: C.yellow })
    }
  }
}

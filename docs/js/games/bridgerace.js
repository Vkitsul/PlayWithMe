// Bridge Race: the puzzle of Bridges (games/bridges.js) for two. Every island needs as many bridges as its number says; they
// never cross, and in the end all islands hang together. The same seas for both. First to finish two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'
import { COLS, ROWS, crosses, makeBridges, neighbours, solved } from './bridges.js'

export const SEAS = [7, 10]
const WIDE = 46, HIGH = 36, MID = 214

export class BridgeRace extends Scene {
  get hint() { return 'Tap an island, then its neighbour, to build · twice for two bridges, again to take them away · first to finish two' }

  build() {
    this.all = SEAS.map(n => makeBridges(n).islands)
    this.p = PLAYERS.map(() => ({ k: 0, built: new Map(), pick: null }))
  }

  xy(o) { return { x: this.W / 2 + (o.c - (COLS - 1) / 2) * WIDE, y: MID + ((ROWS - 1) / 2 - o.r) * HIGH } }
  has(me, i) { return [...me.built].reduce((n, [key, v]) => n + (key.split('-').includes(`${i}`) ? v : 0), 0) }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), all = this.all[me.k]
    if (!this.live || this.over) return
    const [d, i] = all.map((o, k) => [Math.hypot(this.xy(o).x - l.x, this.xy(o).y - l.y), k]).sort((a, b) => a[0] - b[0])[0]
    if (d > 30) return (me.pick = null)
    // From one island to the next: the new one stays picked only if no bridge can go there.
    if (me.pick === null || me.pick === i || !neighbours(all, me.pick).includes(i)) {
      me.pick = me.pick === i ? null : i
      return sfx('tick')
    }
    const key = [me.pick, i].sort((a, b) => a - b).join('-'), n = me.built.get(key) ?? 0
    me.pick = null
    if (!n && crosses(all, me.built, ...key.split('-').map(Number))) {
      sfx('splat')
      return buzz(25)
    }
    me.built.set(key, (n + 1) % 3)
    ;(me.laid ??= new Map()).set(key, this.time)
    sfx('tap')
    buzz(6)
    if (!solved(all, me.built)) return
    sfx('cheer')
    if (me.k === SEAS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, built: new Map() })
    this.pop('All joined!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), all = this.all[me.k], on = this.live || this.over, m = this.sp(this.W / 2, MID, pl), w = COLS * WIDE + 14, h = ROWS * HIGH + 10, at = o => { const q = this.xy(o); return this.sp(q.x, q.y, pl) }
      box(ctx, m.x - w / 2, m.y - h / 2, w, h, 'rgba(255,255,255,0.14)', { r: 20 })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Sea ${me.k + 1} of ${SEAS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
      if (!on) continue
      for (const [key, n] of me.built) {
        const [p, q] = key.split('-').map(i => at(all[i])), flat = p.y === q.y
        for (const off of n === 2 ? [-6, 6] : n ? [0] : []) {
          // Planks on two beams, laid from one end to the other as it is built.
          const o = flat ? [0, off] : [off, 0], len = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / len, uy = (q.y - p.y) / len, u = Math.min(1, (this.time - (me.laid?.get(key) ?? -9)) / 0.3)
          seg(ctx, p.x + o[0] + 1, p.y + o[1] + 5, p.x + o[0] + ux * len * u + 1, p.y + o[1] + uy * len * u + 5, 'rgba(20,50,90,0.25)', 9)
          seg(ctx, p.x + o[0], p.y + o[1], p.x + o[0] + ux * len * u, p.y + o[1] + uy * len * u, C.ink, 12)
          seg(ctx, p.x + o[0], p.y + o[1], p.x + o[0] + ux * len * u, p.y + o[1] + uy * len * u, '#E9B872', 7)
          for (let d = 6; d < len * u; d += 7) seg(ctx, p.x + o[0] + ux * d - uy * 3.4, p.y + o[1] + uy * d + ux * 3.4, p.x + o[0] + ux * d + uy * 3.4, p.y + o[1] + uy * d - ux * 3.4, 'rgba(120,66,28,0.6)', 1.6)
        }
      }
      all.forEach((o, i) => {
        const p = at(o), n = this.has(me, i)
        if (me.pick === i) disc(ctx, p.x, p.y, 22, C.yellow, 0, false)
        // An island: foam, sand, then its number; a palm when it is done.
        circle(ctx, p.x, p.y, 21 + Math.sin(this.time * 2 + i) * 1.5)
        ctx.fillStyle = 'rgba(255,255,255,0.45)'
        ctx.fill()
        disc(ctx, p.x, p.y, 17.5, n === o.n ? '#8FE08A' : n > o.n ? '#FF8A7A' : '#F5DDA6', 4)
        if (n === o.n) this.facing(ctx, this.xy(o).x + 12, this.xy(o).y + 9, pl, () => {
          seg(ctx, 0, 4, 2, -8, C.ink, 6)
          seg(ctx, 0, 4, 2, -8, '#A8642F', 3)
          for (const u of [-2.6, -1.9, -1.1, -0.4]) seg(ctx, 2, -9, 2 + Math.cos(u) * 9, -9 + Math.sin(u) * 7, C.ink, 5.5), seg(ctx, 2, -9, 2 + Math.cos(u) * 9, -9 + Math.sin(u) * 7, '#37A34A', 3)
        })
        label(ctx, `${o.n}`, p.x, p.y, 20, { angle: a })
      })
    }
  }
}

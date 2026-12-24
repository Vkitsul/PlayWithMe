// Link Race: join every dot with its twin, and never cross a line. Drawing over another line cuts it. Three boards, the same for
// both; first to finish them. (Boards from Dot Link, games/dotlink.js; here no square has to be filled.)

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, shine } from '../draw.js'
import { makeLinks } from './dotlink.js'

export const SIZES = [5, 6, 7]
const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A', '#2FC4C0', '#FF9EC4', '#A0784A', '#7A8CFF'], WIDE = 312, MID = 216

export class LinkRace extends Scene {
  get hint() { return 'Drag from a dot to its twin · lines never cross, a new one cuts the old · first through three boards' }

  build() {
    this.all = SIZES.map(n => makeLinks(n).pairs)
    this.p = PLAYERS.map(() => this.fresh(0))
  }

  fresh(k) { return { k, paths: this.all[k].map(() => []), drag: null } }

  at(i, n) { const s = WIDE / n; return { x: this.W / 2 + ((i % n) - (n - 1) / 2) * s, y: MID + ((n - 1) / 2 - Math.floor(i / n)) * s } }
  cell(x, y, pl, n) {
    const l = this.lp(x, y, pl), s = WIDE / n, c = Math.floor((l.x - this.W / 2) / s + n / 2), r = Math.floor((MID - l.y) / s + n / 2)
    return c < 0 || r < 0 || c >= n || r >= n ? null : r * n + c
  }
  joined(me, k) { const p = me.paths[k], [a, b] = this.all[me.k][k]; return p.length > 1 && p[0] + p.at(-1) === a + b && [a, b].includes(p[0]) && [a, b].includes(p.at(-1)) }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.cell(x, y, pl, SIZES[me.k])
    if (!this.live || this.over || me.drag || i === null) return
    const dot = this.all[me.k].findIndex(d => d.includes(i)), k = dot < 0 ? me.paths.findIndex(p => p.includes(i)) : dot
    if (k < 0) return
    me.paths[k] = dot < 0 ? me.paths[k].slice(0, me.paths[k].indexOf(i) + 1) : [i]
    me.drag = { id, k }
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], n = SIZES[me.k], to = this.cell(x, y, pl, n)
    if (me.drag?.id !== id || to === null) return
    // One square at a time towards the finger, so that quick strokes miss none.
    for (let guard = 0; guard < 20 && me.drag; guard++) {
      const last = me.paths[me.drag.k].at(-1), dc = (to % n) - (last % n), dr = Math.floor(to / n) - Math.floor(last / n)
      if (last === to || !this.extend(me, Math.abs(dc) >= Math.abs(dr) ? last + Math.sign(dc) : last + Math.sign(dr) * n)) return
      if (this.joined(me, me.drag.k)) this.done(me, pl)
    }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].drag?.id === id) this.p[pl].drag = null }

  /** Adds square i to the line being drawn; false when it cannot go there. */
  extend(me, i) {
    const k = me.drag.k, p = me.paths[k], dot = this.all[me.k].findIndex(d => d.includes(i)), own = p.indexOf(i)
    if (own >= 0) return (p.length = own + 1, true)
    if (dot >= 0 && dot !== k) return false
    me.paths.forEach((o, j) => { if (j !== k && o.includes(i)) o.length = o.indexOf(i) })
    p.push(i)
    return true
  }

  done(me, pl) {
    me.drag = null
    sfx('pop')
    buzz(8)
    if (!me.paths.every((_, k) => this.joined(me, k))) return
    if (me.k === SIZES.length - 1) return (sfx('cheer'), this.finish(pl))
    Object.assign(me, this.fresh(me.k + 1))
    this.pop('All joined!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], n = SIZES[me.k], s = WIDE / n, a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 32, pl), scr = i => { const q = this.at(i, n); return this.sp(q.x, q.y, pl) }
      box(ctx, m.x - WIDE / 2 - 8, m.y - WIDE / 2 - 8, WIDE + 16, WIDE + 16, '#C9D1E4', { stroke: C.ink, line: 5, r: 16 })
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(ctx, m.x + u * (WIDE / 2 + 3), m.y + v * (WIDE / 2 + 3), 4, '#8C93A8', 2.5, false)
      for (let i = 0; i < n * n; i++) { const p = scr(i); box(ctx, p.x - s / 2 + 2, p.y - s / 2 + 2, s - 4, s - 4, '#2F2A4A', { r: 8 }); box(ctx, p.x - s / 2 + 6, p.y - s / 2 + 5, s - 12, 3, 'rgba(255,255,255,0.12)', { r: 2 }) }
      if (this.live || this.over) {
        me.paths.forEach((path, k) => {
          if (path.length < 2) return
          // Insulated wire: once both ends are joined a current runs through it.
          const on = this.joined(me, k)
          for (const [w, col, dash] of [[s * 0.44, C.ink], [s * 0.3, COLORS[k]], [s * 0.08, 'rgba(255,255,255,0.5)'], ...(on ? [[s * 0.13, '#FFFFFF', true]] : [])]) {
            ctx.beginPath()
            path.forEach((i, j) => { const p = scr(i); ctx[j ? 'lineTo' : 'moveTo'](p.x, p.y) })
            ctx.setLineDash(dash ? [s * 0.16, s * 0.6] : [])
            ctx.lineDashOffset = -this.time * s * 2.4
            ctx.lineWidth = w
            ctx.lineCap = ctx.lineJoin = 'round'
            ctx.strokeStyle = col
            ctx.stroke()
            ctx.setLineDash([])
          }
        })
        this.all[me.k].forEach((d, k) => { for (const i of d) { const p = scr(i); if (this.joined(me, k)) disc(ctx, p.x, p.y, s * (0.44 + Math.sin(this.time * 8) * 0.03), `${COLORS[k]}66`, 0, false); disc(ctx, p.x, p.y, s * 0.35, COLORS[k], 4, false); disc(ctx, p.x, p.y, s * 0.17, C.ink, 0, false); shine(ctx, p.x, p.y, s * 0.35) } })
      }
      label(ctx, `Board ${me.k + 1} of ${SIZES.length} · ${me.paths.filter((_, k) => !this.joined(me, k)).length} to join · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}

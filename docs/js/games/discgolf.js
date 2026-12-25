// Disc Golf: flick your disc towards the basket. Every hole the disc curves one way (watch the arrow) and a tree may
// stand in the path. Play three holes on your own course; fewest throws in all wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const HOLES = 3, MAX = 7, CATCH = 20, SLOW_IN = 450
const FRICTION = 1.1, STOP = 25, CURVE = 0.35, TREE = 26

/** Whether a disc at speed `speed` and distance `d` from the basket is caught. */
export const caught = (d, speed) => d < CATCH && speed < SLOW_IN

export class DiscGolf extends Scene {
  get hint() { return 'Flick the disc at the basket · it curves the way the arrow shows · fewest throws over three holes' }

  build() {
    this.course = Array.from({ length: HOLES }, () => ({
      basket: { x: 0.2 + Math.random() * 0.6, y: 0.82 + Math.random() * 0.08 },
      tree: { x: 0.3 + Math.random() * 0.4, y: 0.45 + Math.random() * 0.15 },
      fade: Math.random() < 0.5 ? -1 : 1,
    }))
    this.g = PLAYERS.map(() => ({ hole: 0, throws: 0, d: null, x: this.W / 2, y: 50 }))
    this.swipe = new Map()
  }

  spotOf(f) { return { x: f.x * this.W, y: f.y * this.H } }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    const me = s && this.g[s.pl]
    if (!s || !this.live || this.over || me.d || me.hole >= HOLES) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t), vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, sp = Math.hypot(vx, vy)
    if (sp < 50) return
    const k = Math.min(1, 900 / sp)
    me.d = { x: me.x, y: me.y, vx: vx * k, vy: vy * k }
    me.throws++
    sfx('shoot')
    buzz(6)
  }

  holeOut(pl) {
    const me = this.g[pl]
    me.hole++
    me.x = this.W / 2
    me.y = 50
    if (this.g.every(g => g.hole >= HOLES) && !this.over) {
      const [a, b] = this.g.map(g => g.throws)
      this.finish(a === b ? null : a < b ? 0 : 1)
    }
  }

  /** Leaves shaken out of the tree a disc has run into. */
  leaves(tree, pl) {
    const p = this.sp(tree.x, tree.y, pl)
    this.puff(p.x, p.y, '#7CCB7F', 26, 9)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.g[pl], d = me.d
      if (!d) continue
      const hole = this.course[me.hole], basket = this.spotOf(hole.basket), tree = this.spotOf(hole.tree)
      // The fade turns the disc's path steadily one way.
      const turn = hole.fade * CURVE * dt, c = Math.cos(turn), s2 = Math.sin(turn)
      ;[d.vx, d.vy] = [d.vx * c - d.vy * s2, d.vx * s2 + d.vy * c]
      d.x += d.vx * dt
      d.y += d.vy * dt
      const f = Math.exp(-FRICTION * dt)
      d.vx *= f
      d.vy *= f
      // The tree knocks the disc back and slows it.
      const tx = d.x - tree.x, ty = d.y - tree.y, td = Math.hypot(tx, ty)
      if (td < TREE + 6 && td > 0) {
        const nx = tx / td, ny = ty / td, dot = d.vx * nx + d.vy * ny
        if (dot < 0) (me.shook = this.time), this.leaves(tree, pl), (d.vx = (d.vx - 2 * dot * nx) * 0.4), (d.vy = (d.vy - 2 * dot * ny) * 0.4), sfx('thud')
        d.x = tree.x + nx * (TREE + 6)
        d.y = tree.y + ny * (TREE + 6)
      }
      const stopped = Math.hypot(d.vx, d.vy) < STOP, out = d.x < 0 || d.x > this.W || d.y < 0 || d.y > this.H
      if (caught(Math.hypot(d.x - basket.x, d.y - basket.y), Math.hypot(d.vx, d.vy))) {
        me.d = null
        sfx('cheer')
        buzz(15)
        this.pop('In!', { players: [pl], size: 30, color: C.yellow, hold: 0.3, at: { x: this.W / 2, y: 140 } })
        this.holeOut(pl)
        continue
      }
      if (!stopped && !out) continue
      me.d = null
      if (!out) (me.x = Math.max(12, Math.min(this.W - 12, d.x))), (me.y = Math.max(12, Math.min(this.H - 12, d.y)))
      if (me.throws >= MAX * (me.hole + 1)) {
        this.pop('Picked up', { players: [pl], size: 22, color: C.white, hold: 0.3, at: { x: this.W / 2, y: 140 } })
        this.holeOut(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.g[pl], a = this.angle(pl)
      if (me.hole < HOLES) {
        const hole = this.course[me.hole], b = this.spotOf(hole.basket), t = this.spotOf(hole.tree), bp = this.sp(b.x, b.y, pl), tp = this.sp(t.x, t.y, pl), jolt = Math.exp(-(this.time - (me.shook ?? -9)) * 6) * Math.sin(this.time * 40) * 5
        tp.x += jolt
        disc(ctx, tp.x + 5 - jolt, tp.y + 9, TREE, 'rgba(10,40,30,0.35)', 0, false)
        // The tree from above, then the basket: a ring of chains round its pole, under a flag.
        for (let k = 0; k < 7; k++) disc(ctx, tp.x + Math.cos(k * 0.9) * TREE * 0.62, tp.y + Math.sin(k * 0.9) * TREE * 0.62, TREE * 0.48, '#3F8F4E', 3, false)
        disc(ctx, tp.x, tp.y, TREE * 0.74, '#57AE62', 0, false)
        for (const [x, y] of [[-8, -6], [7, -9], [3, 8]]) disc(ctx, tp.x + x, tp.y + y, 4, '#7CCB7F', 0, false)
        disc(ctx, bp.x, bp.y, CATCH + 3, '#8A8FA6', 3)
        disc(ctx, bp.x, bp.y, CATCH - 3, '#3C415E', 2.5, false)
        for (let k = 0; k < 10; k++) seg(ctx, bp.x + Math.cos(k * 0.628) * 5, bp.y + Math.sin(k * 0.628) * 5, bp.x + Math.cos(k * 0.628) * (CATCH - 4), bp.y + Math.sin(k * 0.628) * (CATCH - 4), '#DCE3EA', 2)
        this.facing(ctx, b.x, b.y, pl, () => {
          seg(ctx, 0, 0, 0, -38, C.ink, 5)
          box(ctx, 1, -40, 22 + Math.sin(this.time * 5) * 2, 14, C.yellow, { stroke: C.ink, line: 2.5, r: 3 })
          label(ctx, `${me.hole + 1}`, 12, -33, 11, { fill: C.ink, outline: null, plate: false })
        })
        // How a throw will bend, dotted from the disc: the wind-up before it is let go.
        if (!me.d) {
          let x = me.x, y = me.y
          const go = Math.atan2(b.y - y, b.x - x), v = { x: Math.cos(go) * 420, y: Math.sin(go) * 420 }
          for (let k = 0; k < 24; k++) {
            const w = hole.fade * CURVE * 0.03, c = Math.cos(w), s2 = Math.sin(w), f = Math.exp(-FRICTION * 0.03)
            ;[v.x, v.y] = [(v.x * c - v.y * s2) * f, (v.x * s2 + v.y * c) * f]
            x += v.x * 0.03
            y += v.y * 0.03
            if (k % 3 === 2) { const q = this.sp(x, y, pl); disc(ctx, q.x, q.y, 4 - k * 0.1, 'rgba(255,255,255,0.7)', 0, false) }
          }
          me.trail = []
        } else {
          me.trail = [...(me.trail ?? []), { x: me.d.x, y: me.d.y }].slice(-14)
          me.trail.forEach((q, k) => { const s = this.sp(q.x, q.y, pl); disc(ctx, s.x, s.y, 2 + k * 0.5, `rgba(255,255,255,${k * 0.035})`, 0, false) })
        }
        const arrow = this.sp(this.W / 2, 110, pl)
        label(ctx, hole.fade > 0 ? 'Curves →' : '← Curves', arrow.x, arrow.y, 16, { angle: a, fill: C.white })
        const p = me.d ? this.sp(me.d.x, me.d.y, pl) : this.sp(me.x, me.y, pl)
        if (!me.d) this.facing(ctx, me.x, me.y, pl, () => runner(ctx, -24, 4, 14, PLAYER_COLOR[pl], { stride: 0.5, look: { x: b.x - me.x, y: me.y - b.y } }))
        if (me.d) disc(ctx, p.x + 7, p.y + 12, 11, 'rgba(10,30,30,0.3)', 0, false)
        disc(ctx, p.x, p.y, 12, PLAYER_COLOR[pl], 3)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(me.d ? this.time * 22 : 0)
        disc(ctx, 0, 0, 7, C.white, 2, false)
        seg(ctx, -5, 0, 5, 0, PLAYER_COLOR[pl], 3)
        ctx.restore()
      }
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, me.hole < HOLES ? `Hole ${me.hole + 1} · ${me.throws} throws` : `Done in ${me.throws} · waiting`, s.x, s.y, 15, { angle: a, alpha: 0.9 })
    }
  }
}

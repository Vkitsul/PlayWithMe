// Batting: the same ten pitches come to both. Tap to swing as the ball reaches the plate. Right on time is a home run
// (4), a little off is a hit (1), more off is a strike. Slow pitches and fast ones are mixed with change-ups, which set
// off fast and slow down on the way. The last pitch counts double; most runs wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

export const PITCHES = 10, HOMER = 0.045, HIT = 0.11, GAP = 1.6, PLATE = 70, MOUND = 340

/** The pitches: how long each takes to reach the plate, a little sideways curve, and whether it is a change-up. */
export const pitches = (random = Math.random) => Array.from({ length: PITCHES }, () => ({ time: 0.45 + random() * 0.55, curve: (random() - 0.5) * 80, change: random() < 0.3 }))
/** How far along its way a pitch is, from 0 at the mound to 1 at the plate, `u` of its time after it left. */
export const along = (p, u) => (p.change && u < 1 ? u * (1.7 - 0.7 * u) : u)
/** Runs for a swing `off` seconds from the ball reaching the plate. */
export const runs = off => (Math.abs(off) < HOMER ? 4 : Math.abs(off) < HIT ? 1 : 0)

export class Batting extends Scene {
  get hint() { return 'Tap to swing as the ball reaches the plate · right on time is a home run · the last pitch counts double' }

  build() {
    this.list = pitches()
    this.p = PLAYERS.map(() => ({ k: 0, t0: null, swung: null, runs: 0, log: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.t0 === null || me.swung !== null || this.time < me.t0) return
    const off = this.time - me.t0 - this.list[me.k].time
    me.swung = off
    const r = runs(off), worth = me.k === PITCHES - 1 ? 2 * r : r
    me.runs += worth
    me.log.push(r)
    if (r) {
      me.lap = { n: worth, t0: this.time }
      const at = this.sp(this.W / 2, PLATE, pl)
      this.spark(at.x, at.y, r / 4)
      if (r === 4) this.shake(6)
    }
    sfx(r === 4 ? 'cheer' : r ? 'hit' : 'tick')
    buzz(r ? 20 : 5)
    this.pop(r === 4 ? 'Home run!' : r ? 'Hit!' : off < 0 ? 'Too early' : 'Too late', { players: [pl], size: 30, color: r ? C.yellow : '#FFB3BB', hold: 0.3 })
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.k >= PITCHES) continue
      if (me.t0 === null) me.t0 = this.time + 0.8
      const p = this.list[me.k], since = this.time - me.t0
      // A pitch that is never swung at is a strike once it has gone by.
      if (me.swung === null && since > p.time + HIT + 0.1) {
        me.swung = 9
        me.log.push(0)
      }
      if (me.swung !== null && since > p.time + 0.6) {
        me.k++
        me.swung = null
        me.t0 = this.time + GAP - 0.6
      }
    }
    if (!this.over && this.p.every(m => m.k >= PITCHES)) {
      const [a, b] = this.p.map(m => m.runs)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    this.stands(ctx)
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], since = me.t0 === null ? -1 : this.time - me.t0, p = this.list[Math.min(me.k, PITCHES - 1)], swing = me.swung !== null && me.swung !== 9 ? Math.min(1, (since - p.time - me.swung) / 0.16) : 0
      // The infield: grass diamond, sandy corners, white bases.
      ctx.save()
      ctx.translate(0, -(PLATE + MOUND) / 2 + 8)
      ctx.rotate(Math.PI / 4)
      box(ctx, -104, -104, 208, 208, '#D9A76A', { stroke: C.ink, line: 4, r: 16 })
      box(ctx, -76, -76, 152, 152, '#7CC85A', { r: 8 })
      for (const [x, y] of [[-90, -90], [90, -90], [-90, 90]]) box(ctx, x - 9, y - 9, 18, 18, C.white, { stroke: C.ink, line: 2.5, r: 3 })
      ctx.restore()
      disc(ctx, 0, -MOUND + 60, 25, '#E0B983', 3, false)
      const wind = since > -0.35 && since < 0.15
      runner(ctx, 0, -MOUND + 48, 16, PLAYER_COLOR[1 - pl], { angle: Math.PI, stride: wind ? Math.PI / 2 : 0 })
      ctx.beginPath()
      for (const [x, y] of [[-13, -8], [13, -8], [13, 4], [0, 14], [-13, 4]]) ctx.lineTo(x, -PLATE + y)
      ctx.closePath()
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      runner(ctx, -46, -PLATE + 8, 19, PLAYER_COLOR[pl], { mood: me.swung !== null && !runs(me.swung) ? 'sad' : 'happy' })
      ctx.save()
      ctx.translate(-30, -PLATE + 2)
      ctx.rotate(-1.2 + swing * 2.4)
      for (const [w, col] of [[13, C.ink], [8, '#E8B36B']]) seg(ctx, 8, 0, 46, 0, col, w)
      ctx.restore()
      if (me.k < PITCHES && since >= 0) {
        const hit = me.swung !== null && me.swung !== 9 ? runs(me.swung) : 0, f = along(p, since / p.time), gone = me.swung === null ? 0 : since - p.time - me.swung
        if (hit) disc(ctx, me.swung * 900 + me.swung * gone * 900, -PLATE - gone * (hit === 4 ? 900 : 420), 8 + gone * 14, C.white, 2.5)
        else if (f < 1.5) disc(ctx, Math.sin(Math.min(f, 1) * Math.PI) * p.curve * 0.5, -(MOUND - 60 + (PLATE - MOUND + 60) * f), 8, C.white, 2.5)
      }
      // Every run is one mascot going right round the bases, four of them after a home run.
      if (me.lap) for (let i = 0; i < me.lap.n; i++) {
        const u = ((this.time - me.lap.t0) / 1.5) * (me.lap.n > 1 ? 5 : 4) - i * 0.33
        if (u <= 0 || u >= 4) continue
        const [a, b] = [Math.floor(u), Math.floor(u) + 1].map(c => [[0, 127], [127, 0], [0, -127], [-127, 0], [0, 127]][c]), f = u % 1, y0 = -(PLATE + MOUND) / 2 + 8
        const x = a[0] + (b[0] - a[0]) * f, y = y0 + a[1] + (b[1] - a[1]) * f
        if (Math.random() < 0.25) { const q = this.sp(this.W / 2 + x, -y, pl); this.puff(q.x, q.y, '#E8C692', 7, 1) }
        runner(ctx, x, y - Math.abs(Math.sin(this.time * 14 + i)) * 5, 12, PLAYER_COLOR[pl], { stride: Math.sin(this.time * 18 + i) * 2 })
      }
      // One dot for every pitch.
      for (let i = 0; i < PITCHES; i++) {
        const r = me.log[i]
        circle(ctx, -81 + i * 18, -42, 6)
        ctx.fillStyle = r === undefined ? 'rgba(255,255,255,0.5)' : r === 4 ? C.yellow : r ? '#9BE37E' : '#FF9AA5'
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      label(ctx, `${me.k >= PITCHES - 1 ? 'Last pitch, double' : `Pitch ${me.k + 1} of ${PITCHES}`} · ${me.runs} runs · them ${this.p[1 - pl].runs}`, 0, -20, 15)
    })
  }
}

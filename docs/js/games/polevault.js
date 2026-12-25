// Pole Vault: tap fast to sprint down the runway, then tap again when the swinging gauge is at the top to push off
// the pole. Both vault each round and the bar goes up 30 cm; a third miss puts you out. Highest clear wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const RUN = 2.4, KICK = 0.45, DECAY = 0.15, MAXV = 10, START = 4, RAISE = 0.3, MISSES = 3, SWING = 1.4

/** Height reached from run-up speed v (m/s) and push-off timing q (0..1). */
export const height = (v, q) => 2 + v * 0.42 * (0.7 + 0.3 * q)
/** Where the push-off gauge stands at time t since the plant: 0..1, the top at the middle of each swing. */
export const gauge = t => Math.abs(Math.sin((t / SWING) * Math.PI))

export class PoleVault extends Scene {
  get hint() { return 'Tap fast to sprint · when you plant, tap with the gauge at the top · three misses and you are out' }

  build() {
    this.bar = START
    this.p = PLAYERS.map(() => ({ phase: 'run', t0: 0, v: 0, best: 0, misses: 0, out: false }))
    this.round()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    this.hall(ctx, 116)
  }

  round() {
    for (const me of this.p) if (!me.out) Object.assign(me, { phase: 'run', t0: this.time, v: 0, h: 0 })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.out) return
    if (me.phase === 'run') {
      me.v = Math.min(MAXV, me.v + KICK)
      return sfx('tick')
    }
    if (me.phase === 'plant') this.push(pl, gauge(this.time - me.t0))
  }

  push(pl, q) {
    const me = this.p[pl]
    me.h = height(me.v, q)
    me.clear = me.h >= this.bar
    me.phase = 'air'
    me.t0 = this.time
    sfx('shoot')
    buzz(10)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.out) continue
      if (me.phase === 'run') {
        me.v = Math.max(0, me.v - DECAY * me.v * dt)
        if (this.time - me.t0 >= RUN) Object.assign(me, { phase: 'plant', t0: this.time })
      } else if (me.phase === 'plant' && this.time - me.t0 > SWING) this.push(pl, 0)
      else if (me.phase === 'air' && this.time - me.t0 > 1.1) {
        me.phase = 'done'
        if (me.clear) me.best = this.bar
        else me.misses++
        this.pop(me.clear ? `Clear! ${this.bar.toFixed(1)} m` : `Knocked it · ${me.h.toFixed(2)} m`, { players: [pl], size: 28, color: me.clear ? C.yellow : '#FFB3BB', hold: 0.5 })
        sfx(me.clear ? 'cheer' : 'thud')
      }
    }
    if (this.over || !this.p.every(me => me.out || me.phase === 'done')) return
    for (const me of this.p) if (me.misses >= MISSES) me.out = true
    const [a, b] = this.p
    if (a.out || b.out) {
      if (a.out && b.out) return this.finish(a.best === b.best ? (a.misses === b.misses ? null : a.misses < b.misses ? 0 : 1) : a.best > b.best ? 0 : 1)
      const alive = a.out ? 1 : 0, them = this.p[1 - alive]
      // The one still in wins once they have beaten the other's best.
      if (this.p[alive].best > them.best) return this.finish(alive)
    }
    this.bar = +(this.bar + RAISE).toFixed(1)
    this.after(0.8, () => this.round())
    for (const me of this.p) me.phase = 'wait'
  }

  draw(ctx) {
    const k = 34, base = 120, px = this.W - 70, floor = -base + 12
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], t = this.time - me.t0, bar = -base - this.bar * k
      box(ctx, -this.field.x - 6, floor, this.w + 12, 24, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (let x = -16; x < px - 40; x += 40) seg(ctx, x, floor + 12, x + 20, floor + 12, 'rgba(255,255,255,0.6)', 3)
      box(ctx, px + 6, floor - 22, this.W - px - 18, 26, '#5B6CE0', { stroke: C.ink, line: 4, r: 8 })
      for (const [w, col] of [[9, C.ink], [4, C.white]]) seg(ctx, px, floor, px, bar - 18, col, w)
      // Touched on the way over, the bar drops off its pegs, end over end.
      const off = !me.clear && (me.phase === 'air' || me.phase === 'done') ? Math.max(0, t - 0.6) : 0, low = Math.min(floor - 6, bar + off * off * 620)
      ctx.save()
      ctx.translate(px + off * 16, low)
      ctx.rotate(low < floor - 6 ? off * 5 : 0.2 * Math.sign(off))
      for (const [w, col] of [[12, C.ink], [6, '#FF5A6B']]) seg(ctx, -22, 0, 22, 0, col, w)
      ctx.restore()
      let x = 30, y = base
      if (me.phase === 'run') x = 30 + (px - 110) * Math.min(1, t / RUN) ** 1.3
      else if (me.phase === 'plant') x = px - 80
      else if (me.phase === 'air') {
        const f = Math.min(1, t / 1.1)
        x = px - 80 + 110 * f
        y = base + Math.sin(f * Math.PI) * me.h * k
      } else {
        x = px + 40
        // Two soft bounces on the mat.
        const down = Math.max(0, t - 1.1)
        y = base + 12 + Math.abs(Math.sin(down * 9)) * 26 * Math.exp(-down * 4)
      }
      // The pole: carried level on the run, its tip in the box to push off, let go at the top.
      const foot = [px - 26, floor], hand = [x + 12, -y - 18], flying = me.phase === 'air' && t / 1.1 < 0.55, pole = me.phase === 'run' ? [[x - 34, -y - 10], [x + 84, -y - 24]] : me.phase === 'plant' || flying ? [foot, hand] : null
      if (pole && !me.out) for (const [w, col] of [[9, C.ink], [4, C.yellow]]) {
        ctx.beginPath()
        ctx.moveTo(...pole[0])
        ctx.quadraticCurveTo((pole[0][0] + pole[1][0]) / 2 + (me.phase === 'run' ? 0 : 26), (pole[0][1] + pole[1][1]) / 2, ...pole[1])
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      if (!me.out) runner(ctx, x, -y - 14, 19, PLAYER_COLOR[pl], { angle: me.phase === 'air' ? Math.min(1, t / 1.1) * Math.PI * 2 : 0.1, stride: me.phase === 'run' ? x / 8 : Math.PI / 2 })
      if (me.phase === 'plant') {
        box(ctx, this.W / 2 - 90, -272, 180, 24, C.cream, { stroke: C.ink, line: 4, r: 12 })
        box(ctx, this.W / 2 + 54, -268, 32, 16, '#9BE37E', { r: 7 })
        disc(ctx, this.W / 2 - 78 + 156 * gauge(t), -260, 13, C.yellow, 3)
        label(ctx, 'Tap in the green!', this.W / 2 - 20, -232, 18, { fill: C.yellow })
      }
      if (me.phase === 'run') {
        box(ctx, 30, -258, 150, 18, C.ink, { r: 9 })
        if (me.v > 0.6) box(ctx, 33, -255, (144 * me.v) / MAXV, 12, me.v > MAXV * 0.75 ? '#9BE37E' : '#FFC93D', { r: 6 })
        label(ctx, `${me.v.toFixed(1)} m/s`, 105, -274, 17)
      }
      label(ctx, me.out ? `Out · best ${me.best.toFixed(1)} m` : `Bar ${this.bar.toFixed(1)} m · best ${me.best.toFixed(1)} · misses ${me.misses}/${MISSES} · them ${them.best.toFixed(1)}`, this.W / 2, -34, 14)
    })
  }
}

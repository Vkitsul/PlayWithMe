// Fish School: some of the fish shine for a moment, then they all look alike and swim about. Keep your eyes on yours, and tap
// them when they stop. One wrong fish and the school swims again. First through four schools.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

/** Fish that shine, fish in all, and how fast they swim. */
export const SCHOOLS = [[2, 6, 70], [3, 7, 80], [3, 9, 90], [4, 10, 100]], SHINE = 1.6, SWIM = 4.5
const LEFT = 34, RIGHT = 344, LOW = 84, HIGH = 366

/** n fish far enough apart, each on its way somewhere. */
export function school(n, speed, random = Math.random) {
  const fish = []
  while (fish.length < n) {
    const f = { x: LEFT + random() * (RIGHT - LEFT), y: LOW + random() * (HIGH - LOW), a: random() * Math.PI * 2, turn: 0, speed }
    if (fish.every(g => Math.hypot(f.x - g.x, f.y - g.y) > 60)) fish.push(f)
  }
  return fish
}

/** They swim on, curve a little, turn at the edge and keep off each other. */
export function swim(fish, dt, random = Math.random) {
  for (const f of fish) {
    f.turn = Math.max(-1.6, Math.min(1.6, f.turn + (random() - 0.5) * 14 * dt))
    f.a += f.turn * dt
    for (const g of fish) {
      const dx = f.x - g.x, dy = f.y - g.y, d = Math.hypot(dx, dy)
      if (g === f || d > 52 || !d) continue
      f.x += (dx / d) * (52 - d) * 4 * dt
      f.y += (dy / d) * (52 - d) * 4 * dt
    }
    let vx = Math.cos(f.a), vy = Math.sin(f.a)
    if (f.x < LEFT) vx = Math.abs(vx)
    if (f.x > RIGHT) vx = -Math.abs(vx)
    if (f.y < LOW) vy = Math.abs(vy)
    if (f.y > HIGH) vy = -Math.abs(vy)
    f.a = Math.atan2(vy, vx)
    f.x = Math.max(LEFT - 10, Math.min(RIGHT + 10, f.x + vx * f.speed * dt))
    f.y = Math.max(LOW - 10, Math.min(HIGH + 10, f.y + vy * f.speed * dt))
  }
}

export class FishSchool extends Scene {
  get hint() { return 'Keep your eyes on the fish that shine, tap them when all stop · first through four schools' }

  build() {
    this.p = PLAYERS.map(() => ({ k: 0 }))
    for (const me of this.p) this.gather(me)
  }

  begin() { for (const me of this.p) me.t = 0 }

  /** The first fish of the school are the ones that shine; nothing on the screen says so later. */
  gather(me) { Object.assign(me, { fish: school(SCHOOLS[me.k][1], SCHOOLS[me.k][2]), t: 0, got: new Set(), bad: -1, fled: 9e9 }) }

  stopped(me) { return me.t > SHINE + SWIM }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || !this.stopped(me) || me.bad >= 0 || me.got.size === SCHOOLS[me.k][0]) return
    const [d, i] = me.fish.map((f, k) => [Math.hypot(f.x - l.x, f.y - l.y), k]).sort((a, b) => a[0] - b[0])[0]
    if (d > 36 || me.got.has(i)) return
    if (i >= SCHOOLS[me.k][0]) {
      me.bad = i
      me.fled = this.time
      sfx('splat')
      buzz(25)
      return this.after(1, () => this.gather(me))
    }
    me.got.add(i)
    sfx('pop')
    buzz(5)
    if (me.got.size < SCHOOLS[me.k][0]) return
    sfx('cheer')
    if (me.k === SCHOOLS.length - 1) return this.finish(pl)
    this.pop('All of them!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
    this.after(0.8, () => { me.k++; this.gather(me) })
  }

  tick(dt) {
    for (const me of this.p) {
      me.t += dt
      if (me.t > SHINE && !this.stopped(me)) swim(me.fish, dt)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      // Light ripples over the bottom, and bubbles rise.
      this.facing(ctx, 0, 0, pl, () => {
        for (let k = 0; k < 14; k++) { const x = (k * 83) % this.W, y = -70 - ((k * 59) % (this.H - 80)); ctx.beginPath(); ctx.ellipse(x + Math.sin(this.time * 0.7 + k) * 12, y, 26 + Math.sin(this.time * 1.2 + k) * 7, 7, 0.3, 0.4, 2.6); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke() }
        for (let k = 0; k < 6; k++) { const u = (this.time * 0.16 + k * 0.37) % 1; disc(ctx, 40 + k * 61 + Math.sin(u * 9 + k) * 6, -60 - u * (this.H - 60), 3 + (k % 3) * 1.6, 'rgba(255,255,255,0.35)', 1.5, false) }
      })
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, shine = on && (me.t < SHINE || me.bad >= 0 || this.over), n = SCHOOLS[me.k][0]
      if (on) me.fish.forEach((f, i) => {
        // Startled fish dart away from the wrong tap.
        const run = Math.max(0, this.time - me.fled) * 190, p = this.sp(f.x + Math.cos(f.a) * run, f.y + Math.sin(f.a) * run, pl), got = me.got.has(i)
        const go = me.t > SHINE && !this.stopped(me) || run, wag = Math.sin(this.time * (go ? 17 : 5) + i * 1.9) * (go ? 0.5 : 0.22)
        ctx.beginPath()
        ctx.ellipse(p.x + 5, p.y + 9, 19, 11, -f.a + a, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(12,40,80,0.22)'
        ctx.fill()
        if (got || me.bad === i || (shine && i < n)) { circle(ctx, p.x, p.y, 27 + (got ? 0 : Math.sin(this.time * 9) * 2)); ctx.fillStyle = me.bad === i ? '#FF7A6B' : got ? PLAYER_COLOR[pl] : C.yellow; ctx.fill() }
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(-f.a + a - wag * 0.18)
        ctx.scale(1.16, 1.16)
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.fillStyle = '#FF9A3D'
        ctx.lineJoin = 'round'
        // Side fins that paddle, a tail that beats, then the body with its pale back and scales.
        for (const s of [-1, 1]) { ctx.save(); ctx.translate(1, s * 9); ctx.rotate(s * (0.7 + wag * 0.6)); ctx.beginPath(); ctx.ellipse(-5, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore() }
        ctx.save()
        ctx.translate(-12, 0)
        ctx.rotate(wag)
        ctx.beginPath()
        ctx.moveTo(2, 0)
        ctx.quadraticCurveTo(-8, -3, -16, -11)
        ctx.quadraticCurveTo(-11, 0, -16, 11)
        ctx.quadraticCurveTo(-8, 3, 2, 0)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
        ctx.beginPath()
        ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(-1, 0, 11, 3.5, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,240,200,0.75)'
        ctx.fill()
        for (const s of [-1, 1]) { disc(ctx, 10, s * 5.5, 3.2, C.white, 1.5, false); disc(ctx, 11, s * 5.5, 1.6, C.ink, 0, false) }
        ctx.restore()
      })
      const t = this.sp(this.W / 2, 18, pl), u = this.sp(this.W / 2, 42, pl)
      label(ctx, `School ${me.k + 1} of ${SCHOOLS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
      if (on && !this.over) label(ctx, me.t < SHINE ? `Follow these ${n}` : this.stopped(me) ? `Tap them: ${me.got.size} of ${n}` : 'Keep looking…', u.x, u.y, 18, { angle: a, fill: C.yellow })
    }
  }
}

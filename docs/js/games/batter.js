// Batter Up: one player pitches, the other bats, five pitches each, four turns in all. The pitcher flicks the ball
// down the lane, fast or slow, straight or wide. The batter taps to swing: right on time is a home run. A wide pitch
// left alone walks the batter in. Most runs wins.

import { Scene, PLAYERS, Flick, buzz, sfx, leader } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

const PITCHES = 5, TURNS = 4, MOUND = 110, SWEET = 78, ZONE = 52, SWING = 0.16
/** Timing windows around the sweet spot, in pixels of ball travel. */
const HOMER = 16, HIT = 36, FOUL = 52

/** What a swing earns, from how far the ball was from the sweet spot (dy) and the middle (dx) at that moment. */
export function judge(dx, dy) {
  if (Math.abs(dx) > ZONE) return 'miss'
  const e = Math.abs(dy)
  return e < HOMER ? 'homer' : e < HIT ? 'hit' : e < FOUL ? 'foul' : 'miss'
}

export class BatterUp extends Scene {
  get hint() { return 'Pitcher: flick the ball · Batter: tap to swing' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.batter = Math.random() < 0.5 ? 0 : 1
    this.turn = 1
    this.left = PITCHES
    this.score = [0, 0]
    this.ball = null
    this.swing = -9
    this.flick = new Flick()
    this.aim = null
  }

  get pitcher() { return 1 - this.batter }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const f = this.field, lw = 150
    box(ctx, this.w / 2 - lw / 2, f.y + 10, lw, f.h - 20, '#D9A066', { stroke: C.ink, line: 4, r: 40 })
    box(ctx, this.w / 2 - lw / 2 + 12, f.y + 22, lw - 24, f.h - 44, '#E5B47E', { r: 32 })
  }

  touchDown(id, x, y, pl) {
    if (this.over || !this.live) return
    if (pl === this.batter) {
      if (this.ball?.phase !== 'pitch' || this.ball.swung) return
      this.ball.swung = true
      this.swing = this.time
      sfx('shoot')
      const b = this.ball, r = judge(b.x - this.W / 2, b.y - SWEET)
      if (r !== 'miss') this.hit(r)
      return
    }
    if (this.ball || this.aim) return
    this.aim = { id }
    this.flick.reset()
    this.flick.add(this.lp(x, y, pl), this.time)
  }

  touchMove(id, x, y, pl) {
    if (pl === this.pitcher && this.aim?.id === id) this.flick.add(this.lp(x, y, pl), this.time)
  }

  touchUp(id, x, y, pl) {
    if (pl !== this.pitcher || this.aim?.id !== id) return
    this.aim = null
    this.flick.add(this.lp(x, y, pl), this.time)
    const v = this.flick.velocity
    if (v.y < 250 || this.ball) return
    // The pitcher's flick, seen from the batter's end: toward them, mirrored sideways.
    const speed = Math.max(420, Math.min(780, v.y * 0.7)), side = Math.max(-150, Math.min(150, -v.x * 0.25))
    this.ball = { x: this.W / 2, y: 2 * this.H - MOUND, vx: side, vy: -speed, phase: 'pitch', z: 0, swung: false }
    sfx('tap')
    buzz(8)
  }

  hit(kind) {
    const b = this.ball, bat = this.batter, runs = kind === 'homer' ? 3 : kind === 'hit' ? 1 : 0
    b.phase = 'hit'
    b.vy = kind === 'homer' ? 900 : kind === 'hit' ? 620 : 380
    b.vx = (Math.random() - 0.5) * (kind === 'foul' ? 900 : 260)
    b.vz = kind === 'homer' ? 520 : kind === 'hit' ? 300 : 160
    this.score[bat] += runs
    const p = this.sp(b.x, b.y, bat)
    sfx(kind === 'homer' ? 'cheer' : 'hit')
    buzz(kind === 'foul' ? 12 : 30)
    if (runs) this.confetti(p.x, p.y, [PLAYER_COLOR[bat], C.yellow, C.white], kind === 'homer' ? 36 : 14)
    this.say(bat, kind === 'homer' ? 'HOME RUN! +3' : kind === 'hit' ? 'Base hit! +1' : 'Foul', kind === 'foul' ? C.white : C.yellow)
    this.after(1.3, () => this.done())
  }

  /** The same line to both players, upright for each, in the batter's half. */
  say(bat, text, color) {
    for (const pl of PLAYERS) this.pop(text, { players: [pl], at: pl === bat ? { x: this.W / 2, y: this.H * 0.75 } : { x: this.W / 2, y: this.H * 1.25 }, size: 32, color, hold: 0.5 })
  }

  done() {
    this.ball = null
    this.left--
    if (this.left > 0) return
    if (this.turn >= TURNS) return this.after(0.6, () => this.finish(leader(this.score)))
    this.turn++
    this.left = PITCHES
    this.batter = 1 - this.batter
    for (const pl of PLAYERS) this.pop(pl === this.batter ? 'Your turn to bat' : 'Your turn to pitch', { players: [pl], size: 30, hold: 0.6 })
  }

  tick(dt) {
    const b = this.ball
    if (!b) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.phase === 'hit') {
      b.vz -= 900 * dt
      b.z = Math.max(0, b.z + b.vz * dt)
      return
    }
    if (b.phase !== 'pitch' || b.y > SWEET - 48) return
    b.phase = 'past'
    const wide = Math.abs(b.x - this.W / 2) > ZONE
    if (wide && !b.swung) {
      this.score[this.batter]++
      this.say(this.batter, 'Wide! Walk +1', C.yellow)
      sfx('pop')
    } else {
      this.say(this.batter, b.swung ? 'Swing and a miss!' : 'Strike!', C.red)
      sfx('splat')
    }
    buzz(15)
    this.after(0.8, () => this.done())
  }

  draw(ctx) {
    const t = this.time, bat = this.batter, pit = this.pitcher, ink = 'rgba(255,255,255,0.75)'
    for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2, this.H - 30, pl)
      label(ctx, pl === bat ? 'Tap to swing' : 'Flick to pitch', q.x, q.y, 20, { angle: this.angle(pl), alpha: 0.9 })
      const r = this.sp(this.W / 2, this.H - 54, pl)
      label(ctx, `Turn ${this.turn}/${TURNS} · ${this.left} left`, r.x, r.y, 13, { angle: this.angle(pl), alpha: 0.85 })
    }
    this.drawScore(ctx, this.score, this.H - 30, 20, this.W - 44)
    // The mound at the pitcher's end; the plate and the strike zone at the batter's.
    const m = this.sp(this.W / 2, MOUND, pit)
    disc(ctx, m.x, m.y, 32, '#C98A52', 3, false)
    const z0 = this.sp(this.W / 2 - ZONE, SWEET - 40, bat), z1 = this.sp(this.W / 2 + ZONE, SWEET + 40, bat)
    box(ctx, Math.min(z0.x, z1.x), Math.min(z0.y, z1.y), 2 * ZONE, 80, 'rgba(255,255,255,0.12)', { stroke: ink, line: 3, r: 8 })
    const h = this.sp(this.W / 2, SWEET, bat)
    box(ctx, h.x - 15, h.y - 15, 30, 30, C.white, { stroke: C.ink, line: 3, r: 4 })
    blob(ctx, m.x, m.y, 26, PLAYER_COLOR[pit], { angle: this.angle(pit), blink: t % 3 > 2.9 })
    const p = this.sp(this.W / 2 - ZONE - 22, SWEET - 6, bat), k = Math.min(1, (t - this.swing) / SWING)
    // In the batter's own frame: the bat rests pointing back, then sweeps over the plate to point forward.
    const a0 = -2, a1 = 0.9, ang = t - this.swing < SWING + 0.3 ? a0 + (a1 - a0) * k : a0
    const len = 72, s = this.sv(Math.cos(ang), Math.sin(ang), bat)
    seg(ctx, p.x, p.y, p.x + s.x * len, p.y + s.y * len, C.ink, 14)
    seg(ctx, p.x, p.y, p.x + s.x * len, p.y + s.y * len, '#C98A52', 9)
    blob(ctx, p.x, p.y, 24, PLAYER_COLOR[bat], { angle: this.angle(bat), look: this.ball ? this.sp(this.ball.x, this.ball.y, bat) : null, blink: t % 3.4 > 3.3 })
    const b = this.ball
    if (b) {
      const q = this.sp(b.x, b.y, bat), r = 9 * (1 + b.z / 260)
      disc(ctx, q.x + 3, q.y + 3 + b.z * 0.15, 8, 'rgba(36,33,59,0.25)', 0, false)
      disc(ctx, q.x, q.y - b.z * 0.15, r, C.white, 3, false)
    }
  }
}

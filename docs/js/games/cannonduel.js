// Cannon Duel: each fort has five blocks along its back edge. Drag back from your cannon and let go: the shot flies
// the opposite way, further the longer you pulled, and the wind blows it sideways. Knock out all five of theirs first.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg, treetop } from '../draw.js'

export const BLOCKS = 5, BLOCK_Y = 40, GUN_Y = 120, RANGE = 3.2, FLIGHT = 1.1, RELOAD = 1.2, WIND = 60, PULL = 220

/** Where a shot from the cannon lands, in the shooter's own coordinates: dx, dy is the drag back, `wind` px of drift. */
export function landing(W, dx, dy, wind) {
  const len = Math.min(PULL, Math.hypot(dx, dy)) || 1, ux = -dx / len, uy = -dy / len
  return { x: W / 2 + ux * len * RANGE + wind, y: GUN_Y + uy * len * RANGE }
}

export class CannonDuel extends Scene {
  get hint() { return 'Drag back from your cannon and let go · pull further to shoot further · mind the wind · knock out all five blocks' }

  build() {
    this.bw = (this.W - 40) / BLOCKS
    this.p = PLAYERS.map(() => ({ blocks: Array(BLOCKS).fill(true), pull: null, ready: 0, shots: [], rubble: [], wind: this.gust() }))
  }

  gust() { return Math.round((Math.random() * 2 - 1) * WIND) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // Trees along both edges of the battlefield.
    for (let k = 0; k < 12; k++) treetop(ctx, k % 2 ? 14 + (k % 3) * 9 : this.w - 14 - (k % 4) * 8, this.h * (0.27 + 0.042 * k), 15 + (k % 3) * 3)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.ready || Math.hypot(l.x - this.W / 2, l.y - GUN_Y) > 70) return
    me.pull = { id, x: l.x, y: l.y, to: l }
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.pull?.id === id) me.pull.to = this.lp(x, y, pl)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], pu = me.pull
    if (pu?.id !== id) return
    me.pull = null
    const dx = pu.to.x - this.W / 2, dy = pu.to.y - GUN_Y
    if (Math.hypot(dx, dy) < 20) return
    const land = landing(this.W, dx, dy, me.wind)
    me.shots.push({ land, t0: this.time })
    me.ready = this.time + RELOAD
    me.wind = this.gust()
    sfx('boom')
    buzz(20)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], them = this.p[1 - pl]
      // Broken stones hop over the grass and come to rest.
      for (const r of me.rubble) {
        r.vz -= 900 * dt
        r.z += r.vz * dt
        r.x += r.vx * dt
        r.y += r.vy * dt
        r.a += r.w * dt
        if (r.z < 0) (r.z = 0), (r.vz = r.vz < -90 ? -r.vz * 0.45 : 0), (r.vx *= 0.6), (r.vy *= 0.6), (r.w *= 0.5)
      }
      for (const s of me.shots) {
        if (s.done || this.time - s.t0 < FLIGHT) continue
        s.done = true
        // The landing point in the other player's coordinates: across the middle and mirrored.
        const x = this.W - s.land.x, y = 2 * this.H - s.land.y
        const k = Math.floor((x - 20) / this.bw), hit = y > BLOCK_Y - 24 && y < BLOCK_Y + 24 && k >= 0 && k < BLOCKS && them.blocks[k]
        const p = this.sp(x, y, 1 - pl)
        this.puff(p.x, p.y, hit ? '#C9774A' : '#C8B48A', hit ? 14 : 6, hit ? 7 : 4)
        if (!hit) {
          sfx('thud')
          continue
        }
        them.blocks[k] = false
        for (let i = 0; i < 7; i++) them.rubble.push({ x: 20 + (k + 0.5) * this.bw + (Math.random() - 0.5) * 40, y: BLOCK_Y, z: 6, vx: (Math.random() - 0.5) * 170, vy: (Math.random() - 0.35) * 110, vz: 130 + Math.random() * 220, a: Math.random() * 6, w: (Math.random() - 0.5) * 16, r: 6 + Math.random() * 7 })
        this.shake(6)
        sfx('splat')
        buzz(25)
        if (!them.blocks.some(Boolean) && !this.over) {
          sfx('cheer')
          this.finish(pl)
        }
      }
      me.shots = me.shots.filter(s => !s.done)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.blocks.forEach((up, k) => {
        if (!up) return
        const c = this.sp(20 + (k + 0.5) * this.bw, BLOCK_Y, pl)
        this.facing(ctx, 20 + (k + 0.5) * this.bw, BLOCK_Y, pl, () => {
          // A piece of castle wall with battlements and stones.
          const w = this.bw - 6
          for (const u of [0, 1, 2]) box(ctx, -w / 2 + (u * w) / 3 + 2, -30, w / 3 - 4, 16, '#D9B88F', { stroke: C.ink, line: 3, r: 3 })
          box(ctx, -w / 2, -20, w, 40, '#C9A27A', { stroke: C.ink, line: 3, r: 5 })
          for (const [x, y] of [[-0.3, -8], [0.12, -8], [-0.1, 6], [0.28, 6]]) box(ctx, x * w - 7, y - 4, 16, 8, 'rgba(138,82,48,0.35)', { r: 3 })
        })
      })
      for (const r of me.rubble) this.facing(ctx, r.x, r.y, pl, () => {
        disc(ctx, 3 + r.z * 0.2, 4 + r.z * 0.2, r.r, 'rgba(36,33,59,0.2)', 0, false)
        ctx.translate(0, -r.z)
        ctx.rotate(r.a)
        box(ctx, -r.r, -r.r * 0.8, r.r * 2, r.r * 1.6, '#C9A27A', { stroke: C.ink, line: 2.5, r: 3 })
      })
      const g = this.sp(this.W / 2, GUN_Y, pl)
      if (me.pull) {
        const t = this.sp(me.pull.to.x, me.pull.to.y, pl), land = landing(this.W, me.pull.to.x - this.W / 2, me.pull.to.y - GUN_Y, 0)
        seg(ctx, g.x, g.y, t.x, t.y, 'rgba(36,33,59,0.5)', 5)
        // A short arrow shows the way, not the exact spot.
        const dir = this.sp(this.W / 2 + (land.x - this.W / 2) * 0.25, GUN_Y + (land.y - GUN_Y) * 0.25, pl)
        seg(ctx, g.x, g.y, dir.x, dir.y, 'rgba(255,255,255,0.8)', 4)
      }
      this.facing(ctx, this.W / 2, GUN_Y, pl, () => {
        // The gunner beside a cannon on wheels that turns away from the pull.
        const to = me.pull?.to
        blob(ctx, -50, 8, 17, PLAYER_COLOR[pl], { mood: this.time < me.ready ? 'wow' : 'happy', look: { x: 0, y: -200 } })
        ctx.rotate(to ? Math.atan2(this.W / 2 - to.x, Math.max(1, GUN_Y - to.y)) : 0)
        // It jumps back when it fires.
        const since = this.time - (me.ready - RELOAD)
        if (since >= 0 && since < 0.5) ctx.translate(0, 20 * Math.sin(Math.min(1, since / 0.12) * Math.PI * 0.5) * (1 - since / 0.5))
        for (const side of [-1, 1]) box(ctx, side * 24 - 6, -12, 12, 30, '#A8642F', { stroke: C.ink, line: 3, r: 5 })
        box(ctx, -15, -42, 30, 58, this.time < me.ready ? '#8A8FA3' : '#4B4468', { stroke: C.ink, line: 3.5, r: 10 })
        box(ctx, -18, -46, 36, 12, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 5 })
        if (me.ready - this.time > RELOAD - 0.25) for (const [x, y, r] of [[-12, -60, 10], [10, -64, 12], [0, -76, 9]]) disc(ctx, x, y, r, 'rgba(255,255,255,0.85)', 2.5, false)
      })
      for (const s of me.shots) {
        const f = Math.min(1, (this.time - s.t0) / FLIGHT)
        const x = this.W / 2 + (s.land.x - this.W / 2) * f, y = GUN_Y + (s.land.y - GUN_Y) * f
        const p = this.sp(x, y, pl)
        // Its shadow stays on the ground while it climbs, and smoke hangs behind it.
        const high = Math.sin(f * Math.PI)
        for (let k = 1; k < 7; k++) { const q = Math.max(0, f - k * 0.04), e = this.sp(this.W / 2 + (s.land.x - this.W / 2) * q, GUN_Y + (s.land.y - GUN_Y) * q, pl); disc(ctx, e.x, e.y, 9 - k + Math.sin(q * Math.PI) * 6, `rgba(255,255,255,${0.5 - k * 0.07})`, 0, false) }
        disc(ctx, p.x + high * 22, p.y + high * 30, 10, 'rgba(36,33,59,0.28)', 0, false)
        disc(ctx, p.x, p.y, 10 + high * 12, '#4B4468', 3, false)
      }
      const w = this.sp(this.W / 2, 200, pl)
      label(ctx, me.wind ? `Wind ${me.wind > 0 ? '→' : '←'} ${Math.abs(me.wind)}` : 'No wind', w.x, w.y, 16, { angle: a })
      const t = this.sp(this.W - 60, GUN_Y, pl)
      label(ctx, `${this.p[1 - pl].blocks.filter(Boolean).length} left`, t.x, t.y, 16, { angle: a })
    }
  }
}

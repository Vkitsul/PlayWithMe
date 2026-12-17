// Pinch Fit: look at the fish, then show how long it is: put two fingers just as far apart and lift them. The closer you
// are, the more points, up to ten. Ten fish each, the same for both, at your own pace. Most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const FISH = 10, TIME = 50, SHOW = 1, POND = 235

/** Ten points when spot on, one fewer for every four pixels out. */
export const points = (long, gap) => Math.max(0, 10 - Math.floor(Math.abs(long - gap) / 4))

export class PinchFit extends Scene {
  get hint() { return 'Two fingers as far apart as the fish is long, then lift · most points from ten fish' }

  build() {
    this.t0 = 0
    this.fish = Array.from({ length: FISH }, () => ({ long: Math.round(70 + Math.random() * 190), paint: ['#FF8A3D', '#FF6FA8', '#37B26C', '#A86BF0'][Math.floor(Math.random() * 4)] }))
    this.p = PLAYERS.map(() => ({ n: 0, score: 0, hands: new Map(), last: null }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.n < FISH && me.hands.size < 2 && !this.showing(me) && this.lp(x, y, pl).y < POND) me.hands.set(id, { x, y })
  }

  touchMove(id, x, y, pl) {
    // Fingers stay below the fish: no laying them on it.
    const l = this.lp(x, y, pl)
    if (this.p[pl].hands.has(id)) this.p[pl].hands.set(id, this.sp(l.x, Math.min(POND, l.y), pl))
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], hands = [...me.hands.values()]
    if (!me.hands.delete(id) || this.over || hands.length < 2) return
    const [a, b] = hands, gap = Math.hypot(a.x - b.x, a.y - b.y), got = points(this.fish[me.n].long, gap)
    me.hands.clear()
    me.last = { a, b, gap, got, at: this.time }
    me.score += got
    me.n++
    sfx(got > 6 ? 'pop' : 'tick')
    buzz(8)
    if (this.p.every(p => p.n === FISH)) this.after(SHOW, () => this.count())
  }

  /** The last answer stays up for a moment beside its fish. */
  showing(me) { return me.last && this.time - me.last.at < SHOW }

  count() {
    if (this.over) return
    const [a, b] = this.p.map(p => p.score)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  tick() { if (this.time - this.t0 >= TIME) this.count() }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), shown = this.showing(me), f = this.fish[shown ? me.n - 1 : me.n]
      if (f) {
        const L = f.long, c = this.sp(this.W / 2, 325, pl)
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(a)
        ctx.lineWidth = 4
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.fillStyle = f.paint
        ctx.beginPath()
        ctx.moveTo(L / 2 - L * 0.28, 0)
        ctx.lineTo(L / 2, -L * 0.13 - 4)
        ctx.lineTo(L / 2, L * 0.13 + 4)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(-L * 0.1, 0, L * 0.4, L * 0.17 + 6, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        // Pale bands, a fin, a white eye and a smile.
        for (const x of [-0.08, 0.04, 0.16]) { ctx.beginPath(); ctx.arc(L * (x - 0.12), 0, L * 0.13, -0.7, 0.7); ctx.lineWidth = Math.max(4, L * 0.03); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke() }
        ctx.beginPath()
        ctx.ellipse(-L * 0.12, L * 0.1 + 4, L * 0.09, L * 0.05 + 2, 0.5, 0, Math.PI * 2)
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, -L * 0.34, -4, 8, C.white, 3, false)
        disc(ctx, -L * 0.34 - 2, -4, 3.5, C.ink, 0, false)
        ctx.beginPath()
        ctx.arc(-L * 0.4, 6, 7, 0.2, 1.7)
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.restore()
        if (shown) {
          const y = 325 - L * 0.17 - 24, l = this.sp(this.W / 2 - me.last.gap / 2, y, pl), r = this.sp(this.W / 2 + me.last.gap / 2, y, pl), t = this.sp(this.W / 2, 220, pl)
          seg(ctx, l.x, l.y, r.x, r.y, C.ink, 11)
          seg(ctx, l.x, l.y, r.x, r.y, PLAYER_COLOR[pl], 6)
          label(ctx, me.last.got === 10 ? 'Spot on! +10' : `${me.last.gap > L ? 'Too long' : 'Too short'} · +${me.last.got}`, t.x, t.y, 26, { angle: a, fill: C.yellow })
        }
      } else {
        const t = this.sp(this.W / 2, 220, pl)
        label(ctx, 'All done!', t.x, t.y, 28, { angle: a, fill: C.yellow })
      }
      // An angler on the bank, sizing the fish up.
      this.facing(ctx, 52, 74, pl, () => {
        for (const [w, col] of [[8, C.ink], [4, '#D99A5B']]) seg(ctx, 16, 6, 62, -62, col, w)
        blob(ctx, 0, 0, 20, PLAYER_COLOR[pl], { look: { x: 130, y: -240 }, mood: shown ? (me.last.got > 6 ? 'happy' : me.last.got ? 'wow' : 'sad') : 'happy' })
        box(ctx, -25, -20, 50, 9, '#8FB35A', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, -14, -33, 28, 16, '#8FB35A', { stroke: C.ink, line: 3, r: 7 })
      })
      for (const h of me.hands.values()) disc(ctx, h.x, h.y, 14, PLAYER_COLOR[pl], 4, false)
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Fish ${Math.min(FISH, me.n + (shown ? 0 : 1))} of ${FISH} · you ${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(Math.max(0, TIME - Math.max(0, this.time - this.t0)))} s`, t.x, t.y, 16, { angle: a })
    }
  }
}

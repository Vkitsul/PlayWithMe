// Puddle Jump: hold to crouch, let go to jump: the longer you hold, the further you fly. Land on dry ground, or it is wet
// socks and back to where you were. A long jump may skip a whole island. The same puddles for both. First past fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, circle, disc, label, runner, scenery, seg } from '../draw.js'

export const GOAL = 15, POWER = 250, MOST = 300, FLY = 0.38, WET = 0.9
const AT = 70, LOW = 130

/** Dry islands as [start, end]; every puddle can be jumped from the near end. */
export function islands(random = Math.random) {
  const list = [[-60, 40]]
  while (list.length < GOAL + 8) { const a = list.at(-1)[1] + 45 + random() * 110; list.push([a, a + 38 + random() * 45]) }
  return list
}

export class PuddleJump extends Scene {
  get hint() { return 'Hold, then let go to jump · longer is further · land dry · first past fifteen puddles' }

  build() {
    this.land = islands()
    this.p = PLAYERS.map(() => ({ x: 0, on: 0, id: null, from: 0, fly: null, wet: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.fly || this.time - me.wet < WET) return
    Object.assign(me, { id, from: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    me.fly = { at: this.time, x: me.x, far: this.power(me) }
    sfx('tap')
    buzz(5)
  }

  power(me) { return Math.min(MOST, (this.time - me.from) * POWER) }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fly
      if (!f) continue
      const k = Math.min(1, (this.time - f.at) / FLY)
      me.x = f.x + f.far * k
      if (k < 1) continue
      me.fly = null
      const on = this.land.findIndex(([a, b]) => me.x >= a - 4 && me.x <= b + 4)
      if (on < 0) {
        me.wet = this.time
        sfx('splash')
        buzz(25)
        this.after(WET * 0.6, () => (me.x = f.x))
        continue
      }
      if (on > me.on) sfx(`note${on % 4}`)
      me.on = on
      if (on >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const left = -this.field.x - 6, right = this.w - this.field.x + 6
      const me = this.p[pl], them = this.p[1 - pl], k = me.fly ? (this.time - me.fly.at) / FLY : 0, wet = this.time - me.wet < WET, low = me.id !== null ? this.power(me) / MOST : 0
      // The world scrolls under the jumper.
      const cam = me.x - AT, up = Math.sin(Math.PI * Math.min(1, k)) * 70, W = this.W
      scenery(ctx, left, right, -this.H, -LOW + 16, cam)
      ctx.save()
      ctx.beginPath()
      ctx.rect(left, -LOW - 20, right - left, LOW - 22)
      ctx.clip()
      box(ctx, left, -LOW + 12, right - left, 80, '#4FB4FF', { r: 0 })
      ctx.beginPath()
      for (let x = left; x <= right; x += 14) ctx.lineTo(x, -LOW + 12 + Math.sin((x + cam) * 0.09 + this.time * 3) * 3)
      ctx.lineWidth = 5
      ctx.strokeStyle = '#D6F0FF'
      ctx.stroke()
      for (let i = 0; i < 6; i++) {
        const x = ((((i * 71 - cam * 0.9) % (W + 60)) + W + 60) % (W + 60)) - 30
        seg(ctx, x, -LOW + 34 + (i % 3) * 14, x + 18, -LOW + 34 + (i % 3) * 14, 'rgba(255,255,255,0.45)', 3)
      }
      this.land.forEach(([s, e], i) => {
        const x = s - cam, w = e - s
        if (x > right || x + w < left) return
        box(ctx, x, -LOW, w, 110, '#B57A4A', { stroke: C.ink, line: 4, r: 10 })
        box(ctx, x + 2, -LOW + 1, w - 4, 15, '#7BC86C', { r: 8 })
        for (const d of [0.3, 0.7]) disc(ctx, x + w * d, -LOW + 34 + d * 24, 4, '#8A5A34', 0, false)
        if (i === GOAL) chequers(ctx, x + w / 2, -LOW + 34, w - 14)
        else if (i) label(ctx, `${i}`, x + w / 2, -LOW + 36, 17)
      })
      ctx.restore()
      seg(ctx, left, -42, right, -42, C.ink, 4)
      const y = -(LOW + 21 - low * 9 + up - (wet ? 30 : 0))
      if (wet) for (let i = 0; i < 5; i++) {
        const t = (this.time - me.wet) / WET, d = (i - 2) * 15
        circle(ctx, AT + d * (1 + t), -LOW - 8 - Math.sin(Math.min(1, t * 1.6) * Math.PI) * (34 - Math.abs(d) * 0.5), 5 * (1 - t))
        ctx.fillStyle = '#8FD3FF'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      // Crouching lower the longer the press, then stretched out in the air.
      ctx.save()
      ctx.translate(AT, y)
      ctx.scale(1 + low * 0.18 - (me.fly ? 0.06 : 0), 1 - low * 0.22 + (me.fly ? 0.08 : 0))
      runner(ctx, 0, 0, 20, wet ? '#7ED0F5' : PLAYER_COLOR[pl], { angle: me.fly ? 0.4 - k * 0.6 : 0, stride: me.fly ? 1.5 : 0, mood: wet ? 'sad' : me.fly ? 'wow' : 'happy' })
      ctx.restore()
      box(ctx, W / 2 - 104, -254, 208, 26, C.cream, { stroke: C.ink, line: 4, r: 13 })
      if (low > 0.05) box(ctx, W / 2 - 100, -250, 200 * low, 18, PLAYER_COLOR[pl], { r: 9 })
      for (const d of [0.25, 0.5, 0.75]) seg(ctx, W / 2 - 100 + 200 * d, -250, W / 2 - 100 + 200 * d, -240, 'rgba(36,33,59,0.5)', 3)
      // How far along both of you are.
      seg(ctx, 40, -282, W - 40, -282, C.ink, 9)
      seg(ctx, 40, -282, W - 40, -282, '#8FD3FF', 4)
      blob(ctx, 40 + ((W - 80) * Math.min(GOAL, them.on)) / GOAL, -282, 8, PLAYER_COLOR[1 - pl])
      blob(ctx, 40 + ((W - 80) * Math.min(GOAL, me.on)) / GOAL, -282, 11, PLAYER_COLOR[pl])
      label(ctx, `Puddle ${me.on} of ${GOAL} · them ${them.on}`, W / 2, -22, 16)
    })
  }
}

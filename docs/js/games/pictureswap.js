// Picture Swap: a picture cut into squares and shuffled. Tap two squares, or drag one onto another, to swap them until the
// picture is whole. The same shuffles for both. First to mend three pictures.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const CUTS = [3, 3, 4]
const SIZE = 288, MID = 214
/** Covers with something to see in every corner. */
export const ART = ['buzzwire', 'gofish', 'meetingpoint', 'dicetumble', 'snailrace', 'solidshapes', 'catnap', 'paintshop']

/** The numbers below n in an order with hardly any in its own place. */
export function jumble(n, random = Math.random) {
  for (;;) {
    const a = [...Array(n).keys()]
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
    if (a.filter((v, i) => v === i).length < 2) return a
  }
}

export class PictureSwap extends Scene {
  get hint() { return 'Tap two squares to swap them · mend the picture · first to mend three' }

  build() {
    const art = [...ART].sort(() => Math.random() - 0.5)
    this.all = CUTS.map((n, k) => ({ n, order: jumble(n * n), img: Object.assign(new Image(), { src: `img/covers/${art[k]}.webp` }) }))
    this.p = PLAYERS.map(() => ({ k: 0, order: [...this.all[0].order], pick: -1, id: null }))
  }

  /** The square under a finger, counted from the top left. */
  under(x, y, pl) {
    const l = this.lp(x, y, pl), n = this.all[this.p[pl].k].n, c = Math.floor(((l.x - this.W / 2 + SIZE / 2) / SIZE) * n), r = Math.floor(((MID + SIZE / 2 - l.y) / SIZE) * n)
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.under(x, y, pl)
    if (!this.live || this.over || i < 0) return
    if (me.pick >= 0) return this.swap(pl, i)
    Object.assign(me, { pick: i, id })
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], i = this.under(x, y, pl)
    if (me.id !== id) return
    me.id = null
    if (!this.over && me.pick >= 0 && i >= 0 && i !== me.pick) this.swap(pl, i)
  }

  swap(pl, i) {
    const me = this.p[pl], j = me.pick
    Object.assign(me, { pick: -1, id: null })
    if (i === j) return
    ;[me.order[i], me.order[j]] = [me.order[j], me.order[i]]
    me.fly = { i, j, t: this.time }
    sfx('tap')
    buzz(6)
    if (me.order.some((v, k) => v !== k)) return
    sfx('cheer')
    if (me.k === CUTS.length - 1) return this.finish(pl)
    me.k++
    me.order = [...this.all[me.k].order]
    this.pop('Mended!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], { n, img } = this.all[me.k], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = SIZE / n, ready = img.complete && img.naturalWidth
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(a)
      // A wooden picture frame with mitred corners.
      const f = SIZE / 2 + 13
      box(ctx, -f, -f + 5, f * 2, f * 2, 'rgba(36,33,59,0.3)', { r: 14 })
      box(ctx, -f, -f, f * 2, f * 2, '#C98A4B', { stroke: C.ink, line: 4, r: 12 })
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) seg(ctx, u * (f - 3), v * (f - 3), u * (SIZE / 2 + 3), v * (SIZE / 2 + 3), 'rgba(36,33,59,0.45)', 2.5)
      box(ctx, -SIZE / 2 - 3, -SIZE / 2 - 3, SIZE + 6, SIZE + 6, '#4A3560', { r: 6 })
      // The two swapped tiles fly past each other, on top of the rest.
      const fly = me.fly, u = fly ? Math.min(1, (this.time - fly.t) / 0.24) : 1, e = 1 - (1 - u) ** 3, moving = i => u < 1 && (i === fly.i || i === fly.j)
      if (this.live || this.over) me.order.map((v, i) => [v, i]).sort((p, q) => moving(p[1]) - moving(q[1]) || (p[1] === me.pick) - (q[1] === me.pick)).forEach(([v, i]) => {
        const o = moving(i) ? (i === fly.i ? fly.j : fly.i) : i, w = img.naturalWidth / n, up = moving(i) ? Math.sin(u * Math.PI) : i === me.pick ? 0.6 : 0
        const x = -SIZE / 2 + ((o % n) + ((i % n) - (o % n)) * e) * s, y = -SIZE / 2 + (Math.floor(o / n) + (Math.floor(i / n) - Math.floor(o / n)) * e) * s
        ctx.save()
        ctx.translate(x + s / 2, y + s / 2)
        if (up) box(ctx, -s / 2 + 4, -s / 2 + 10 * up, s - 4, s - 4, 'rgba(20,16,40,0.45)', { r: 6 })
        ctx.rotate(i === me.pick ? Math.sin(this.time * 9) * 0.025 : 0)
        ctx.scale(1 + up * 0.1, 1 + up * 0.1)
        ctx.translate(-x - s / 2, -y - s / 2 - up * 5)
        if (ready) {
          ctx.drawImage(img, (v % n) * w, Math.floor(v / n) * w, w, w, x + 1, y + 1, s - 2, s - 2)
          // Its cut edges catch the light above and lie in shade below.
          ctx.fillStyle = 'rgba(255,255,255,0.4)'
          ctx.fillRect(x + 1, y + 1, s - 2, 3)
          ctx.fillStyle = 'rgba(20,16,40,0.35)'
          ctx.fillRect(x + 1, y + s - 4, s - 2, 3)
        }
        // Without the picture (offline and not stored yet) numbers do the job.
        else label(ctx, `${v + 1}`, x + s / 2, y + s / 2, 34)
        if (i === me.pick) box(ctx, x + 2, y + 2, s - 4, s - 4, 'rgba(255,201,61,0.2)', { stroke: C.yellow, line: 6, r: 6 })
        ctx.restore()
      })
      ctx.restore()
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, `Picture ${me.k + 1} of ${CUTS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}

// Flags: a flag is drawn in the middle of your half, and four countries sit under it. Only flags made of stripes,
// a disc or a cross are used, and never two that look alike (no Monaco next to Indonesia). The wrong answers are
// flags of the same kind, so stripes are up against stripes. First to seven. (Scene from Clock Time.)

import { C, box, disc, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const R = '#D52B1E', WH = '#FFFFFF', G = '#169B62', Y = '#FCD116', K = '#1B1B1B', B = '#0055A4'

/** [country, kind, colours]: v = vertical stripes, h = horizontal stripes, disc = [field, disc], cross = Nordic cross
 * [field, cross, inner cross], swiss = [field, cross]. */
export const FLAGS = [
  ['France', 'v', [B, WH, '#EF4135']], ['Italy', 'v', ['#009246', WH, '#CE2B37']], ['Ireland', 'v', [G, WH, '#FF883E']],
  ['Belgium', 'v', [K, '#FDDA24', '#EF3340']], ['Romania', 'v', ['#002B7F', Y, '#CE1126']], ['Mali', 'v', ['#14B53A', Y, '#CE1126']],
  ['Guinea', 'v', ['#CE1126', Y, '#009460']], ['Nigeria', 'v', ['#008751', WH, '#008751']], ['Peru', 'v', ['#D91023', WH, '#D91023']],
  ['Germany', 'h', [K, '#DD0000', '#FFCE00']], ['Netherlands', 'h', ['#AE1C28', WH, '#21468B']], ['Russia', 'h', [WH, '#0039A6', R]],
  ['Austria', 'h', ['#ED2939', WH, '#ED2939']], ['Hungary', 'h', ['#CE2939', WH, '#477050']], ['Bulgaria', 'h', [WH, '#00966E', '#D62612']],
  ['Estonia', 'h', ['#0072CE', K, WH]], ['Lithuania', 'h', ['#FDB913', '#006A44', '#C1272D']], ['Poland', 'h', [WH, '#DC143C']],
  ['Ukraine', 'h', ['#0057B7', '#FFD700']], ['Indonesia', 'h', ['#CE1126', WH]],
  ['Thailand', 'h', ['#A51931', WH, '#2D2A4A', '#2D2A4A', WH, '#A51931']],
  ['Japan', 'disc', [WH, '#BC002D']], ['Bangladesh', 'disc', ['#006A4E', '#F42A41']],
  ['Sweden', 'cross', ['#006AA7', '#FECC00']], ['Denmark', 'cross', ['#C8102E', WH]], ['Finland', 'cross', [WH, '#002F6C']],
  ['Norway', 'cross', ['#BA0C2F', WH, '#00205B']], ['Iceland', 'cross', ['#02529C', WH, '#DC1E35']], ['Switzerland', 'swiss', [R, WH]],
]

const near = (a, b) => (a === b ? 0 : (a === 'disc' || a === 'swiss') && (b === 'disc' || b === 'swiss' || b === 'cross') ? 1 : 2)

export function question(random = Math.random) {
  const flag = FLAGS[Math.floor(random() * FLAGS.length)]
  const wrong = FLAGS.filter(f => f !== flag).sort(() => random() - 0.5).sort((a, b) => near(flag[1], a[1]) - near(flag[1], b[1])).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = wrong.map(f => f[0])
  choices.splice(answer, 0, flag[0])
  return { flag, choices, answer }
}

export class Flags extends ClockTime {
  get hint() { return 'Which country flies this flag? · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'city') }

  prompt(ctx, pl, a) {
    const [, kind, c] = this.q.flag, p = this.sp(this.W / 2, 275, pl), w = 180, h = 120
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    // On a pole, waving in the wind: drawn strip by strip, each a little higher or lower than the last.
    const N = 15, lift = u => Math.sin(this.time * 4 - u * 6) * 7 * u
    seg(ctx, -w / 2 - 6, -h / 2 - 12, -w / 2 - 6, h / 2 + 34, C.ink, 11)
    seg(ctx, -w / 2 - 6, -h / 2 - 12, -w / 2 - 6, h / 2 + 34, '#D9A066', 5.5)
    disc(ctx, -w / 2 - 6, -h / 2 - 14, 7, C.yellow, 3.5, false)
    for (let k = 0; k < N; k++) {
    const slope = Math.cos(this.time * 4 - (k / N) * 6)
    ctx.save()
    ctx.translate(0, lift((k + 0.5) / N))
    ctx.beginPath()
    ctx.rect(-w / 2 + (k * w) / N, -h / 2, w / N + 0.7, h)
    ctx.clip()
    if (kind === 'v') c.forEach((col, i) => box(ctx, -w / 2 + (i * w) / c.length, -h / 2, w / c.length + 1, h, col, { r: 0 }))
    else if (kind === 'h') c.forEach((col, i) => box(ctx, -w / 2, -h / 2 + (i * h) / c.length, w, h / c.length + 1, col, { r: 0 }))
    else {
      box(ctx, -w / 2, -h / 2, w, h, c[0], { r: 0 })
      if (kind === 'disc') disc(ctx, c[0] === WH ? 0 : -10, 0, h * 0.3, c[1], 0, false)
      else if (kind === 'swiss') {
        box(ctx, -12, -38, 24, 76, c[1], { r: 0 })
        box(ctx, -38, -12, 76, 24, c[1], { r: 0 })
      } else {
        // The Nordic cross sits towards the hoist.
        const x = -w / 2 + w * 0.36, t = 26
        box(ctx, x - t / 2, -h / 2, t, h, c[1], { r: 0 })
        box(ctx, -w / 2, -t / 2, w, t, c[1], { r: 0 })
        if (c[2]) {
          box(ctx, x - t / 4, -h / 2, t / 2, h, c[2], { r: 0 })
          box(ctx, -w / 2, -t / 4, w, t / 2, c[2], { r: 0 })
        }
      }
    }
    // Light and shade in the folds.
    ctx.fillStyle = slope > 0 ? `rgba(255,255,255,${slope * 0.2})` : `rgba(20,20,60,${-slope * 0.16})`
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.restore()
    }
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.beginPath()
    for (let k = 0; k <= N; k++) ctx.lineTo(-w / 2 + (k * w) / N, -h / 2 + lift(k / N))
    for (let k = N; k >= 0; k--) ctx.lineTo(-w / 2 + (k * w) / N, h / 2 + lift(k / N))
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }
}

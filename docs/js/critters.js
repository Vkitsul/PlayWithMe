// The four little characters on the Seven Rush cards: each kind has its own color and its own shape.

import { C, circle } from './draw.js'

export const CRITTER_COLORS = ['#4FB4FF', '#FF8A5C', '#6CCB5F', '#B98CFF']

function outline(c, kind, r) {
  c.beginPath()
  if (kind === 0) {
    // Drop.
    c.moveTo(0, -r * 1.15)
    c.bezierCurveTo(r * 0.45, -r * 0.55, r, -r * 0.1, r, r * 0.25)
    c.arc(0, r * 0.2, r, 0.05, Math.PI - 0.05)
    c.bezierCurveTo(-r, -r * 0.1, -r * 0.45, -r * 0.55, 0, -r * 1.15)
  } else if (kind === 1) {
    // Star.
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.72 : r * 1.22
      c.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
  } else if (kind === 2) {
    // Clover: four soft lobes.
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2)
      c.moveTo(Math.cos(a) * r * 0.6 + r * 0.62, Math.sin(a) * r * 0.6)
      c.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.62, 0, Math.PI * 2)
    }
    c.rect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8)
    return
  } else c.roundRect(-r, -r, r * 2, r * 2, r * 0.5)
  c.closePath()
}

/** Draws a critter of "radius" `r` around the origin with the number `n` on its belly. */
export function critter(c, kind, n, r) {
  c.lineJoin = 'round'
  outline(c, kind, r)
  // The line goes under the fill, so the clover's overlapping lobes read as one shape.
  c.lineWidth = Math.max(2, r * 0.13) * 2
  c.strokeStyle = C.ink
  c.stroke()
  c.fillStyle = CRITTER_COLORS[kind]
  c.fill()
  for (const s of [-1, 1]) {
    circle(c, s * r * 0.3, -r * 0.36, r * 0.21)
    c.fillStyle = '#FFFFFF'
    c.fill()
    c.lineWidth = Math.max(1, r * 0.06)
    c.stroke()
    circle(c, s * r * 0.3, -r * 0.33, r * 0.1)
    c.fillStyle = C.ink
    c.fill()
  }
  c.font = `900 ${r * 0.95}px ui-rounded, system-ui, sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = r * 0.22
  c.strokeText(n, 0, r * 0.36)
  c.fillStyle = '#FFFFFF'
  c.fillText(n, 0, r * 0.36)
}

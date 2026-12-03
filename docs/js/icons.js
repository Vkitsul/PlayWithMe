// Menu icons, drawn in code around (0, 0) in a 72 x 72 box.

import { C, disc, shine, circle, box, seg, blob } from './draw.js'

export function soccerIcon(c) {
  disc(c, 0, 0, 28, C.white, 4)
  c.fillStyle = C.ink
  circle(c, 0, 0, 10)
  c.fill()
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2
    circle(c, Math.cos(a) * 22, Math.sin(a) * 22, 4.5)
    c.fill()
  }
}

export function basketballIcon(c) {
  disc(c, 0, 0, 28, C.orange, 4)
  c.beginPath()
  c.moveTo(-28, 0); c.lineTo(28, 0); c.moveTo(0, -28); c.lineTo(0, 28)
  for (const s of [-1, 1]) {
    c.moveTo(s * 15, -23)
    c.quadraticCurveTo(s * 2, 0, s * 15, 23)
  }
  c.strokeStyle = C.ink
  c.lineWidth = 3
  c.stroke()
}

export function bowlingIcon(c) {
  const pin = new Path2D('M0 -32 C11 -32 11 -13 6 -7 C18 3 18 25 9 31 L-9 31 C-18 25 -18 3 -6 -7 C-11 -13 -11 -32 0 -32 Z')
  c.save()
  c.translate(1.5, 3)
  c.fillStyle = 'rgba(36,33,59,.3)'
  c.fill(pin)
  c.restore()
  c.fillStyle = C.white
  c.fill(pin)
  c.save()
  c.clip(pin)
  c.fillStyle = C.red
  c.fillRect(-20, -17, 40, 4)
  c.fillRect(-20, -10, 40, 4)
  c.restore()
  c.strokeStyle = C.ink
  c.lineWidth = 4
  c.lineJoin = 'round'
  c.stroke(pin)
}

export function poolIcon(c) {
  disc(c, 0, 0, 28, '#2A2840', 4)
  disc(c, 0, 0, 13, C.white, 0, false)
  c.font = '900 17px ui-rounded, system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = C.ink
  c.fillText('8', 0, 1)
  shine(c, 0, 0, 28)
}

export function golfIcon(c) {
  disc(c, 0, 8, 26, '#3E9E5E', 0, false)
  disc(c, -4, 14, 9, C.ink, 0, false)
  seg(c, -4, 14, -4, -26, C.ink, 3.5)
  c.beginPath()
  c.moveTo(-4, -26)
  c.lineTo(20, -18)
  c.lineTo(-4, -10)
  c.closePath()
  c.fillStyle = C.red
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 3
  c.lineJoin = 'round'
  c.stroke()
  disc(c, 14, 18, 7, C.white, 2.5)
}

export function cardsIcon(c) {
  for (const [angle, fill, dx] of [[-0.3, C.blue, -9], [0.25, C.yellow, 9]]) {
    c.save()
    c.translate(dx, 2)
    c.rotate(angle)
    box(c, -15, -22, 30, 44, fill, { stroke: C.ink, line: 3, r: 6 })
    box(c, -11, -18, 22, 36, null, { stroke: 'rgba(255,255,255,0.85)', line: 2, r: 4 })
    c.restore()
  }
  c.font = '900 22px ui-rounded, system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.save()
  c.translate(9, 2)
  c.rotate(0.25)
  c.lineWidth = 4
  c.strokeStyle = C.ink
  c.strokeText('7', 0, 1)
  c.fillStyle = C.white
  c.fillText('7', 0, 1)
  c.restore()
}

export function diceIcon(c) {
  const die = (x, y, a, pips) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    box(c, -15, -15, 30, 30, C.white, { stroke: C.ink, line: 3, r: 7 })
    c.fillStyle = C.ink
    for (const [px, py] of pips) {
      circle(c, px * 7.5, py * 7.5, 3)
      c.fill()
    }
    c.restore()
  }
  die(-11, 8, -0.25, [[-1, -1], [0, 0], [1, 1]])
  die(12, -8, 0.2, [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]])
}

export function checkersIcon(c) {
  for (const [dy, fill] of [[10, C.red], [-4, C.blue]]) {
    disc(c, 0, dy, 22, fill, 3)
    circle(c, 0, dy, 13)
    c.strokeStyle = 'rgba(36,33,59,0.35)'
    c.lineWidth = 2
    c.stroke()
  }
}

export function chessIcon(c) {
  disc(c, 0, 0, 27, C.blue, 3.5)
  c.font = '900 34px "Apple Symbols", "Segoe UI Symbol", system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.strokeStyle = C.ink
  c.strokeText('♞\uFE0E', 0, 1)
  c.fillStyle = C.white
  c.fillText('♞\uFE0E', 0, 1)
}

export function fourIcon(c) {
  box(c, -27, -27, 54, 54, '#5B5F97', { stroke: C.ink, line: 3, r: 9 })
  const colors = [[C.red, C.blue, null], [C.blue, C.red, C.blue], [C.red, C.red, C.blue]]
  colors.forEach((row, r) => row.forEach((fill, k) => {
    disc(c, (k - 1) * 16, (r - 1) * 16, 6.5, fill || '#2B2D4F', fill ? 2 : 0, false)
  }))
}

export function seaIcon(c) {
  disc(c, 0, 0, 28, '#4FA9DE', 3.5)
  // A little ship: hull, deck house and a hit marker.
  c.beginPath()
  c.moveTo(-20, 2)
  c.lineTo(20, 2)
  c.lineTo(13, 12)
  c.lineTo(-13, 12)
  c.closePath()
  c.fillStyle = '#B8BFD3'
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 2.5
  c.lineJoin = 'round'
  c.stroke()
  box(c, -7, -8, 14, 10, '#B8BFD3', { stroke: C.ink, line: 2.5, r: 2 })
  disc(c, 12, -10, 6, C.orange, 2, false)
  disc(c, 12, -10, 2.5, C.yellow, 0, false)
}

export function pingPongIcon(c) {
  disc(c, -6, -4, 20, C.red, 3)
  box(c, -4, 12, 8, 18, '#C98A55', { stroke: C.ink, line: 2.5, r: 3 })
  disc(c, 16, -16, 7, '#FFF6E0', 2.5)
}

export function sumoIcon(c) {
  circle(c, 0, 0, 29)
  c.fillStyle = '#F3D9A4'
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 3
  c.stroke()
  blob(c, -10, 6, 13, C.blue)
  blob(c, 10, -6, 13, C.red, { angle: Math.PI })
}

export function snakeIcon(c) {
  const trail = (pts, col) => {
    c.beginPath()
    pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.strokeStyle = C.ink
    c.lineWidth = 11
    c.stroke()
    c.strokeStyle = col
    c.lineWidth = 7
    c.stroke()
    const [x, y] = pts.at(-1)
    disc(c, x, y, 7, col, 2.5, false)
  }
  trail([[-26, 24], [-26, 0], [-6, 0], [-6, -18]], C.blue)
  trail([[26, -24], [26, 8], [8, 8], [8, 22]], C.red)
}

export function tugIcon(c) {
  seg(c, -30, 0, 30, 0, C.ink, 9)
  seg(c, -30, 0, 30, 0, '#E2B873', 5)
  box(c, -6, -7, 12, 14, C.red, { stroke: C.ink, line: 2.5, r: 3 })
  blob(c, -24, 14, 10, C.blue)
  blob(c, 24, 14, 10, C.red)
}

export function quickIcon(c) {
  disc(c, 0, 0, 27, C.ink, 3)
  c.beginPath()
  c.moveTo(4, -20); c.lineTo(-10, 4); c.lineTo(0, 4); c.lineTo(-4, 20); c.lineTo(12, -4); c.lineTo(2, -4); c.closePath()
  c.fillStyle = C.yellow
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 2.5
  c.lineJoin = 'round'
  c.stroke()
}

export function tttIcon(c) {
  box(c, -27, -27, 54, 54, C.white, { stroke: C.ink, line: 3, r: 8 })
  for (const k of [-9, 9]) {
    seg(c, k, -22, k, 22, C.ink, 3)
    seg(c, -22, k, 22, k, C.ink, 3)
  }
  seg(c, -22, -22, -12, -12, C.blue, 4); seg(c, -12, -22, -22, -12, C.blue, 4)
  circle(c, 0, 0, 5); c.strokeStyle = C.red; c.lineWidth = 3.5; c.stroke()
  seg(c, 12, 12, 22, 22, C.blue, 4); seg(c, 22, 12, 12, 22, C.blue, 4)
}

export function reversiIcon(c) {
  box(c, -27, -27, 54, 54, '#3DAA6E', { stroke: C.ink, line: 3, r: 8 })
  ;[[-1, -1, C.red], [1, -1, C.blue], [-1, 1, C.blue], [1, 1, C.red]].forEach(([x, y, col]) => disc(c, x * 12, y * 12, 10, col, 2.5, false))
}

export function pairsIcon(c) {
  for (const [dx, a] of [[-11, -0.2], [11, 0.2]]) {
    c.save()
    c.translate(dx, 0)
    c.rotate(a)
    box(c, -14, -19, 28, 38, C.cream, { stroke: C.ink, line: 3, r: 6 })
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 4 : 9
      c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r)
    }
    c.closePath()
    c.fillStyle = C.yellow
    c.fill()
    c.strokeStyle = C.ink
    c.lineWidth = 2
    c.stroke()
    c.restore()
  }
}

export function dotsIcon(c) {
  box(c, -16, -16, 16, 16, C.blue, { r: 3 })
  seg(c, -16, -16, 0, -16, C.blue, 4); seg(c, -16, -16, -16, 0, C.blue, 4); seg(c, 0, -16, 0, 0, C.red, 4); seg(c, -16, 0, 0, 0, C.blue, 4)
  seg(c, 0, 0, 16, 0, C.red, 4); seg(c, 16, 0, 16, 16, C.red, 4)
  for (const x of [-16, 0, 16]) for (const y of [-16, 0, 16]) disc(c, x, y, 3.5, C.ink, 0, false)
}

export function mancalaIcon(c) {
  box(c, -29, -16, 58, 32, '#B97A4A', { stroke: C.ink, line: 3, r: 16 })
  for (const x of [-13, 0, 13]) for (const y of [-6, 6]) {
    disc(c, x, y, 5, '#7A4B2A', 1.5, false)
    disc(c, x + 1, y - 1, 1.8, x < 0 ? C.yellow : x > 0 ? '#FF9EB8' : '#3FB8C9', 0, false)
  }
}

export function paintIcon(c) {
  disc(c, -8, 6, 18, C.blue, 0, false)
  disc(c, 10, -4, 18, C.red, 0, false)
  disc(c, 18, 16, 6, C.red, 0, false)
  disc(c, -20, -16, 7, C.blue, 0, false)
  blob(c, 0, 2, 15, C.yellow)
}

export function tankIcon(c) {
  seg(c, 0, 0, 22, -20, C.ink, 13)
  seg(c, 0, 0, 22, -20, C.blue, 7)
  box(c, -24, -16, 12, 36, C.ink, { r: 5 })
  box(c, 10, -16, 12, 36, C.ink, { r: 5 })
  box(c, -17, -14, 32, 32, C.green, { stroke: C.ink, line: 3.5, r: 8 })
  disc(c, -1, 2, 11, C.blue, 3, false)
}

export function bombIcon(c) {
  disc(c, -2, 6, 22, '#3B3F5C', 4)
  shine(c, -2, 6, 22)
  seg(c, 12, -12, 20, -22, C.ink, 7)
  seg(c, 12, -12, 20, -22, '#E2B873', 3.5)
  disc(c, 22, -24, 7, C.orange, 2.5, false)
  disc(c, 22, -24, 3, C.yellow, 0, false)
}

export function moleIcon(c) {
  c.beginPath()
  c.ellipse(0, 20, 28, 10, 0, 0, Math.PI * 2)
  c.fillStyle = '#4A3222'
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 3
  c.stroke()
  blob(c, 0, 0, 20, '#B97A4A')
  disc(c, 0, 3, 4, C.pink, 2, false)
}

export function archeryIcon(c) {
  for (const [r, fill] of [[28, C.white], [21, C.red], [14, C.white], [7, C.red]]) disc(c, 0, 0, r, fill, 3, r === 28)
  seg(c, 2, -2, 26, -26, C.ink, 6)
  seg(c, 2, -2, 26, -26, C.yellow, 3)
}

export function millIcon(c) {
  box(c, -27, -27, 54, 54, '#F2C88E', { stroke: C.ink, line: 3, r: 8 })
  for (const r of [20, 10]) box(c, -r, -r, r * 2, r * 2, null, { stroke: C.ink, line: 2.5 })
  for (const [x, y, f] of [[-20, -20, C.blue], [0, -20, C.blue], [20, -20, C.blue], [-10, 10, C.red], [10, 0, C.red]]) disc(c, x, y, 6.5, f, 2.5, false)
}

/** Small line icons for the menu buttons, as SVG. */
export const UI = {
  cup: '<svg viewBox="0 0 24 24"><path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H3c0 4 1.5 5.5 4 6M18 5h3c0 4-1.500 5.500-4 6M12 14v4M8 21h8l-1-3H9z"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><g class="dot"><circle cx="8" cy="8" r="1.700"/><circle cx="16" cy="8" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8" cy="16" r="1.700"/><circle cx="16" cy="16" r="1.700"/></g></svg>',
  hat: '<svg viewBox="0 0 24 24"><path d="M3 18h18M6 18l1-12h10l1 12M6.600 13h10.800"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="3"/><circle cx="9" cy="17" r="3"/></svg>',
}

/** Hats for the flat mascots (head top at y = -50), matching the 3D ones in three-kit.js. */
export function hatSVG(id) {
  const st = `stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"`
  switch (id) {
    case 'bow': return `<g ${st} fill="#FF9EB8"><path d="M0-48 -24-60 -24-36zM0-48 24-60 24-36z"/><circle cy="-48" r="7" fill="${C.red}"/></g>`
    case 'party': return `<g ${st}><path d="M-19-43 0-88 19-43Q0-54-19-43z" fill="${C.yellow}"/><circle cy="-88" r="7" fill="${C.red}"/></g>`
    case 'cap': return `<g ${st} fill="${C.green}"><path d="M-32-36Q-30-76 0-76 30-76 32-36 0-50-32-36z"/><path d="M-34-37Q0-58 34-37 0-44-34-37z" fill="#2A8C54"/><circle cy="-76" r="5" fill="#fff"/></g>`
    case 'ears': return `<g ${st} fill="${C.orange}"><path d="M-42-28-38-68-12-48zM42-28 38-68 12-48z"/></g><path d="M-36-40-34-57-22-48zM36-40 34-57 22-48z" fill="#FF9EB8"/>`
    case 'flower': return `<g ${st} fill="#fff">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(Math.cos(i * Math.PI / 3) * 14).toFixed(1)}" cy="${(-54 + Math.sin(i * Math.PI / 3) * 14).toFixed(1)}" r="9"/>`).join('')}<circle cy="-54" r="8" fill="${C.yellow}"/></g>`
    case 'top': return `<g ${st} fill="#3B3F7A"><path d="M-21-44V-84H21V-44z"/><path d="M-21-58H21V-48H-21z" fill="${C.red}"/><path d="M-38-44H38V-37H-38z"/></g>`
    case 'crown': return `<path d="M-27-42-31-76-13-60 0-82 13-60 31-76 27-42Q0-50-27-42z" fill="${C.yellow}" ${st}/>`
    default: return ''
  }
}

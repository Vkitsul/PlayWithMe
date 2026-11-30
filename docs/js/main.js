// Menu, game host, pause and result screens. Overlays are drawn twice: once for Blue,
// and once upside down for Red across the table.

import { C, PLAYER_COLOR, disc, shine, circle, box, seg, blob } from './draw.js'
import { BLUE, RED, other } from './engine.js'
import { Soccer } from './games/soccer.js'
import { Basketball } from './games/basketball.js'
import { Bowling } from './games/bowling.js'
import { Pool } from './games/pool.js'
import { MiniGolf } from './games/minigolf.js'
import { ColorRush } from './games/colorrush.js'
import { FiveDice } from './games/fivedice.js'
import { Checkers } from './games/checkers.js'
import { Chess } from './games/chess.js'
import { FourInARow } from './games/four.js'
import { SeaBattle } from './games/sea.js'
import { PingPong } from './games/pingpong.js'
import { Sumo } from './games/sumo.js'
import { SnakeDuel } from './games/snake.js'
import { TugOfWar } from './games/tug.js'
import { QuickDraw } from './games/quickdraw.js'
import { TicTacToe } from './games/tictactoe.js'
import { Reversi } from './games/reversi.js'
import { Pairs } from './games/pairs.js'
import { DotsAndBoxes } from './games/dots.js'
import { Mancala } from './games/mancala.js'

/** Action games are played at the same time; the others take turns. */
const SECTIONS = [
  ['Action', [
    { title: 'Soccer', blurb: 'First to 5', tint: C.green, Scene: Soccer, icon: soccerIcon },
    { title: 'Basketball', blurb: 'One court', tint: C.orange, Scene: Basketball, icon: basketballIcon },
    { title: 'Bowling', blurb: '5 frames', tint: C.purple, Scene: Bowling, icon: bowlingIcon },
    { title: 'Mini Golf', blurb: '5 holes', tint: '#7CC242', Scene: MiniGolf, icon: golfIcon },
    { title: 'Ping Pong', blurb: 'First to 7', tint: '#2F7FC0', Scene: PingPong, icon: pingPongIcon },
    { title: 'Sumo', blurb: 'Push them out', tint: '#E0A458', Scene: Sumo, icon: sumoIcon },
    { title: 'Snake Duel', blurb: "Don't crash", tint: '#3B3F7A', Scene: SnakeDuel, icon: snakeIcon },
    { title: 'Tug of War', blurb: 'Tap fast!', tint: '#5DBB63', Scene: TugOfWar, icon: tugIcon },
    { title: 'Quick Draw', blurb: 'Fastest tap', tint: '#E25555', Scene: QuickDraw, icon: quickIcon },
  ]],
  ['Turn by turn', [
    { title: 'Pool', blurb: '8-ball', tint: C.teal, Scene: Pool, icon: poolIcon },
    { title: 'Color Rush', blurb: 'Match colors', tint: '#FF6F91', Scene: ColorRush, icon: cardsIcon },
    { title: 'Five Dice', blurb: '13 rounds', tint: '#3FB8C9', Scene: FiveDice, icon: diceIcon },
    { title: 'Checkers', blurb: 'Italian rules', tint: '#D96C3B', Scene: Checkers, icon: checkersIcon },
    { title: 'Chess', blurb: 'Full rules', tint: '#5B5F97', Scene: Chess, icon: chessIcon },
    { title: 'Four in a Row', blurb: 'Line up four', tint: '#F2A93B', Scene: FourInARow, icon: fourIcon },
    { title: 'Sea Battle', blurb: 'Sink the fleet', tint: '#2F6FB5', Scene: SeaBattle, icon: seaIcon },
    { title: 'Tic-Tac-Toe', blurb: 'First to 3', tint: '#FF8F3A', Scene: TicTacToe, icon: tttIcon },
    { title: 'Reversi', blurb: 'Flip them', tint: '#349A62', Scene: Reversi, icon: reversiIcon },
    { title: 'Pairs', blurb: 'Find matches', tint: '#A86BF0', Scene: Pairs, icon: pairsIcon },
    { title: 'Dots & Boxes', blurb: 'Close boxes', tint: '#3FB8C9', Scene: DotsAndBoxes, icon: dotsIcon },
    { title: 'Mancala', blurb: 'Sow seeds', tint: '#B97A4A', Scene: Mancala, icon: mancalaIcon },
  ]],
]

const $ = s => document.querySelector(s)
const canvas = $('#canvas')
const ctx = canvas.getContext('2d')
const overlay = $('#overlay')
const wins = [0, 0]
let scene = null
let current = null
let paused = false
let view = { scale: 1, ox: 0, oy: 0 }
let last = 0

// MARK: Menu

function blobSVG(color, { mood = 'happy', look = 0 } = {}) {
  const eyes = [-1, 1].map(s => `
    <ellipse cx="${s * 30}" cy="10" rx="8" ry="4.5" fill="rgba(255,158,184,.85)"/>
    <circle cx="${s * 17}" cy="-7" r="13.5" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
    <circle cx="${s * 17 + look * 5.5}" cy="${mood === 'sad' ? -5 : -7}" r="6.5" fill="${C.ink}"/>`).join('')
  const mouth = mood === 'happy' ? 'M-9 9 Q0 18 9 9' : 'M-9 18 Q0 9 9 18'
  return `<svg viewBox="-58 -58 118 120" aria-hidden="true">
    <circle cx="1.5" cy="3.5" r="50" fill="rgba(36,33,59,.3)"/>
    <circle r="50" fill="${color}" stroke="${C.ink}" stroke-width="5.5"/>
    <ellipse cx="-16" cy="-20" rx="17" ry="10" transform="rotate(-30 -16 -20)" fill="rgba(255,255,255,.55)"/>
    ${eyes}
    <path d="${mouth}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`
}

function buildMenu() {
  $('#mascotBlue').innerHTML = blobSVG(C.blue, { look: 1 })
  $('#mascotRed').innerHTML = blobSVG(C.red, { look: -1 })
  for (const [name, games] of SECTIONS) {
    const title = document.createElement('h2')
    title.className = 'section'
    title.textContent = name
    const grid = document.createElement('div')
    grid.className = 'grid'
    $('#sections').append(title, grid)
    games.forEach((g, i) => grid.append(tile(g, i)))
  }
}

/** A menu tile with a little icon drawn in code. */
function tile(g, i) {
  const tile = document.createElement('button')
  tile.className = 'tile'
  tile.style.setProperty('--tint', g.tint)
  tile.style.setProperty('--tilt', i % 2 ? '2deg' : '-2deg')
  const icon = document.createElement('canvas')
  const dpr = devicePixelRatio || 1
  icon.width = icon.height = 64 * dpr
  const ictx = icon.getContext('2d')
  ictx.scale(dpr * 64 / 72, dpr * 64 / 72)
  ictx.translate(36, 36)
  g.icon(ictx)
  tile.append(icon)
  tile.insertAdjacentHTML('beforeend', `<b>${g.title}</b><small>${g.blurb}</small>`)
  tile.addEventListener('click', () => startGame(g))
  return tile
}

function soccerIcon(c) {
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

function basketballIcon(c) {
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

function bowlingIcon(c) {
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

function poolIcon(c) {
  disc(c, 0, 0, 28, '#2A2840', 4)
  disc(c, 0, 0, 13, C.white, 0, false)
  c.font = '900 17px ui-rounded, system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = C.ink
  c.fillText('8', 0, 1)
  shine(c, 0, 0, 28)
}

function golfIcon(c) {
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

function cardsIcon(c) {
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

function diceIcon(c) {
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

function checkersIcon(c) {
  for (const [dy, fill] of [[10, C.red], [-4, C.blue]]) {
    disc(c, 0, dy, 22, fill, 3)
    circle(c, 0, dy, 13)
    c.strokeStyle = 'rgba(36,33,59,0.35)'
    c.lineWidth = 2
    c.stroke()
  }
}

function chessIcon(c) {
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

function fourIcon(c) {
  box(c, -27, -27, 54, 54, '#5B5F97', { stroke: C.ink, line: 3, r: 9 })
  const colors = [[C.red, C.blue, null], [C.blue, C.red, C.blue], [C.red, C.red, C.blue]]
  colors.forEach((row, r) => row.forEach((fill, k) => {
    disc(c, (k - 1) * 16, (r - 1) * 16, 6.5, fill || '#2B2D4F', fill ? 2 : 0, false)
  }))
}

function seaIcon(c) {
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

function pingPongIcon(c) {
  disc(c, -6, -4, 20, C.red, 3)
  box(c, -4, 12, 8, 18, '#C98A55', { stroke: C.ink, line: 2.5, r: 3 })
  disc(c, 16, -16, 7, '#FFF6E0', 2.5)
}

function sumoIcon(c) {
  circle(c, 0, 0, 29)
  c.fillStyle = '#F3D9A4'
  c.fill()
  c.strokeStyle = C.ink
  c.lineWidth = 3
  c.stroke()
  blob(c, -10, 6, 13, C.blue)
  blob(c, 10, -6, 13, C.red, { angle: Math.PI })
}

function snakeIcon(c) {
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

function tugIcon(c) {
  seg(c, -30, 0, 30, 0, C.ink, 9)
  seg(c, -30, 0, 30, 0, '#E2B873', 5)
  box(c, -6, -7, 12, 14, C.red, { stroke: C.ink, line: 2.5, r: 3 })
  blob(c, -24, 14, 10, C.blue)
  blob(c, 24, 14, 10, C.red)
}

function quickIcon(c) {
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

function tttIcon(c) {
  box(c, -27, -27, 54, 54, C.white, { stroke: C.ink, line: 3, r: 8 })
  for (const k of [-9, 9]) {
    seg(c, k, -22, k, 22, C.ink, 3)
    seg(c, -22, k, 22, k, C.ink, 3)
  }
  seg(c, -22, -22, -12, -12, C.blue, 4); seg(c, -12, -22, -22, -12, C.blue, 4)
  circle(c, 0, 0, 5); c.strokeStyle = C.red; c.lineWidth = 3.5; c.stroke()
  seg(c, 12, 12, 22, 22, C.blue, 4); seg(c, 22, 12, 12, 22, C.blue, 4)
}

function reversiIcon(c) {
  box(c, -27, -27, 54, 54, '#3DAA6E', { stroke: C.ink, line: 3, r: 8 })
  ;[[-1, -1, C.red], [1, -1, C.blue], [-1, 1, C.blue], [1, 1, C.red]].forEach(([x, y, col]) => disc(c, x * 12, y * 12, 10, col, 2.5, false))
}

function pairsIcon(c) {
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

function dotsIcon(c) {
  box(c, -16, -16, 16, 16, C.blue, { r: 3 })
  seg(c, -16, -16, 0, -16, C.blue, 4); seg(c, -16, -16, -16, 0, C.blue, 4); seg(c, 0, -16, 0, 0, C.red, 4); seg(c, -16, 0, 0, 0, C.blue, 4)
  seg(c, 0, 0, 16, 0, C.red, 4); seg(c, 16, 0, 16, 16, C.red, 4)
  for (const x of [-16, 0, 16]) for (const y of [-16, 0, 16]) disc(c, x, y, 3.5, C.ink, 0, false)
}

function mancalaIcon(c) {
  box(c, -29, -16, 58, 32, '#B97A4A', { stroke: C.ink, line: 3, r: 16 })
  for (const x of [-13, 0, 13]) for (const y of [-6, 6]) {
    disc(c, x, y, 5, '#7A4B2A', 1.5, false)
    disc(c, x + 1, y - 1, 1.8, x < 0 ? C.yellow : x > 0 ? '#FF9EB8' : '#3FB8C9', 0, false)
  }
}

function showMenu() {
  if (scene) {
    scene.onFinish = null
    scene.dispose()
  }
  scene = null
  overlay.hidden = true
  $('#game').hidden = true
  $('#menu').hidden = false
  $('#winsBlue').textContent = wins[BLUE]
  $('#winsRed').textContent = wins[RED]
}

// MARK: Game host

function insets() {
  const s = getComputedStyle($('#probe'))
  return { top: parseFloat(s.paddingTop) || 0, bottom: parseFloat(s.paddingBottom) || 0 }
}

function startGame(game) {
  current = game
  $('#menu').hidden = true
  $('#game').hidden = false
  overlay.hidden = true
  paused = false
  if (scene) {
    scene.onFinish = null
    scene.dispose()
  }
  scene = new game.Scene()
  scene.start(innerWidth, innerHeight, insets(), devicePixelRatio || 1)
  scene.onFinish = winner => {
    if (winner !== null) wins[winner]++
    showOverlay(pl => `
      <div class="mascot">${blobSVG(PLAYER_COLOR[pl], { mood: winner === other(pl) ? 'sad' : 'happy' })}</div>
      <div class="title">${winner === null ? 'DRAW!' : winner === pl ? 'YOU WIN!' : 'SO CLOSE!'}</div>
      <div class="row"><button class="pill" data-act="rematch">Rematch</button><button class="pill white" data-act="menu">Menu</button></div>`)
  }
  resize()
}

function showOverlay(half) {
  overlay.querySelector('.top').innerHTML = half(RED)
  overlay.querySelector('.bottom').innerHTML = half(BLUE)
  overlay.hidden = false
}

function pause() {
  paused = true
  showOverlay(() => `
    <div class="title">PAUSED</div>
    <div class="row"><button class="pill" data-act="resume">Resume</button><button class="pill white" data-act="menu">Menu</button></div>`)
}

overlay.addEventListener('click', e => {
  const act = e.target.closest('[data-act]')?.dataset.act
  if (act === 'rematch') startGame(current)
  else if (act === 'menu') showMenu()
  else if (act === 'resume') {
    paused = false
    overlay.hidden = true
  }
})
for (const b of document.querySelectorAll('.pause')) b.addEventListener('click', pause)

/** The game keeps the size it started with; if the window changes, it is scaled to fit. */
function resize() {
  const dpr = devicePixelRatio || 1
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
  if (!scene) return
  const s = Math.min(innerWidth / scene.w, innerHeight / scene.h)
  view = { scale: s, ox: (innerWidth - scene.w * s) / 2, oy: (innerHeight - scene.h * s) / 2 }
  // One pause button in each player's bottom-left corner, in the margin outside the field.
  const edge = scene.field.y * s
  const [blue, red] = document.querySelectorAll('.pause')
  blue.style.left = `${view.ox + 14}px`
  blue.style.top = `${view.oy + scene.h * s - edge / 2 - 18}px`
  red.style.left = `${view.ox + scene.w * s - 50}px`
  red.style.top = `${view.oy + edge / 2 - 18}px`
}
addEventListener('resize', resize)

function paint() {
  const dpr = devicePixelRatio || 1
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.ox, dpr * view.oy)
  scene.render(ctx)
}

function loop(t) {
  const dt = Math.min((t - last) / 1000, 1 / 30)
  last = t
  if (scene) {
    if (!paused) scene.frame(dt)
    paint()
  }
  requestAnimationFrame(loop)
}

// Test hook: advances the game from a script, since animation frames stop while the page is hidden.
window.playWithMe = {
  get scene() { return scene },
  step(frames = 1, dt = 1 / 60) {
    for (let i = 0; i < frames && scene; i++) scene.frame(dt)
    if (scene) paint()
  },
}

// MARK: Touch: every finger is tracked on its own, so both players can play at once.

function forward(method) {
  return e => {
    e.preventDefault()
    if (!scene || paused) return
    const x = (e.clientX - view.ox) / view.scale, y = (e.clientY - view.oy) / view.scale
    scene[method](e.pointerId, x, y, e.timeStamp / 1000)
  }
}
canvas.addEventListener('pointerdown', forward('pointerDown'))
canvas.addEventListener('pointermove', forward('pointerMove'))
canvas.addEventListener('pointerup', forward('pointerUp'))
canvas.addEventListener('pointercancel', forward('pointerUp'))
// iOS Safari ignores user-scalable=no; this stops pinch-zoom from hijacking a two-finger game.
document.addEventListener('gesturestart', e => e.preventDefault())

buildMenu()
showMenu()
requestAnimationFrame(loop)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')

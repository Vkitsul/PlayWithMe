// Menu, game host, pause and result screens. Overlays are drawn twice: once for Blue,
// and once upside down for Red across the table.

import { C, PLAYER_COLOR, disc, shine, circle } from './draw.js'
import { BLUE, RED, other } from './engine.js'
import { Soccer } from './games/soccer.js'
import { Basketball } from './games/basketball.js'
import { Bowling } from './games/bowling.js'
import { Pool } from './games/pool.js'

const GAMES = [
  { title: 'Soccer', blurb: 'First to 5 goals', tint: C.green, Scene: Soccer, icon: soccerIcon },
  { title: 'Basketball', blurb: '45 second shootout', tint: C.orange, Scene: Basketball, icon: basketballIcon },
  { title: 'Bowling', blurb: '5 frames, same time', tint: C.purple, Scene: Bowling, icon: bowlingIcon },
  { title: 'Pool', blurb: '8-ball, take turns', tint: C.teal, Scene: Pool, icon: poolIcon },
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
  const grid = $('#grid')
  GAMES.forEach((g, i) => {
    const tile = document.createElement('button')
    tile.className = 'tile'
    tile.style.setProperty('--tint', g.tint)
    tile.style.setProperty('--tilt', i % 2 ? '2deg' : '-2deg')
    const icon = document.createElement('canvas')
    const dpr = devicePixelRatio || 1
    icon.width = icon.height = 72 * dpr
    const ictx = icon.getContext('2d')
    ictx.scale(dpr, dpr)
    ictx.translate(36, 36)
    g.icon(ictx)
    tile.append(icon)
    tile.insertAdjacentHTML('beforeend', `<b>${g.title}</b><small>${g.blurb}</small>`)
    tile.addEventListener('click', () => startGame(g))
    grid.append(tile)
  })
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

function showMenu() {
  if (scene) scene.onFinish = null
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
  if (scene) scene.onFinish = null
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

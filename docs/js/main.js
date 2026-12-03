// Menu, game host, Cup, settings. In-game overlays are drawn twice: once for Blue,
// and once upside down for Red across the table. Games are loaded only when they are opened.

import { C, PLAYER_COLOR } from './draw.js'
import * as icons from './icons.js'
import { UI, blobSVG } from './icons.js'
import { sfx, unlock } from './sound.js'
import { store, save, record, resetStats, HATS, unlocked, nextHat } from './store.js'
import { MOOD } from './ambience.js'
import * as cups from './rules/cup.js'

const BLUE = 0, RED = 1
const other = pl => 1 - pl
const NAMES = ['Blue', 'Red']

/** [title, blurb, tint, file in games/, class, icon]. `cup` marks the quick ones the Cup can pick. */
const game = (title, blurb, tint, file, cls, icon, cup = false) => ({ title, blurb, tint, file, cls, icon, cup })

/** Action games are played at the same time; the others take turns. */
const SECTIONS = [
  ['New', [
    game('Turbo Loop', 'Race 5 laps', '#E8604C', 'loop', 'TurboLoop', icons.loopIcon, true),
    game('Gone Fishing', 'One pond', '#2F9BC9', 'fishing', 'GoneFishing', icons.fishIcon, true),
    game('Drum Duel', 'Keep the beat', '#7A5BD0', 'drums', 'DrumDuel', icons.drumIcon, true),
    game('Maze Race', 'Find the star', '#4FA356', 'maze', 'MazeRace', icons.mazeIcon, true),
    game('Curling', 'Closest wins', '#6FA8D8', 'curling', 'Curling', icons.curlingIcon, true),
    game('Gomoku', 'Five in a line', '#C98A3B', 'gomoku', 'Gomoku', icons.gomokuIcon),
  ]],
  ['Action', [
    game('Paint Party', 'Cover the floor', '#A86BF0', 'paint', 'PaintParty', icons.paintIcon, true),
    game('Tank Duel', 'First to 5', '#5DA84E', 'tanks', 'TankDuel', icons.tankIcon, true),
    game('Hot Bomb', 'Pass it on!', '#E25555', 'bomb', 'HotBomb', icons.bombIcon, true),
    game('Mole Mash', '30 seconds', '#8A6A3B', 'moles', 'MoleMash', icons.moleIcon, true),
    game('Archery', 'Moving targets', '#3FA7C9', 'archery', 'Archery', icons.archeryIcon, true),
    game('Seven Rush', 'Cards, no turns', '#FF6F91', 'rush', 'SevenRush', icons.cardsIcon, true),
    game('Soccer', 'First to 5', C.green, 'soccer', 'Soccer', icons.soccerIcon, true),
    game('Basketball', 'One court', C.orange, 'basketball', 'Basketball', icons.basketballIcon, true),
    game('Bowling', '5 frames', C.purple, 'bowling', 'Bowling', icons.bowlingIcon, true),
    game('Mini Golf', '5 holes', '#7CC242', 'minigolf', 'MiniGolf', icons.golfIcon, true),
    game('Ping Pong', 'First to 7', '#2F7FC0', 'pingpong', 'PingPong', icons.pingPongIcon, true),
    game('Sumo', 'Push them out', '#E0A458', 'sumo', 'Sumo', icons.sumoIcon, true),
    game('Snake Duel', "Don't crash", '#3B3F7A', 'snake', 'SnakeDuel', icons.snakeIcon, true),
    game('Tug of War', 'Tap fast!', '#5DBB63', 'tug', 'TugOfWar', icons.tugIcon, true),
    game('Quick Draw', 'Fastest tap', '#E25555', 'quickdraw', 'QuickDraw', icons.quickIcon, true),
  ]],
  ['Turn by turn', [
    game('Pool', '8-ball', C.teal, 'pool', 'Pool', icons.poolIcon),
    game('Dice Push', 'Roll or stop?', '#3FB8C9', 'push', 'DicePush', icons.diceIcon),
    game('Checkers', 'Italian rules', '#D96C3B', 'checkers', 'Checkers', icons.checkersIcon),
    game('Chess', 'Full rules', '#5B5F97', 'chess', 'Chess', icons.chessIcon),
    game('Four in a Row', 'Line up four', '#F2A93B', 'four', 'FourInARow', icons.fourIcon, true),
    game('Sea Battle', 'Sink the fleet', '#2F6FB5', 'sea', 'SeaBattle', icons.seaIcon),
    game('Tic-Tac-Toe', 'First to 3', '#FF8F3A', 'tictactoe', 'TicTacToe', icons.tttIcon, true),
    game('Mill', "Nine men's morris", '#C98A3B', 'mill', 'Mill', icons.millIcon),
    game('Reversi', 'Flip them', '#349A62', 'reversi', 'Reversi', icons.reversiIcon),
    game('Pairs', 'Find matches', '#A86BF0', 'pairs', 'Pairs', icons.pairsIcon, true),
    game('Dots & Boxes', 'Close boxes', '#3FB8C9', 'dots', 'DotsAndBoxes', icons.dotsIcon),
    game('Mancala', 'Sow seeds', '#B97A4A', 'mancala', 'Mancala', icons.mancalaIcon),
  ]],
]
const ALL = SECTIONS.flatMap(([, games]) => games)

const $ = s => document.querySelector(s)
const canvas = $('#canvas')
const ctx = canvas.getContext('2d')
const overlay = $('#overlay')
const sheet = $('#sheet')
let scene = null
let current = null
let paused = false
let view = { scale: 1, ox: 0, oy: 0 }
let last = 0
let cup = null
/** Grows with every game opened, so a slow download never replaces a newer choice. */
let opening = 0

// MARK: Menu

function buildMenu() {
  for (const [id, icon] of [['cup', UI.cup], ['random', UI.dice], ['hats', UI.hat], ['settings', UI.gear]]) {
    const b = $(`#${id}`)
    b.insertAdjacentHTML('afterbegin', icon)
    b.addEventListener('click', { cup: cupSheet, random: randomGame, hats: hatSheet, settings: settingsSheet }[id])
  }
  let n = 0
  for (const [name, games] of SECTIONS) {
    const title = document.createElement('h2')
    title.className = 'section'
    title.textContent = name
    const grid = document.createElement('div')
    grid.className = 'grid'
    $('#sections').append(title, grid)
    games.forEach((g, i) => grid.append(tile(g, i, n++)))
  }
}

/** A menu tile with a little icon drawn in code. */
function tile(g, i, order) {
  const tile = document.createElement('button')
  tile.className = 'tile'
  tile.style.setProperty('--tint', g.tint)
  tile.style.setProperty('--tilt', i % 2 ? '1.5deg' : '-1.5deg')
  tile.style.setProperty('--in', `${Math.min(order, 12) * 35}ms`)
  const icon = document.createElement('canvas')
  const dpr = devicePixelRatio || 1
  icon.width = icon.height = 64 * dpr
  const ictx = icon.getContext('2d')
  ictx.scale(dpr * 64 / 72, dpr * 64 / 72)
  ictx.translate(36, 36)
  g.icon(ictx)
  tile.append(icon)
  g.iconCanvas = icon
  tile.insertAdjacentHTML('beforeend', `<b>${g.title}</b><small>${g.blurb}</small><i class="score" hidden></i>`)
  tile.addEventListener('click', () => launch(g, tile))
  g.tile = tile
  return tile
}

function refreshMenu() {
  $('#mascotBlue').innerHTML = blobSVG(BLUE, { look: 1 })
  $('#mascotRed').innerHTML = blobSVG(RED, { look: -1 })
  $('#winsBlue').textContent = store.wins[BLUE]
  $('#winsRed').textContent = store.wins[RED]
  for (const g of ALL) {
    const w = store.games[g.title], badge = g.tile.querySelector('.score')
    badge.hidden = !w
    if (w) badge.innerHTML = `<span style="color:${C.blue}">${w[BLUE]}</span>:<span style="color:${C.red}">${w[RED]}</span>`
  }
}

function leaveScene() {
  if (!scene) return
  scene.onFinish = null
  scene.dispose()
  scene = null
}

function showMenu() {
  opening++
  cup = null
  leaveScene()
  overlay.hidden = true
  $('#game').hidden = true
  $('#menu').hidden = false
  refreshMenu()
  keepAwake(false)
}

function randomGame() {
  const pool = ALL.filter(g => g.cup && g !== current)
  launch(pool[Math.floor(Math.random() * pool.length)])
}

// MARK: Sheets over the menu

function openSheet(title, body) {
  sheet.innerHTML = `<div class="card" role="dialog" aria-label="${title}"><h2>${title}</h2>${body}<button class="pill" data-close>Done</button></div>`
  sheet.hidden = false
}

sheet.addEventListener('click', e => {
  if (e.target !== sheet && !e.target.closest('[data-close]')) return
  sheet.hidden = true
  refreshMenu()
})

function message(title, text) { openSheet(title, `<p>${text}</p>`) }

function cupSheet() {
  openSheet('The Cup', `
    <img class="banner" src="img/cup.jpg" alt="">
    <p>Random quick games, one after the other. Draws don't count.</p>
    <div class="choices">${[2, 3, 5].map(n => `<button class="pill white" data-cup="${n}">First to ${n}</button>`).join('')}</div>
    <p class="cups"><span style="color:${C.blue}">${store.cups[BLUE]}</span> cups won <span style="color:${C.red}">${store.cups[RED]}</span></p>`)
  sheet.querySelectorAll('[data-cup]').forEach(b => b.addEventListener('click', () => {
    sheet.hidden = true
    cup = cups.create(+b.dataset.cup, ALL.filter(g => g.cup))
    cupNext()
  }))
}

function hatSheet() {
  const open = new Set(unlocked(store.plays).map(h => h.id)), next = nextHat(store.plays)
  const row = pl => `<div class="hats" style="--c:${PLAYER_COLOR[pl]}">${HATS.map(h => open.has(h.id)
    ? `<button class="hat${store.hats[pl] === h.id ? ' on' : ''}" data-pl="${pl}" data-hat="${h.id}" aria-label="${NAMES[pl]}: ${h.name}" aria-pressed="${store.hats[pl] === h.id}">${blobSVG(pl, { hat: h.id })}</button>`
    : `<span class="hat locked" aria-label="Locked: ${h.name}"><b>${h.at}</b><small>games</small></span>`).join('')}</div>`
  openSheet('Wardrobe', `${row(BLUE)}${row(RED)}<p>${next ? `Next: ${next.name}, after ${next.at - store.plays} more game${next.at - store.plays === 1 ? '' : 's'}` : 'Every hat is yours!'}</p>`)
  sheet.querySelectorAll('[data-hat]').forEach(b => b.addEventListener('click', () => {
    store.hats[+b.dataset.pl] = b.dataset.hat
    save()
    sfx('pop')
    hatSheet()
  }))
}

function settingsSheet() {
  const toggle = (key, name) => `<button class="option" data-toggle="${key}" aria-pressed="${store[key]}"><span>${name}</span><i class="switch${store[key] ? ' on' : ''}"></i></button>`
  const favorite = Object.entries(store.games).filter(([title]) => ALL.some(g => g.title === title)).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1])[0]
  openSheet('Settings', `
    ${toggle('sound', 'Sounds')}${toggle('vibration', 'Vibration')}
    <div class="option"><span>3D quality</span><span class="seg">${[['high', 'High'], ['low', 'Light'], ['off', 'No shadows']].map(([v, n]) => `<button data-shadows="${v}" class="${store.shadows === v ? 'on' : ''}" aria-pressed="${store.shadows === v}">${n}</button>`).join('')}</span></div>
    <p>${store.plays} game${store.plays === 1 ? '' : 's'} played${favorite ? ` · most fought over: ${favorite[0]}` : ''}</p>
    <button class="plain" data-reset>Erase scores</button>`)
  sheet.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    store[b.dataset.toggle] = !store[b.dataset.toggle]
    save()
    settingsSheet()
    sfx('pop')
  }))
  sheet.querySelectorAll('[data-shadows]').forEach(b => b.addEventListener('click', () => {
    store.shadows = b.dataset.shadows
    save()
    settingsSheet()
  }))
  const reset = sheet.querySelector('[data-reset]')
  reset.addEventListener('click', () => {
    if (!reset.dataset.sure) {
      reset.dataset.sure = '1'
      reset.textContent = 'Tap again to erase all scores'
      return
    }
    resetStats(store)
    save()
    settingsSheet()
  })
}

// MARK: Game host

function insets() {
  const s = getComputedStyle($('#probe'))
  return { top: parseFloat(s.paddingTop) || 0, bottom: parseFloat(s.paddingBottom) || 0 }
}

let wiping = false
const pause_ = ms => new Promise(r => setTimeout(r, ms))

/** Opens a game behind a circle of its own color that grows from what was tapped and then opens up again. */
async function launch(g, from = null) {
  if (wiping) return
  wiping = true
  const wipe = $('#wipe'), r = from?.getBoundingClientRect()
  wipe.style.setProperty('--tint', g.tint)
  wipe.style.setProperty('--x', `${r ? r.left + r.width / 2 : innerWidth / 2}px`)
  wipe.style.setProperty('--y', `${r ? r.top + r.height / 2 : innerHeight / 2}px`)
  wipe.replaceChildren(...[0, 1].map(() => {
    const half = document.createElement('div'), icon = document.createElement('canvas')
    icon.width = icon.height = g.iconCanvas.width
    icon.getContext('2d').drawImage(g.iconCanvas, 0, 0)
    const name = document.createElement('b')
    name.textContent = g.title
    half.append(icon, name)
    return half
  }))
  wipe.className = 'in'
  wipe.hidden = false
  await pause_(420)
  try {
    await startGame(g)
  } finally {
    wipe.className = 'out'
    await pause_(360)
    wipe.hidden = true
    wiping = false
  }
}

async function startGame(g) {
  const mine = ++opening
  let Game
  try {
    Game = (await import(`./games/${g.file}.js`))[g.cls]
  } catch {
    if (mine !== opening) return
    showMenu()
    message('Not available', 'This game could not be loaded. Check the connection and try again.')
    return
  }
  if (mine !== opening) return
  current = g
  leaveScene()
  $('#menu').hidden = true
  $('#game').hidden = false
  overlay.hidden = true
  paused = false
  scene = new Game()
  scene.mood = MOOD[g.file]
  scene.start(innerWidth, innerHeight, insets(), devicePixelRatio || 1)
  scene.onFinish = finished
  resize()
  keepAwake(true)
}

function finished(winner) {
  const before = unlocked(store.plays).length
  record(store, current.title, winner)
  const fresh = unlocked(store.plays).slice(before)
  if (cup && cups.result(cup, winner) !== null) store.cups[cup.champion]++
  save()
  const champion = cup?.champion ?? null
  const gift = fresh.length ? `<div class="gift">New hat: ${fresh.map(h => h.name).join(', ')}</div>` : ''
  showOverlay(pl => {
    const w = champion ?? winner, won = w === pl
    const title = champion !== null ? (champion === pl ? 'CUP CHAMPION!' : 'NEXT TIME!') : winner === null ? 'DRAW!' : winner === pl ? 'YOU WIN!' : 'SO CLOSE!'
    const score = cup ? cupScore(pl) : ''
    const buttons = !cup || champion !== null
      ? `<button class="pill" data-act="${cup ? 'newcup' : 'rematch'}">${cup ? 'New cup' : 'Rematch'}</button>${cup ? '' : '<button class="pill mint" data-act="random">Random</button>'}<button class="pill white" data-act="menu">Menu</button>`
      : '<button class="pill" data-act="cupnext">Next game</button>'
    const party = won ? `<div class="rays"></div>${Array.from({ length: 22 }, (_, i) => `<i class="bit" style="--x:${(i * 37) % 100}%;--d:${(i * 0.23) % 2.2}s;--c:${[C.yellow, C.blue, C.red, '#8FE0A8', '#fff'][i % 5]};--r:${(i * 67) % 360}deg"></i>`).join('')}` : ''
    const art = champion === pl ? '<img class="trophy" src="img/cup.jpg" alt="">' : `<div class="mascot${won ? ' dance' : ''}">${blobSVG(pl, { mood: w === other(pl) ? 'sad' : 'happy' })}</div>`
    return `${party}${art}
      <div class="title${title.length > 10 ? ' small' : ''}">${title}</div>${score}${gift}<div class="row">${buttons}</div>`
  })
}

// MARK: Cup

function cupScore(pl) {
  return `<div class="cupscore"><b style="color:${PLAYER_COLOR[pl]}">${cup.score[pl]}</b> : <b style="color:${PLAYER_COLOR[other(pl)]}">${cup.score[other(pl)]}</b><small>first to ${cup.target}</small></div>`
}

/** Announces the next game of the Cup, then starts it on a tap. */
function cupNext() {
  const g = cups.next(cup)
  opening++
  leaveScene()
  current = g
  $('#menu').hidden = true
  $('#game').hidden = false
  showOverlay(pl => `<div class="kicker">Game ${cup.round}</div><div class="title${g.title.length > 10 ? ' small' : ''}">${g.title}</div>${cupScore(pl)}
    <div class="row"><button class="pill" data-act="rematch">Play</button><button class="pill white" data-act="menu">Quit</button></div>`)
}

function showOverlay(half) {
  overlay.querySelector('.top').innerHTML = half(RED)
  overlay.querySelector('.bottom').innerHTML = half(BLUE)
  overlay.hidden = false
}

function pause() {
  if (!scene || paused || !overlay.hidden) return
  paused = true
  const hint = scene.hint
  showOverlay(pl => `
    <div class="title">PAUSED</div>${hint ? `<p class="how">${hint}</p>` : ''}${cup ? cupScore(pl) : ''}
    <div class="row"><button class="pill" data-act="resume">Resume</button>${cup ? '' : '<button class="pill mint" data-act="rematch">Restart</button>'}<button class="pill white" data-act="menu">${cup ? 'Quit' : 'Menu'}</button></div>`)
}

overlay.addEventListener('click', e => {
  const act = e.target.closest('[data-act]')?.dataset.act
  if (!act) return
  sfx('pop')
  if (wiping) return
  if (act === 'rematch') launch(current)
  else if (act === 'random') randomGame()
  else if (act === 'cupnext') cupNext()
  else if (act === 'newcup') {
    cup = cups.create(cup.target, cup.pool)
    cupNext()
  } else if (act === 'menu') showMenu()
  else if (act === 'resume') {
    paused = false
    overlay.hidden = true
  }
})
for (const b of document.querySelectorAll('.pause')) b.addEventListener('click', pause)

// MARK: Phone manners: pause when the app is left, keep the screen on while playing.

let lock = null
async function keepAwake(on) {
  try {
    if (on) lock = await navigator.wakeLock?.request('screen')
    else {
      await lock?.release()
      lock = null
    }
  } catch { /* not allowed right now: the screen just follows the phone's own timer */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
  else if (scene) keepAwake(true)
})
// Audio may only start from a touch, and iOS stops it again after a call or a lock.
document.addEventListener('pointerdown', unlock, { capture: true })
$('#menu').addEventListener('click', e => { if (e.target.closest('button')) sfx('pop') })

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

// Test hook: drives games from a script, since animation frames stop while the page is hidden.
window.playWithMe = {
  get scene() { return scene },
  get cup() { return cup },
  titles: ALL.map(g => g.title),
  store,
  open: async title => {
    await startGame(ALL.find(g => g.title === title))
    return scene
  },
  step(frames = 1, dt = 1 / 60) {
    for (let i = 0; i < frames && scene; i++) scene.frame(dt)
    if (scene) paint()
  },
}

// MARK: Touch: every finger is tracked on its own, so both players can play at once.

function forward(method) {
  return e => {
    e.preventDefault()
    // Fingers lifted during a pause still count, or they would stay pressed after it.
    if (!scene || (paused && method !== 'pointerUp')) return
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

// Dice in 3D, shared by the dice games.

import { C, box, circle } from './draw.js'
import { THREE, toon, outline, paintTexture } from './three-kit.js'

const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}

export function pips(c, n, x, y, size) {
  c.fillStyle = C.ink
  for (const [px, py] of PIPS[n]) {
    circle(c, x + px * size * 0.26, y + py * size * 0.26, size * 0.09)
    c.fill()
  }
}

/**
 * A flat die at the origin of a context turned to its player. `since` is how long ago it was thrown: it comes in from the
 * player's side, bounces twice, spins to a stop and only then shows `v`. `k` tells the dice of one throw apart; `held`
 * is the color of its frame when it is kept.
 */
export function thrownDie(ctx, v, s, { since = 9, k = 0, held = null, idle = '#FFFDF7' } = {}) {
  const u = Math.min(1, since / 0.55), left = 1 - u, high = Math.abs(Math.cos(u * Math.PI * 2.5)) * left * left * s * 1.7, face = u < 0.72 ? 1 + ((Math.floor(since * 22) + k * 2) % 6) : v
  const flat = u > 0.18 && u < 1 ? 1 - Math.max(0, 0.16 - high / s) * left * 1.6 : 1, tilt = v && !held ? Math.sin(k * 7.3 + v * 2.1) * 0.09 : 0
  ctx.save()
  ctx.translate(Math.sin(k * 4.1 + v) * left * s * 0.9, left ** 1.6 * s * 2.6)
  ctx.beginPath()
  ctx.ellipse(0, s * 0.5, s * (0.56 - high / s * 0.1), s * 0.17, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(36,33,59,0.28)'
  ctx.fill()
  ctx.translate(0, -high)
  ctx.rotate(tilt + left ** 1.4 * (k % 2 ? -9 : 9))
  ctx.scale(2 - flat, flat)
  // The side under the top face gives it some thickness.
  box(ctx, -s / 2, -s / 2 + s * 0.02, s, s * 1.08, held ? '#E0A93A' : '#CFC4B0', { stroke: held ?? C.ink, line: held ? 5 : 3.5, r: s * 0.24 })
  box(ctx, -s / 2 + 1.5, -s / 2, s - 3, s * 0.94, held ? '#FFE9A8' : idle, { r: s * 0.22 })
  box(ctx, -s * 0.36, -s * 0.44, s * 0.72, s * 0.07, 'rgba(255,255,255,0.85)', { r: s * 0.035 })
  if (face) pips(ctx, face, 0, -s * 0.02, s * 0.94)
  ctx.restore()
}

/** `n` dice with sides of `size`, added to the view. Faces: +x 2, -x 5, +y 1, -y 6, +z 3, -z 4 (opposites add up to 7). */
export function dice3(v, n, size) {
  const mats = [2, 5, 1, 6, 3, 4].map(k => toon('#FFFFFF', { map: paintTexture(42, 42, c => {
    c.fillStyle = '#FFFDF7'
    c.fillRect(0, 0, 42, 42)
    pips(c, k, 21, 21, 42)
  }) }))
  return Array.from({ length: n }, () => {
    const cube = outline(new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mats), [1.08, 1.08, 1.08])
    cube.castShadow = true
    const g = new THREE.Group()
    g.add(cube)
    g.cube = cube
    return v.add(g)
  })
}

const turn = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z))
/** Rotations that bring each value to the top. */
export const UP = { 1: turn(0, 0), 6: turn(Math.PI, 0), 2: turn(0, Math.PI / 2), 5: turn(0, -Math.PI / 2), 3: turn(-Math.PI / 2, 0), 4: turn(Math.PI / 2, 0) }

/** Tumbling dice: `k` tells them apart. Returns the height to draw the die at. */
export function tumble(die, t, k, size) {
  const a = t * 14 + k * 1.7
  die.cube.quaternion.setFromEuler(new THREE.Euler(a, a * 1.3, a * 0.7))
  return size / 2 + Math.abs(Math.sin(a * 0.8)) * 30
}

/** Lays a die still with `value` on top, turned by `yaw`. */
export function lay(die, value, yaw) {
  die.cube.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(UP[value])
}

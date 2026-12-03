// Dice in 3D, shared by the dice games.

import { C, circle } from './draw.js'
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

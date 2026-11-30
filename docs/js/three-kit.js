// Shared 3D helpers. Games keep their 2D logic and physics; this only draws them in 3D.
// Scene pixels map to 3D as X = x - w/2, Z = y - h/2, with Y pointing up from the floor.

import * as THREE from '../vendor/three/three.module.js'

export { THREE }

let renderer = null

/** One WebGL renderer for every 3D game: browsers limit how many WebGL contexts a page may open. */
export function getRenderer(w, h, dpr) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // Two views share one shadow map, rendered once per frame by the game.
    renderer.shadowMap.autoUpdate = false
  }
  renderer.setPixelRatio(dpr)
  renderer.setSize(w, h, false)
  return renderer
}

let steps = null
/** Cartoon shading: flat colors with three hard light steps instead of smooth, realistic shading. */
export function toon(color, extra = {}) {
  if (!steps) {
    steps = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat)
    steps.minFilter = steps.magFilter = THREE.NearestFilter
    steps.needsUpdate = true
  }
  return new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra })
}

let ink = null
/** Cartoon outline: a slightly bigger copy of the mesh drawn inside out in ink, like the 2D games' outlines. */
export function outline(mesh, grow = [1.08, 1.08, 1.08]) {
  ink ??= new THREE.MeshBasicMaterial({ color: '#24213B', side: THREE.BackSide })
  const hull = new THREE.Mesh(mesh.geometry, ink)
  hull.scale.set(...grow)
  mesh.add(hull)
  return mesh
}

/** Frees the GPU memory of everything in a 3D scene. Shared geometries are simply uploaded again if reused. */
export function disposeScene(scene) {
  scene.traverse(o => {
    o.geometry?.dispose()
    for (const m of [].concat(o.material ?? [])) {
      m.map?.dispose()
      m.dispose()
    }
  })
}

/** A texture painted with the 2D canvas API. */
export function canvasTexture(w, h, paint, tweak = null) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tweak?.(tex)
  return tex
}

/**
 * Renders one camera per half of the screen into the shared canvas: Blue's view in the bottom half,
 * Red's in the top half. Red's camera is rolled 180 degrees, so its view faces the player across the table.
 */
export function renderHalves(gl, scene, cameras, w, h) {
  gl.shadowMap.needsUpdate = true
  gl.setScissorTest(true)
  cameras.forEach((cam, pl) => {
    const y = pl === 0 ? 0 : h / 2
    gl.setViewport(0, y, w, h / 2)
    gl.setScissor(0, y, w, h / 2)
    gl.render(scene, cam)
  })
  gl.setScissorTest(false)
}

/** Where a screen point in `pl`'s half lands on the floor plane at height `y0`, in scene pixels. */
export function pickFloor(camera, pl, x, y, w, h, y0 = 0) {
  const top = pl === 0 ? h / 2 : 0
  const ndc = new THREE.Vector2((x / w) * 2 - 1, -((y - top) / (h / 2)) * 2 + 1)
  const ray = new THREE.Raycaster()
  ray.setFromCamera(ndc, camera)
  const hit = new THREE.Vector3()
  if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y0), hit)) return null
  return { x: hit.x + w / 2, y: hit.z + h / 2 }
}

/**
 * Top-down 3D view for games played on one shared field. The game's own 2D background becomes the floor,
 * and the camera is set so that every floor point lands exactly where it was in 2D: touches and 2D overlays
 * still line up. Only things standing up off the floor get perspective, shading, outlines and shadows.
 */
export class View3D {
  /** `floor: false` keeps the 2D drawing underneath visible and only adds the 3D objects and their shadows. */
  constructor(game, { distance = 900, sky = null, floor: solid = true } = {}) {
    const { w, h } = game
    this.game = game
    this.gl = getRenderer(w, h, game.dpr)
    this.scene = new THREE.Scene()
    if (sky) this.scene.background = new THREE.Color(sky)
    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#9A92E8', 1.5))
    const sun = new THREE.DirectionalLight('#FFFFFF', 2)
    sun.position.set(-140, 600, -220)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -w / 2 - 40, right: w / 2 + 40, top: h / 2 + 40, bottom: -h / 2 - 40, near: 10, far: 1500 })
    sun.shadow.bias = -0.0008
    this.scene.add(sun)
    this.floorMat = solid ? toon('#FFFFFF') : new THREE.ShadowMaterial({ opacity: 0.28 })
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.scene.add(floor)
    if (solid) this.refresh()
    this.camera = new THREE.PerspectiveCamera((2 * Math.atan(h / 2 / distance) * 180) / Math.PI, w / h, 10, distance * 3)
    this.camera.position.set(0, distance, 0)
    this.camera.up.set(0, 0, -1)
    this.camera.lookAt(0, 0, 0)
  }

  /** Re-reads the game's 2D background into the floor (after `paintBackground`). */
  refresh() {
    this.floorMat.map?.dispose()
    const tex = new THREE.CanvasTexture(this.game.bg)
    tex.colorSpace = THREE.SRGBColorSpace
    this.floorMat.map = tex
    this.floorMat.needsUpdate = true
  }

  add(...objects) {
    this.scene.add(...objects)
    return objects[0]
  }

  /** Places an object at a scene-pixel point, `y` above the floor. */
  at(obj, p, y = 0) {
    obj.position.set(p.x - this.game.w / 2, y, p.y - this.game.h / 2)
    return obj
  }

  /** A raised wall from scene point `a` to `b`. */
  wall(color, a, b, thick, height) {
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const g = this.at(block(color, len + thick, height, thick), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    g.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
    return this.add(g)
  }

  /** Draws the 3D view into the game's 2D canvas, covering the background. */
  draw(ctx) {
    const { w, h } = this.game
    this.gl.shadowMap.needsUpdate = true
    this.gl.setClearColor(0x000000, 0)
    this.gl.setViewport(0, 0, w, h)
    this.gl.render(this.scene, this.camera)
    ctx.drawImage(this.gl.domElement, 0, 0, w, h)
  }
}

// MARK: Toy models. Sizes are in scene pixels; every model sits on the floor at y = 0.

const cache = new Map()
const memo = (key, make) => cache.get(key) ?? cache.set(key, make()).get(key)

export function ball(color, r, map = null) {
  const mesh = outline(new THREE.Mesh(memo(`sphere${r}`, () => new THREE.SphereGeometry(r, 28, 18)), toon(color, map ? { map } : {})), [1.1, 1.1, 1.1])
  mesh.castShadow = true
  mesh.position.y = r
  const g = new THREE.Group()
  g.add(mesh)
  g.body = mesh
  return g
}

/** A flat cylinder, like a checker or a hockey puck. */
export function puck(color, r, height, top = null) {
  const mats = top ? [toon(color), toon('#FFFFFF', { map: top }), toon(color)] : toon(color)
  const mesh = outline(new THREE.Mesh(memo(`cyl${r},${height}`, () => new THREE.CylinderGeometry(r, r, height, 32)), mats), [1.08, 1.12, 1.08])
  mesh.castShadow = true
  mesh.position.y = height / 2
  const g = new THREE.Group()
  g.add(mesh)
  g.body = mesh
  return g
}

export function block(color, w, height, d, extra = {}) {
  const mesh = outline(new THREE.Mesh(new THREE.BoxGeometry(w, height, d), toon(color, extra)), [1 + 3 / w, 1 + 3 / height, 1 + 3 / d])
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.position.y = height / 2
  const g = new THREE.Group()
  g.add(mesh)
  g.body = mesh
  return g
}

/**
 * The round mascot in 3D: a ball with a face on top. `facing` turns the face towards its player
 * (0 for Blue, Math.PI for Red); `look(dx, dz)` points the pupils at something.
 */
export function blob(color, r, facing = 0) {
  const g = ball(color, r)
  const face = new THREE.Group()
  face.rotation.y = facing
  g.add(face)
  const white = memo('white', () => new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
  const ink = memo('inkBasic', () => new THREE.MeshBasicMaterial({ color: '#24213B' }))
  const pink = memo('pink', () => new THREE.MeshBasicMaterial({ color: '#FF9EB8' }))
  const at = (x, z) => new THREE.Vector3(x * r, r + Math.sqrt(Math.max(0, 1 - x * x - z * z)) * r, z * r)
  g.pupils = []
  for (const k of [-1, 1]) {
    const eye = new THREE.Mesh(memo(`eye${r}`, () => new THREE.SphereGeometry(r * 0.28, 16, 10)), white)
    eye.scale.y = 0.45
    eye.position.copy(at(k * 0.34, -0.16))
    face.add(eye)
    const pupil = new THREE.Mesh(memo(`pupil${r}`, () => new THREE.SphereGeometry(r * 0.14, 12, 8)), ink)
    pupil.position.y = r * 0.12
    eye.add(pupil)
    g.pupils.push(pupil)
    const cheek = new THREE.Mesh(memo(`cheek${r}`, () => new THREE.SphereGeometry(r * 0.15, 12, 8)), pink)
    cheek.scale.set(1.2, 0.3, 0.7)
    cheek.position.copy(at(k * 0.58, 0.18))
    face.add(cheek)
  }
  const mouth = new THREE.Mesh(memo(`mouth${r}`, () => new THREE.TorusGeometry(r * 0.18, r * 0.045, 6, 14, Math.PI)), ink)
  mouth.rotation.x = Math.PI / 2
  mouth.position.copy(at(0, 0.12))
  face.add(mouth)
  /** A frown instead of a smile. */
  g.sad = sad => {
    mouth.rotation.y = sad ? Math.PI : 0
    mouth.position.copy(at(0, sad ? 0.3 : 0.12))
  }
  g.face = face
  /** Points the pupils along the world direction (dx, dz). */
  g.look = (dx, dz) => {
    const l = Math.hypot(dx, dz) || 1, c = Math.cos(-face.rotation.y), s = Math.sin(-face.rotation.y)
    const lx = (dx * c - dz * s) / l, lz = (dx * s + dz * c) / l
    for (const p of g.pupils) {
      p.position.x = lx * r * 0.12
      p.position.z = lz * r * 0.12
    }
  }
  return g
}

/** Spins a ball's body as it rolls: call the returned function with its scene position every frame. */
export function rolling(g, r) {
  let last = null
  return p => {
    if (last) {
      const dx = p.x - last.x, dz = p.y - last.y, d = Math.hypot(dx, dz)
      if (d > 0.01 && d < 100) g.body.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / d, 0, -dx / d), d / r))
    }
    last = { x: p.x, y: p.y }
  }
}

/** Round spots on a ball (a soccer ball's patches, a bowling ball's holes...). */
export function spots(base, spot, n = 12, size = 0.09) {
  return memo(`spots${base}${spot}${n}`, () => canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    c.fillStyle = spot
    for (let i = 0; i < n; i++) {
      const y = h * (0.15 + 0.7 * ((i * 0.618) % 1)), x = (w * ((i * 0.37 + (i % 2) * 0.5) % 1))
      c.beginPath()
      c.arc(x, y, w * size, 0, Math.PI * 2)
      c.fill()
    }
  }))
}

/**
 * Reusable meshes for games whose pieces come and go (board games, seeds, marks). Each frame:
 * `begin()`, then `put(kind, point)` for every piece to show; meshes not put again are hidden.
 */
export class Pieces {
  constructor(view, make) {
    this.view = view
    this.make = make
    this.free = new Map()
    this.used = []
  }

  begin() {
    for (const [kind, mesh] of this.used) {
      mesh.visible = false
      if (!this.free.has(kind)) this.free.set(kind, [])
      this.free.get(kind).push(mesh)
    }
    this.used = []
  }

  put(kind, p, y = 0, scale = 1) {
    const mesh = this.free.get(kind)?.pop() ?? this.view.add(this.make(kind))
    mesh.visible = true
    mesh.scale.setScalar(scale)
    mesh.rotation.set(0, mesh.userData.yaw ?? 0, 0)
    this.view.at(mesh, p, y)
    this.used.push([kind, mesh])
    return mesh
  }
}

/** A round sticker for the top of a puck: a symbol on a colored disc. */
export function topSticker(fill, text, textColor = '#FFFFFF', font = '900 150px ui-rounded, system-ui, sans-serif') {
  return memo(`sticker${fill}${text}${textColor}`, () => canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = fill
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(255,255,255,0.18)'
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2)
    c.fill()
    c.font = font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 16
    c.lineJoin = 'round'
    c.strokeStyle = '#24213B'
    c.strokeText(text, w / 2, h / 2 + 8)
    c.fillStyle = textColor
    c.fillText(text, w / 2, h / 2 + 8)
  }, tex => {
    // A cylinder's top cap is mapped a quarter turn off from the screen; turn the sticker back.
    tex.center.set(0.5, 0.5)
    tex.rotation = Math.PI / 2
  }))
}

/** A thin card lying flat: `top` faces up, `bottom` faces the table (seen after turning it over around z). */
export function card3(w, h, top, bottom = top, thick = 3) {
  const edge = memo('cardEdge', () => toon('#FFFFFF'))
  const face = map => toon('#FFFFFF', { map })
  const mesh = outline(new THREE.Mesh(new THREE.BoxGeometry(w, thick, h), [edge, edge, face(top), face(bottom), edge, edge]), [1 + 4 / w, 1.6, 1 + 4 / h])
  mesh.castShadow = true
  mesh.position.y = thick / 2
  const g = new THREE.Group()
  g.add(mesh)
  g.body = mesh
  return g
}

/** A texture painted with 2D drawing code made for scene pixels, at `k` times the resolution. */
export function paintTexture(w, h, paint, k = 3) {
  return canvasTexture(Math.round(w * k), Math.round(h * k), c => {
    c.scale(k, k)
    paint(c)
  })
}

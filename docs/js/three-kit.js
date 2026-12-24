// Shared 3D helpers. Games keep their 2D logic and physics; this only draws them in 3D.
// Scene pixels map to 3D as X = x - w/2, Z = y - h/2, with Y pointing up from the floor.

import * as THREE from '../vendor/three/three.module.js'
import { PLAYER_COLOR } from './draw.js'
import { store } from './store.js'

export { THREE }

let renderer = null

/** One WebGL renderer for every 3D game: browsers limit how many WebGL contexts a page may open. */
export function getRenderer(w, h, dpr) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // Two views share one shadow map, rendered once per frame by the game.
    renderer.shadowMap.autoUpdate = false
  }
  renderer.shadowMap.enabled = store.shadows !== 'off'
  // Lighter settings also draw fewer pixels: that is what costs battery on a phone.
  renderer.setPixelRatio(store.shadows === 'high' ? dpr : Math.min(dpr, 2))
  renderer.setSize(w, h, false)
  return renderer
}

export const shadowSize = () => (store.shadows === 'high' ? 2048 : 1024)

let steps = null
/** Cartoon shading: flat colors with a few hard light steps instead of smooth, realistic shading. */
export function toon(color, extra = {}) {
  if (!steps) {
    steps = new THREE.DataTexture(new Uint8Array([128, 180, 228, 255]), 4, 1, THREE.RedFormat)
    steps.minFilter = steps.magFilter = THREE.NearestFilter
    steps.needsUpdate = true
  }
  const m = new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra })
  m.onBeforeCompile = candy
  return m
}

/** A lighter band along the edges that turn away from the camera, so round shapes look like shiny candy. */
function candy(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float turned = 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 );
    outgoingLight += ( diffuseColor.rgb * 0.6 + 0.12 ) * smoothstep( 0.5, 0.56, turned ) * ( 1.0 - smoothstep( 0.86, 0.92, turned ) ) * 0.4;
    #include <opaque_fragment>`)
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
    /** Idle animations of the objects in view (blinking...). */
    this.ticks = []
    this.gl = getRenderer(w, h, game.dpr)
    this.scene = new THREE.Scene()
    if (sky) this.scene.background = new THREE.Color(sky)
    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#8F86EA', 1.45))
    const sun = new THREE.DirectionalLight('#FFF6E4', 2)
    // A cool light from the other side keeps the shaded edges colorful.
    const rim = new THREE.DirectionalLight('#8FB8FF', 0.55)
    rim.position.set(300, 160, 320)
    this.scene.add(rim)
    sun.position.set(-140, 600, -220)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(shadowSize())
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
    for (const o of objects) if (o.tick) this.ticks.push(o.tick)
    return objects[0]
  }

  /** Places an object at a scene-pixel point, `y` above the floor. */
  at(obj, p, y = 0) {
    obj.position.set(p.x - this.game.w / 2, y, p.y - this.game.h / 2)
    // Given a physics body, living things lean into their motion and wobble when hit.
    if (obj.react) obj.react(p, this.game.time, this.game)
    return obj
  }

  /** A raised wall from scene point `a` to `b`. */
  wall(color, a, b, thick, height) {
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const g = this.at(block(color, len + thick, height, thick), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    g.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
    return this.add(g)
  }

  /**
   * A fading trail of `color` behind a fast ball of radius `r`. Call the returned function every frame with the
   * ball's point; a jump (a ball put back in place) starts a new trail.
   */
  trail(color, r, n = 9) {
    const geo = memo('trail', () => new THREE.CircleGeometry(1, 20))
    const dots = Array.from({ length: n }, (_, k) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 * (1 - k / n), depthWrite: false }))
      m.rotation.x = -Math.PI / 2
      m.visible = false
      return this.add(m)
    })
    let past = []
    return (p, y = 0, on = true) => {
      const q = past[0]
      if (q && Math.hypot(p.x - q.x, p.y - q.y) > 90) past = []
      past.unshift({ x: p.x, y: p.y, z: y })
      past.length = Math.min(past.length, n + 1)
      dots.forEach((m, k) => {
        const s = past[k + 1]
        m.visible = on && !!s && Math.hypot(s.x - p.x, s.y - p.y) > r * 0.5
        if (!m.visible) return
        this.at(m, s, s.z + r * 0.5)
        m.scale.setScalar(r * (1 - (k + 1) / (n + 2)))
      })
    }
  }

  /** Draws the 3D view into the game's 2D canvas, covering the background. */
  draw(ctx) {
    const { w, h } = this.game
    for (const tick of this.ticks) tick(this.game.time, this.game)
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
  // A painted highlight, always on the same side even while the ball rolls underneath it.
  const shine = new THREE.Mesh(memo(`shine${r}`, () => new THREE.SphereGeometry(r * 0.24, 12, 8)), memo('shine', () => new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 })))
  shine.scale.set(1.25, 0.3, 0.75)
  shine.position.set(-r * 0.46, r * 1.72, -r * 0.5)
  shine.rotation.set(-0.5, 0.6, 0.5)
  g.add(shine)
  return g
}

/** A flat cylinder with a rounded rim, like a checker or a hockey puck; `top` is a sticker for its face. */
export function puck(color, r, height, top = null) {
  const b = Math.min(height * 0.4, r * 0.16)
  const geo = memo(`puck${r},${height}`, () => new THREE.LatheGeometry([[0, 0], [r - b, 0], [r, b * 0.6], [r, height - b], [r - b * 0.3, height - b * 0.3], [r - b, height], [0, height]]
    .map(([x, y]) => new THREE.Vector2(x, y - height / 2)), 36))
  const mesh = outline(new THREE.Mesh(geo, toon(color)), [1.08, 1.12, 1.08])
  mesh.castShadow = true
  mesh.position.y = height / 2
  if (top) {
    const side = toon(color), cap = new THREE.Mesh(memo(`cap${r - b}`, () => new THREE.CylinderGeometry(r - b, r - b, 0.6, 32)), [side, toon('#FFFFFF', { map: top }), side])
    cap.position.y = height / 2
    mesh.add(cap)
  }
  const g = new THREE.Group()
  g.add(mesh)
  g.body = mesh
  return g
}

/** A box with rounded edges, centered, as `BoxGeometry` would be. */
function softBox(w, height, d) {
  const bevel = Math.min(2.2, w * 0.2, height * 0.3, d * 0.2), hw = w / 2 - bevel, hd = d / 2 - bevel
  const r = Math.min(3.5, hw * 0.6, hd * 0.6)
  const s = new THREE.Shape()
  s.moveTo(-hw + r, -hd)
  s.lineTo(hw - r, -hd)
  s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0)
  s.absarc(hw - r, hd - r, r, 0, Math.PI / 2)
  s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI)
  s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5)
  const geo = new THREE.ExtrudeGeometry(s, { depth: height - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 5 })
  geo.translate(0, 0, bevel - height / 2)
  geo.rotateX(-Math.PI / 2)
  return geo
}

export function block(color, w, height, d, extra = {}) {
  const mesh = outline(new THREE.Mesh(softBox(w, height, d), toon(color, extra)), [1 + 3 / w, 1 + 3 / height, 1 + 3 / d])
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
  // Everything moves inside `inner`, so games stay free to place and scale the blob itself.
  const inner = new THREE.Group()
  inner.add(...g.children)
  g.add(inner)
  const face = new THREE.Group()
  face.rotation.y = facing
  inner.add(face)
  const hands = [-1, 1].map(k => {
    const hand = outline(new THREE.Mesh(memo(`hand${r}`, () => new THREE.SphereGeometry(r * 0.23, 14, 10)), toon(color)), [1.22, 1.22, 1.22])
    hand.castShadow = true
    hand.position.set(k * r * 1.02, r * 0.75, r * 0.1)
    face.add(hand)
    return hand
  })
  const white = memo('white', () => new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
  const ink = memo('inkBasic', () => new THREE.MeshBasicMaterial({ color: '#24213B' }))
  const pink = memo('pink', () => new THREE.MeshBasicMaterial({ color: '#FF9EB8' }))
  const at = (x, z) => new THREE.Vector3(x * r, r + Math.sqrt(Math.max(0, 1 - x * x - z * z)) * r, z * r)
  g.pupils = []
  const eyes = []
  for (const k of [-1, 1]) {
    const eye = new THREE.Mesh(memo(`eye${r}`, () => new THREE.SphereGeometry(r * 0.28, 16, 10)), white)
    eye.scale.y = 0.45
    eye.position.copy(at(k * 0.34, -0.16))
    face.add(eye)
    eyes.push(eye)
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
  // Wide open for a laugh, with a tongue.
  const laugh = new THREE.Group()
  const gape = new THREE.Mesh(memo(`gape${r}`, () => new THREE.SphereGeometry(r * 0.2, 14, 10)), ink)
  gape.scale.set(1.1, 0.3, 0.85)
  const tongue = new THREE.Mesh(memo(`tongue${r}`, () => new THREE.SphereGeometry(r * 0.12, 12, 8)), memo('tongue', () => new THREE.MeshBasicMaterial({ color: '#FF7A8A' })))
  tongue.scale.set(1, 0.3, 0.6)
  tongue.position.set(0, r * 0.06, r * 0.08)
  laugh.add(gape, tongue)
  laugh.position.copy(at(0, 0.22))
  laugh.visible = false
  face.add(laugh)
  /** A frown instead of a smile. */
  g.sad = sad => {
    mouth.rotation.z = sad ? Math.PI : 0
    mouth.position.copy(at(0, sad ? 0.3 : 0.12))
  }
  const owner = PLAYER_COLOR.indexOf(color)
  /** 1 while this blob's player celebrates, -1 while they sulk, 0 otherwise. */
  const feeling = (t, game) => {
    if (owner < 0 || !game) return 0
    if (game.over) return game.won === null ? 0 : game.won === owner ? 1 : -1
    return game.joy && t - game.joy.t < 1.1 ? (game.joy.pl === owner ? 1 : -1) : 0
  }
  let felt = 0
  g.face = face
  const hatId = store.hats[PLAYER_COLOR.indexOf(color)]
  if (hatId && hatId !== 'none') {
    const hat = makeHat(hatId, r)
    // Seen from above, a hat standing upright would hide the eyes: it leans back over the head's edge.
    hat.position.copy(at(0, -0.8))
    hat.rotation.x = -1.15
    face.add(hat)
  }
  // Eyes shut for a moment now and then; each blob has its own rhythm.
  const rhythm = 2.6 + Math.random() * 2
  let lean = { x: 0, z: 0 }, squash = 0
  g.tick = (t, game) => {
    const mood = feeling(t, game)
    if (mood !== felt) {
      felt = mood
      g.sad(mood < 0)
      laugh.visible = mood > 0
      mouth.visible = mood <= 0
    }
    inner.position.y = mood > 0 ? Math.abs(Math.sin(t * 9)) * r * 0.5 : 0
    for (const e of eyes) e.scale.z = t % rhythm < 0.12 ? 0.12 : mood > 0 ? 0.62 : 1
    const breath = Math.sin(t * 2.6 + rhythm * 9) * 0.018
    inner.scale.set(1 + squash * 0.5 - breath, 1 - squash + breath, 1 + squash * 0.5 - breath)
    const pace = Math.min(1, Math.hypot(lean.x, lean.z) * 3)
    hands.forEach((hand, i) => {
      hand.position.z = mood > 0 ? -r * (0.45 + Math.abs(Math.sin(t * 12 + i)) * 0.3) : r * 0.1 + Math.sin(t * 15 + i * Math.PI) * r * 0.3 * pace
    })
  }
  let lastDust = 0
  g.react = (p, t, game) => {
    if (p.vx === undefined) return
    // Little clouds of dust behind a runner.
    if (game?.sparks && t - lastDust > 0.14 && Math.hypot(p.vx, p.vy) > 150) {
      lastDust = t
      game.puff(p.x - p.vx * 0.06, p.y - p.vy * 0.06, 'rgba(255,255,255,0.85)', Math.min(6, r * 0.28), 1)
    }
    const cap = v => Math.max(-0.28, Math.min(0.28, v * 0.0009))
    lean.x += (cap(p.vy) - lean.x) * 0.2
    lean.z += (cap(-p.vx) - lean.z) * 0.2
    inner.rotation.set(lean.x, 0, lean.z)
    const k = t - (p.hitAt ?? -9)
    squash = k < 0.6 ? Math.exp(-7 * k) * Math.cos(26 * k) * 0.28 * (p.hitBy ?? 1) : 0
  }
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

/** A hat for a blob of radius `r`, standing on y = 0. */
export function makeHat(id, r) {
  const g = new THREE.Group()
  const part = (geo, color, x = 0, y = 0, z = 0, grow = [1.1, 1.1, 1.1]) => {
    const m = outline(new THREE.Mesh(geo, toon(color)), grow)
    m.position.set(x * r, y * r, z * r)
    m.castShadow = true
    g.add(m)
    return m
  }
  const sphere = k => new THREE.SphereGeometry(r * k, 14, 10)
  if (id === 'bow') {
    for (const k of [-1, 1]) part(sphere(0.2), '#FF9EB8', k * 0.24, 0.12, 0).scale.set(1.2, 0.8, 0.9)
    part(sphere(0.13), '#FF5A6B', 0, 0.16, 0)
  } else if (id === 'party') {
    part(new THREE.ConeGeometry(r * 0.36, r * 0.85, 18), '#FFC93D', 0, 0.35, 0)
    part(sphere(0.14), '#FF5A6B', 0, 0.8, 0)
  } else if (id === 'cap') {
    part(new THREE.SphereGeometry(r * 0.48, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#37B26C', 0, 0, 0)
    part(new THREE.CylinderGeometry(r * 0.36, r * 0.36, r * 0.07, 18), '#2A8C54', 0, 0.06, 0.4)
    part(sphere(0.09), '#FFFFFF', 0, 0.48, 0)
  } else if (id === 'ears') {
    for (const k of [-1, 1]) {
      part(new THREE.ConeGeometry(r * 0.24, r * 0.5, 4), '#FF8F3A', k * 0.42, 0.18, 0)
      part(new THREE.ConeGeometry(r * 0.12, r * 0.3, 4), '#FF9EB8', k * 0.42, 0.22, 0.1, [1, 1, 1])
    }
  } else if (id === 'flower') {
    for (let i = 0; i < 6; i++) part(sphere(0.15), '#FFFFFF', Math.cos(i * Math.PI / 3) * 0.24, 0.1, Math.sin(i * Math.PI / 3) * 0.24).scale.y = 0.6
    part(sphere(0.15), '#FFC93D', 0, 0.16, 0)
  } else if (id === 'top') {
    part(new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 0.08, 24), '#3B3F7A', 0, 0.04, 0)
    part(new THREE.CylinderGeometry(r * 0.36, r * 0.33, r * 0.6, 24), '#3B3F7A', 0, 0.36, 0)
    part(new THREE.CylinderGeometry(r * 0.35, r * 0.35, r * 0.13, 24), '#FF5A6B', 0, 0.15, 0, [1, 1, 1])
  } else if (id === 'crown') {
    part(new THREE.CylinderGeometry(r * 0.42, r * 0.38, r * 0.24, 20), '#FFC93D', 0, 0.12, 0)
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5
      part(new THREE.ConeGeometry(r * 0.13, r * 0.3, 8), '#FFC93D', Math.cos(a) * 0.34, 0.36, Math.sin(a) * 0.34)
      part(sphere(0.07), '#FF5A6B', Math.cos(a) * 0.34, 0.54, Math.sin(a) * 0.34, [1, 1, 1])
    }
  } else if (id === 'beanie') {
    part(new THREE.SphereGeometry(r * 0.52, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#FF5A6B', 0, 0.05, 0)
    part(new THREE.TorusGeometry(r * 0.48, r * 0.13, 10, 24), '#FFFFFF', 0, 0.06, 0, [1.04, 1.04, 1.2]).rotation.x = Math.PI / 2
    part(sphere(0.17), '#FFFFFF', 0, 0.64, 0)
  } else if (id === 'chef') {
    part(new THREE.CylinderGeometry(r * 0.38, r * 0.36, r * 0.4, 22), '#FFFFFF', 0, 0.2, 0)
    for (let i = 0; i < 5; i++) part(sphere(0.25), '#FFFFFF', Math.cos(i * 1.2566) * 0.24, 0.48, Math.sin(i * 1.2566) * 0.24)
    part(sphere(0.3), '#FFFFFF', 0, 0.58, 0)
  } else if (id === 'wizard') {
    part(new THREE.CylinderGeometry(r * 0.62, r * 0.66, r * 0.09, 24), '#6A3FC9', 0, 0.04, 0)
    part(new THREE.ConeGeometry(r * 0.4, r * 1, 20), '#6A3FC9', 0, 0.55, 0)
    part(new THREE.CylinderGeometry(r * 0.39, r * 0.41, r * 0.12, 20), '#FFC93D', 0, 0.14, 0, [1, 1, 1])
    part(sphere(0.1), '#FFC93D', 0, 1.06, 0)
  } else if (id === 'prop') {
    part(new THREE.SphereGeometry(r * 0.46, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#3E8BFF', 0, 0, 0)
    part(new THREE.CylinderGeometry(r * 0.04, r * 0.04, r * 0.3, 8), '#24213B', 0, 0.56, 0, [1, 1, 1])
    const blades = part(new THREE.BoxGeometry(r * 0.95, r * 0.05, r * 0.2), '#FFC93D', 0, 0.72, 0, [1.06, 1.6, 1.2])
    blades.onBeforeRender = () => { blades.rotation.y = performance.now() / 70 }
    part(sphere(0.1), '#FF5A6B', 0, 0.74, 0)
  } else if (id === 'viking') {
    part(new THREE.SphereGeometry(r * 0.52, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#9AA6C0', 0, 0, 0)
    part(new THREE.TorusGeometry(r * 0.5, r * 0.09, 10, 26), '#FFC93D', 0, 0.04, 0, [1.04, 1.04, 1.2]).rotation.x = Math.PI / 2
    for (const k of [-1, 1]) {
      part(new THREE.ConeGeometry(r * 0.15, r * 0.55, 12), '#FFF3DE', k * 0.66, 0.36, 0).rotation.z = -k * 0.35
      part(sphere(0.16), '#FFF3DE', k * 0.55, 0.12, 0)
    }
  } else if (id === 'pirate') {
    part(new THREE.SphereGeometry(r * 0.46, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#3B3F5C', 0, 0.02, 0)
    part(sphere(0.6), '#3B3F5C', 0, 0.16, 0.1).scale.set(1.15, 0.5, 0.35)
    part(new THREE.TorusGeometry(r * 0.5, r * 0.06, 8, 26), '#FFC93D', 0, 0.03, 0, [1.03, 1.03, 1.2]).rotation.x = Math.PI / 2
    part(sphere(0.15), '#FFFFFF', 0, 0.3, 0.3)
  } else if (id === 'phones') {
    part(new THREE.TorusGeometry(r * 0.95, r * 0.09, 10, 26, Math.PI), '#8A5CE0', 0, -0.72, 0)
    for (const k of [-1, 1]) part(new THREE.CylinderGeometry(r * 0.26, r * 0.26, r * 0.22, 18), '#8A5CE0', k * 0.98, -0.72, 0).rotation.z = Math.PI / 2
  } else if (id === 'cowboy') {
    part(new THREE.CylinderGeometry(r * 0.66, r * 0.7, r * 0.09, 28), '#A9683A', 0, 0.06, 0).scale.x = 1.15
    part(new THREE.CylinderGeometry(r * 0.3, r * 0.4, r * 0.46, 22), '#A9683A', 0, 0.32, 0)
    part(new THREE.CylinderGeometry(r * 0.4, r * 0.42, r * 0.12, 22), '#FF5A6B', 0, 0.16, 0, [1, 1, 1])
    for (const k of [-1, 1]) part(sphere(0.2), '#A9683A', k * 0.13, 0.52, 0).scale.set(0.8, 0.5, 1.2)
  } else if (id === 'fireman') {
    part(new THREE.SphereGeometry(r * 0.48, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#FFC93D', 0, 0.04, 0)
    part(new THREE.CylinderGeometry(r * 0.64, r * 0.66, r * 0.08, 26), '#FFC93D', 0, 0.05, -0.06).scale.z = 1.15
    part(new THREE.BoxGeometry(r * 0.12, r * 0.1, r * 0.8), '#FF8F3A', 0, 0.5, 0)
    part(new THREE.BoxGeometry(r * 0.26, r * 0.3, r * 0.08), '#FF5A6B', 0, 0.3, 0.46)
  } else if (id === 'bee') {
    for (const k of [-1, 1]) {
      part(new THREE.CylinderGeometry(r * 0.035, r * 0.035, r * 0.6, 8), '#24213B', k * 0.26, 0.28, 0, [1, 1, 1]).rotation.z = -k * 0.4
      part(sphere(0.16), '#FFC93D', k * 0.38, 0.58, 0)
    }
  } else if (id === 'halo') {
    part(new THREE.TorusGeometry(r * 0.42, r * 0.07, 10, 28), '#FFE14D', 0, 0.52, 0, [1.05, 1.05, 1.25]).rotation.x = Math.PI / 2
  } else if (id === 'wreath') {
    part(new THREE.TorusGeometry(r * 0.5, r * 0.08, 8, 26), '#37B26C', 0, 0.04, 0, [1.03, 1.03, 1.2]).rotation.x = Math.PI / 2
    for (let i = 0; i < 8; i++) part(sphere(0.15), ['#FF9EB8', '#FFC93D', '#FFFFFF', '#B884DC'][i % 4], Math.cos(i * Math.PI / 4) * 0.5, 0.1, Math.sin(i * Math.PI / 4) * 0.5)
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
    /** Pieces in the air in the last frame and in this one, and when a piece came down on a spot. */
    this.air = []
    this.up = []
    this.down = new Map()
  }

  begin() {
    this.air = this.up
    this.up = []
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
    // A piece that comes down gives a little and springs back.
    const t = this.view.game.time, spot = `${Math.round(p.x)},${Math.round(p.y)}`
    if (y > 1) this.up.push({ kind, x: p.x, y: p.y })
    else if (this.air.some(q => q.kind === kind && Math.hypot(q.x - p.x, q.y - p.y) < 34)) this.down.set(spot, t)
    const u = (t - (this.down.get(spot) ?? -9)) / 0.32
    if (y <= 1 && u >= 0 && u < 1) {
      const give = Math.sin(u * Math.PI * 2) * (1 - u) * 0.38
      mesh.scale.set(scale * (1 + give * 0.5), scale * (1 - give), scale * (1 + give * 0.5))
    }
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

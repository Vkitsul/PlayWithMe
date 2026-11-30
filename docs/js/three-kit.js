// Shared 3D helpers. Games keep their 2D logic and physics; this only draws them in 3D.
// Scene pixels map to 3D as X = x - w/2, Z = y - h/2, with Y pointing up from the floor.

import * as THREE from '../vendor/three/three.module.js'

export { THREE }

let renderer = null

/** One WebGL renderer for every 3D game: browsers limit how many WebGL contexts a page may open. */
export function getRenderer(w, h, dpr) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true })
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

/** A texture painted with the 2D canvas API. */
export function canvasTexture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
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

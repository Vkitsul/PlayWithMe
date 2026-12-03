// Cake Tower: a sliding layer is dropped onto the top one; whatever hangs over is cut off.

export const PERFECT = 5

/** Drops a layer { x, w } (center and width) onto `top`. Returns null for a miss, or { x, w, cut, perfect }. */
export function drop(top, layer, grow = 0) {
  const d = layer.x - top.x
  if (Math.abs(d) >= (top.w + layer.w) / 2) return null
  if (Math.abs(d) <= PERFECT) return { x: top.x, w: Math.min(layer.w, top.w) + grow, cut: null, perfect: true }
  const left = Math.max(top.x - top.w / 2, layer.x - layer.w / 2), right = Math.min(top.x + top.w / 2, layer.x + layer.w / 2)
  const cutW = layer.w - (right - left)
  return { x: (left + right) / 2, w: right - left, cut: { x: d > 0 ? right + cutW / 2 : left - cutW / 2, w: cutW }, perfect: false }
}

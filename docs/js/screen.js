// How much of the screen the game really has. Opened from the Home Screen, an iPhone draws the page under the notch, but
// it does not always say so: the safe areas may be reported as zero, and the window may stop short of the bottom.

/** Screens this tall have a notch or a Dynamic Island; these are the tallest safe areas around them. */
const NOTCHED = 812, TOP = 62, BOTTOM = 34

/**
 * `w` and `h` are the window, `sw` and `sh` the screen, `app` whether an iPhone opened the page from the Home Screen,
 * `top` and `bottom` the safe areas it reports. Returns the size to fill and the safe areas to keep.
 */
export function fit({ w, h, sw, sh, app, top, bottom }) {
  if (!app || w !== sw || h > sh) return { w, h, top, bottom }
  const notch = sh >= NOTCHED
  // A safe area at the top means the page starts at the very top of the screen. A window shorter than the screen still
  // lays out the whole screen, keeping clear of the part it does not show, so the game is centered on the glass.
  if (top > 0) return { w, h: sh, top, bottom: Math.max(bottom, sh - h) || (notch ? BOTTOM : 0) }
  // No safe area where there must be one: stay clear of the notch on both sides.
  return notch ? { w, h, top: TOP, bottom: bottom || BOTTOM } : { w, h, top, bottom }
}

/** The half field every game is drawn for. A game that lays itself out in less says so in heights.js. */
export const WIDE = 378, TALL = 405

/**
 * Real phones leave less room than that (browser bars, notch), so the whole picture shrinks until a half is `tall` again.
 * Returns the scale `k`, the size of the picture in game units and the field in the middle of it.
 */
export function layout(w, h, edge, tall = TALL) {
  const k = Math.min(1, (w - 24) / WIDE, (h - 2 * edge) / 2 / tall), fw = Math.min(w / k - 24, Math.max(WIDE, w - 24))
  return { k, w: w / k, h: h / k, field: { x: (w / k - fw) / 2, y: edge / k, w: fw, h: (h - 2 * edge) / k } }
}

export function measure() {
  const s = getComputedStyle(document.querySelector('#probe'))
  return fit({
    w: innerWidth, h: innerHeight, sw: screen.width, sh: screen.height, app: navigator.standalone === true,
    top: parseFloat(s.paddingTop) || 0, bottom: parseFloat(s.paddingBottom) || 0,
  })
}

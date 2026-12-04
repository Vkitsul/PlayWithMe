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
  // A safe area at the top means the page starts at the very top of the screen. A window shorter than the screen then
  // stops above the bottom edge (iOS draws nothing below it), so the home bar no longer gets in the way.
  if (top > 0) return { w, h, top, bottom: h < sh ? Math.max(0, bottom - (sh - h)) : bottom || (notch ? BOTTOM : 0) }
  // No safe area where there must be one: stay clear of the notch on both sides.
  return notch ? { w, h, top: TOP, bottom: bottom || BOTTOM } : { w, h, top, bottom }
}

export function measure() {
  const s = getComputedStyle(document.querySelector('#probe'))
  return fit({
    w: innerWidth, h: innerHeight, sw: screen.width, sh: screen.height, app: navigator.standalone === true,
    top: parseFloat(s.paddingTop) || 0, bottom: parseFloat(s.paddingBottom) || 0,
  })
}

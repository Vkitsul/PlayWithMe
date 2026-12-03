// Icons and mascots as SVG text, for the menu and the overlays.

import { C, PLAYER_COLOR } from './draw.js'
import { store } from './store.js'

export const UI = {
  cup: '<svg viewBox="0 0 24 24"><path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H3c0 4 1.5 5.5 4 6M18 5h3c0 4-1.500 5.500-4 6M12 14v4M8 21h8l-1-3H9z"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><g class="dot"><circle cx="8" cy="8" r="1.700"/><circle cx="16" cy="8" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8" cy="16" r="1.700"/><circle cx="16" cy="16" r="1.700"/></g></svg>',
  hat: '<svg viewBox="0 0 24 24"><path d="M3 18h18M6 18l1-12h10l1 12M6.600 13h10.800"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="3"/><circle cx="9" cy="17" r="3"/></svg>',
}

/** Hats for the flat mascots (head top at y = -50), matching the 3D ones in three-kit.js. */
export function hatSVG(id) {
  const st = `stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"`
  switch (id) {
    case 'bow': return `<g ${st} fill="#FF9EB8"><path d="M0-48 -24-60 -24-36zM0-48 24-60 24-36z"/><circle cy="-48" r="7" fill="${C.red}"/></g>`
    case 'party': return `<g ${st}><path d="M-19-43 0-88 19-43Q0-54-19-43z" fill="${C.yellow}"/><circle cy="-88" r="7" fill="${C.red}"/></g>`
    case 'cap': return `<g ${st} fill="${C.green}"><path d="M-32-36Q-30-76 0-76 30-76 32-36 0-50-32-36z"/><path d="M-34-37Q0-58 34-37 0-44-34-37z" fill="#2A8C54"/><circle cy="-76" r="5" fill="#fff"/></g>`
    case 'ears': return `<g ${st} fill="${C.orange}"><path d="M-42-28-38-68-12-48zM42-28 38-68 12-48z"/></g><path d="M-36-40-34-57-22-48zM36-40 34-57 22-48z" fill="#FF9EB8"/>`
    case 'flower': return `<g ${st} fill="#fff">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(Math.cos(i * Math.PI / 3) * 14).toFixed(1)}" cy="${(-54 + Math.sin(i * Math.PI / 3) * 14).toFixed(1)}" r="9"/>`).join('')}<circle cy="-54" r="8" fill="${C.yellow}"/></g>`
    case 'top': return `<g ${st} fill="#3B3F7A"><path d="M-21-44V-84H21V-44z"/><path d="M-21-58H21V-48H-21z" fill="${C.red}"/><path d="M-38-44H38V-37H-38z"/></g>`
    case 'crown': return `<path d="M-27-42-31-76-13-60 0-82 13-60 31-76 27-42Q0-50-27-42z" fill="${C.yellow}" ${st}/>`
    case 'beanie': return `<g ${st} fill="${C.red}"><path d="M-36-34Q-34-78 0-78 34-78 36-34 0-48-36-34z"/><path d="M-40-32Q0-56 40-32L36-46Q0-66-36-46z" fill="#fff"/><circle cy="-80" r="10" fill="#fff"/></g>`
    case 'chef': return `<g ${st} fill="#fff"><path d="M-26-42V-62Q-46-66-40-82-32-94-18-88 0-102 18-88 32-94 40-82 46-66 26-62V-42Q0-52-26-42z"/><path d="M-26-54Q0-64 26-54" fill="none"/></g>`
    case 'wizard': return `<g ${st} fill="#6A3FC9"><path d="M-26-44Q-6-60 6-94 12-64 28-44 0-54-26-44z"/><path d="M-44-40Q0-58 44-40 0-30-44-40z"/><path d="M2-72l2.5 5 5.5 1-4 4 1 5.5-5-2.5-5 2.5 1-5.5-4-4 5.5-1z" fill="${C.yellow}" stroke-width="2"/></g>`
    case 'prop': return `<g ${st} fill="${C.blue}"><path d="M-30-38Q-28-70 0-70 28-70 30-38 0-52-30-38z"/><path d="M-10-46Q-8-68 0-70 8-68 10-46 0-50-10-46z" fill="${C.yellow}"/><path d="M0-70V-82" fill="none"/><path d="M0-82Q-16-92-30-84-16-76 0-82 16-92 30-84 16-76 0-82z" fill="${C.red}"/></g>`
    case 'viking': return `<g ${st}><path d="M-30-46Q-56-50-58-84-44-66-26-62zM30-46Q56-50 58-84 44-66 26-62z" fill="#FFF3DE"/><path d="M-36-34Q-34-76 0-76 34-76 36-34 0-52-36-34z" fill="#9AA6C0"/><path d="M-7-48V-76H7V-48z" fill="${C.yellow}"/><path d="M-38-32Q0-54 38-32L35-44Q0-64-35-44z" fill="${C.yellow}"/></g>`
    case 'pirate': return `<g ${st}><path d="M-48-40Q-40-58-24-62-18-88 0-88 18-88 24-62 40-58 48-40 0-60-48-40z" fill="#3B3F5C"/><path d="M-48-40Q0-60 48-40" fill="none" stroke="${C.yellow}" stroke-width="5"/><circle cy="-71" r="8" fill="#fff" stroke-width="3"/><path d="M-12-57 12-61M12-57-12-61" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`
    case 'phones': return `<g ${st}><path d="M-50-8Q-54-64 0-64 54-64 50-8" fill="none" stroke-width="13"/><path d="M-50-8Q-54-64 0-64 54-64 50-8" fill="none" stroke="#8A5CE0" stroke-width="6"/><rect x="-62" y="-22" width="18" height="34" rx="9" fill="#8A5CE0"/><rect x="44" y="-22" width="18" height="34" rx="9" fill="#8A5CE0"/></g>`
    case 'wreath': return `<g ${st}><path d="M-42-28Q0-64 42-28" fill="none" stroke="#37B26C" stroke-width="9"/>${[[-40, -30, '#FF9EB8'], [-21, -44, '#FFC93D'], [0, -50, '#fff'], [21, -44, '#B884DC'], [40, -30, '#FF8F3A']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}"/><circle cx="${x}" cy="${y}" r="3.500" fill="${c === '#FFC93D' ? '#fff' : '#FFC93D'}" stroke-width="2"/>`).join('')}</g>`
    case 'cowboy': return `<g ${st} fill="#A9683A"><path d="M-24-44Q-26-82-10-82 0-74 10-82 26-82 24-44 0-54-24-44z"/><path d="M-24-52Q0-62 24-52V-43Q0-53-24-43z" fill="${C.red}"/><path d="M-58-50Q-40-34 0-46 40-34 58-50 46-26 0-34-46-26-58-50z"/></g>`
    case 'fireman': return `<g ${st} fill="${C.yellow}"><path d="M-32-38Q-32-78 0-78 32-78 32-38 0-52-32-38z"/><path d="M-6-76H6V-48H-6z" fill="#FF8F3A"/><path d="M-11-64H11V-52Q0-40-11-52z" fill="${C.red}"/><path d="M-48-34Q0-60 48-34 40-24 34-32 0-46-34-32-40-24-48-34z"/></g>`
    case 'bee': return `<g ${st} fill="none"><path d="M-14-46Q-16-70-28-78M14-46Q16-70 28-78"/><circle cx="-29" cy="-82" r="9" fill="${C.yellow}"/><circle cx="29" cy="-82" r="9" fill="${C.yellow}"/></g>`
    case 'halo': return `<ellipse cy="-72" rx="30" ry="9" fill="none" stroke="${C.ink}" stroke-width="13"/><ellipse cy="-72" rx="30" ry="9" fill="none" stroke="${C.yellow}" stroke-width="6"/>`
    default: return ''
  }
}

/** The flat mascot of a player, as used in the menu and around the board games. Moods: happy, sad, sleep. */
export function blobSVG(pl, { mood = 'happy', look = 0, hat = store.hats[pl], size = 0 } = {}) {
  const eyes = [-1, 1].map(s => `
    <ellipse cx="${s * 30}" cy="10" rx="8" ry="4.5" fill="rgba(255,158,184,.85)"/>
    ${mood === 'sleep'
      ? `<path d="M${s * 17 - 12} -8q12 11 24 0" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`
      : `<g class="eye"><circle cx="${s * 17}" cy="-7" r="13.5" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
    <circle cx="${s * 17 + look * 5.5}" cy="${mood === 'sad' ? -4 : -7}" r="6.5" fill="${C.ink}"/><circle cx="${s * 17 + look * 5.5 - 2.2}" cy="${mood === 'sad' ? -6.2 : -9.2}" r="2.3" fill="#fff"/></g>`}`).join('')
  const mouth = mood === 'happy' ? 'M-9 9 Q0 18 9 9' : mood === 'sleep' ? 'M-4 14 Q0 17 4 14' : 'M-9 18 Q0 9 9 18'
  const up = mood === 'happy' ? 0 : 12
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 -98 124 156"${size ? ` width="${size}" height="${Math.round(size * 1.258)}"` : ''} aria-hidden="true">
    <ellipse cy="51" rx="40" ry="6" fill="rgba(36,33,59,.25)"/>
    ${[-1, 1].map(s => `<circle cx="${s * 49}" cy="${14 + up}" r="11" fill="${PLAYER_COLOR[pl]}" stroke="${C.ink}" stroke-width="5"/>`).join('')}
    <circle r="50" fill="${PLAYER_COLOR[pl]}" stroke="${C.ink}" stroke-width="5.5"/>
    <path d="M-44 22A50 50 0 0 0 44 22A56 48 0 0 1 -44 22z" fill="rgba(36,33,59,.16)"/>
    <ellipse cx="-16" cy="-22" rx="17" ry="9" transform="rotate(-30 -16 -22)" fill="rgba(255,255,255,.55)"/>
    ${eyes}
    <path d="${mouth}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
    ${hatSVG(hat)}
  </svg>`
}

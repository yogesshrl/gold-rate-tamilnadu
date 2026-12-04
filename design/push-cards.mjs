// Draws the three big-picture images shown in the daily rate notification (rise, fall, no change)
// and writes them to docs/push/, which GitHub Pages serves. Run: node design/push-cards.mjs
// The amount changes daily, so it lives in the notification text; the image carries the mood.
// Everything important sits in the centre because Android crops a square thumbnail from it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../docs/push/', import.meta.url));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const W = 1024;
const H = 512;
mkdirSync(OUT, { recursive: true });

function rays(cx, cy, count, inner, outer, color, opacity) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2;
    const a1 = a0 + Math.PI / count;
    const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    d += `M${p(inner, a0)} L${p(outer, a0)} L${p(outer, a1)} L${p(inner, a1)} Z `;
  }
  return `<path d="${d}" fill="${color}" opacity="${opacity}"/>`;
}

/** Ponnu, drawn exactly as src/components/Mascot.tsx does (100 x 100 units). */
function ponnu(mood) {
  const brows =
    mood === 'down'
      ? `<g stroke="#5A3D00" stroke-width="3" stroke-linecap="round"><path d="M32 36 L42 31"/><path d="M68 36 L58 31"/></g>`
      : '';
  const eyes =
    mood === 'up'
      ? `<g stroke="#3A2800" stroke-width="4" stroke-linecap="round" fill="none"><path d="M32 47 Q38 39 44 47"/><path d="M56 47 Q62 39 68 47"/></g>`
      : `<ellipse cx="38" cy="45" rx="5.5" ry="${mood === 'down' ? 7.5 : 6.5}" fill="#3A2800"/>
         <ellipse cx="62" cy="45" rx="5.5" ry="${mood === 'down' ? 7.5 : 6.5}" fill="#3A2800"/>
         <circle cx="40" cy="42" r="2" fill="#fff"/><circle cx="64" cy="42" r="2" fill="#fff"/>`;
  const mouth =
    mood === 'down'
      ? `<ellipse cx="50" cy="64" rx="6" ry="7" fill="#7A2E00"/>`
      : mood === 'same'
        ? `<path d="M42 62 Q50 67 58 62" stroke="#5A3D00" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
        : `<path d="M37 59 Q50 76 63 59 Z" fill="#7A2E00" stroke="#5A3D00" stroke-width="2" stroke-linejoin="round"/>`;
  return `
    <circle cx="50" cy="52" r="42" fill="#C08C00"/>
    <circle cx="50" cy="48" r="42" fill="#F4B90B"/>
    <circle cx="50" cy="48" r="34" fill="none" stroke="#FFD95A" stroke-width="3"/>
    <path d="M24 30 Q34 16 50 14" stroke="#fff" stroke-opacity="0.7" stroke-width="5" stroke-linecap="round" fill="none"/>
    <ellipse cx="30" cy="56" rx="6" ry="4" fill="#FF8A65" opacity="0.45"/>
    <ellipse cx="70" cy="56" rx="6" ry="4" fill="#FF8A65" opacity="0.45"/>
    ${brows}${eyes}${mouth}`;
}

const sparkle = (x, y, s, color = '#FFE08A') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" fill="${color}"/>`;

/** A chunky round badge with the arrow (or equals sign), overlapping the coin's lower right. */
function badge(mood) {
  const fill = mood === 'up' ? '#1E8E47' : mood === 'down' ? '#FFFFFF' : '#FFF1B0';
  const edge = mood === 'up' ? '#13612F' : mood === 'down' ? '#E7C9C9' : '#D9B85A';
  const ink = mood === 'up' ? '#FFFFFF' : mood === 'down' ? '#C93A3A' : '#7A5A00';
  const glyph =
    mood === 'up'
      ? `<path d="M0 -38 L34 4 L13 4 L13 36 L-13 36 L-13 4 L-34 4 Z" fill="${ink}"/>`
      : mood === 'down'
        ? `<path d="M0 38 L34 -4 L13 -4 L13 -36 L-13 -36 L-13 -4 L-34 -4 Z" fill="${ink}"/>`
        : `<rect x="-30" y="-20" width="60" height="13" rx="6" fill="${ink}"/><rect x="-30" y="7" width="60" height="13" rx="6" fill="${ink}"/>`;
  return `<g transform="translate(608 330)">
    <circle r="66" cy="8" fill="${edge}"/>
    <circle r="66" fill="${fill}" stroke="#FFFFFF" stroke-width="8"/>
    ${glyph}
  </g>`;
}

function card(mood) {
  const glow = mood === 'up' ? '#FFD36B' : mood === 'down' ? '#FFB3B3' : '#FFE9A8';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="bg" cx="50%" cy="45%" r="75%">
        <stop offset="0" stop-color="#D7263D"/><stop offset="0.6" stop-color="#A3122B"/><stop offset="1" stop-color="#5E0817"/>
      </radialGradient>
      <radialGradient id="halo" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    ${rays(W / 2, 250, 32, 120, 900, '#FFD36B', mood === 'down' ? 0.05 : 0.09)}
    <circle cx="${W / 2}" cy="250" r="260" fill="url(#halo)"/>
    <g transform="translate(${W / 2 - 170} ${250 - 175}) scale(3.4)">${ponnu(mood)}</g>
    ${badge(mood)}
    ${mood === 'up' ? sparkle(300, 120, 2.6) + sparkle(740, 110, 2) + sparkle(250, 380, 1.6) + sparkle(800, 400, 2.2) : ''}
    ${mood === 'down' ? sparkle(290, 130, 1.4, '#FFD9D9') + sparkle(760, 120, 1.2, '#FFD9D9') : ''}
    ${mood === 'same' ? sparkle(300, 140, 1.6) + sparkle(740, 130, 1.4) : ''}
  </svg>`;
}

const profile = `${tmpdir()}/push-card-profile`;
for (const mood of ['up', 'down', 'same']) {
  const svgFile = `${tmpdir()}/push-${mood}.svg`;
  const png = `${OUT}${mood}.png`;
  writeFileSync(svgFile, card(mood));
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      `--screenshot=${png}`,
      'file:///' + svgFile.replace(/\\/g, '/'),
    ],
    { stdio: 'ignore' },
  );
  rmSync(svgFile);
}
console.log('Notification images written to', OUT);

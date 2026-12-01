// Generates the app icon concepts and final icon files from vector art.
// Run: node design/icon.mjs
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const ASSETS = fileURLToPath(new URL('../assets/', import.meta.url));
const TAMIL_FONT = 'C:/Windows/Fonts/Nirmala.ttc';
mkdirSync(OUT, { recursive: true });

// ---------- shared pieces ----------

function rays(cx, cy, count, inner, outer, color, opacity) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / count / 2;
    const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    d += `M${p(inner, a0)} L${p(outer, a0)} L${p(outer, a1)} L${p(inner, a1)} Z `;
  }
  return `<path d="${d}" fill="${color}" opacity="${opacity}"/>`;
}

const DEFS = `
  <defs>
    <radialGradient id="kumkum" cx="50%" cy="38%" r="75%">
      <stop offset="0" stop-color="#D7263D"/>
      <stop offset="0.6" stop-color="#A3122B"/>
      <stop offset="1" stop-color="#6E0A1C"/>
    </radialGradient>
    <radialGradient id="saffron" cx="50%" cy="38%" r="75%">
      <stop offset="0" stop-color="#FFF6DD"/>
      <stop offset="1" stop-color="#FFD88A"/>
    </radialGradient>
    <linearGradient id="coin" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#FFE98F"/>
      <stop offset="0.45" stop-color="#F7C12A"/>
      <stop offset="1" stop-color="#D99600"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C98E00"/>
      <stop offset="1" stop-color="#8F5E00"/>
    </linearGradient>
  </defs>`;

/** A gold coin centred at (cx, cy) with radius r. `face` is drawn on top in coin units. */
function coin(cx, cy, r, face = '') {
  const s = r / 170; // artwork below is designed for r = 170
  return `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <ellipse cx="0" cy="178" rx="150" ry="26" fill="#3D0410" opacity="0.35"/>
    <circle cx="0" cy="14" r="170" fill="url(#rim)"/>
    <circle cx="0" cy="0" r="170" fill="url(#coin)"/>
    <circle cx="0" cy="0" r="140" fill="none" stroke="#FFF1A8" stroke-width="9" opacity="0.9"/>
    <path d="M-118 -78 A150 150 0 0 1 -30 -146" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" fill="none" opacity="0.6"/>
    ${face}
  </g>`;
}

// Mascot face in coin units (coin radius 170).
const FACE = `
    <ellipse cx="-78" cy="34" rx="24" ry="15" fill="#FF7A59" opacity="0.5"/>
    <ellipse cx="78" cy="34" rx="24" ry="15" fill="#FF7A59" opacity="0.5"/>
    <ellipse cx="-46" cy="-14" rx="19" ry="24" fill="#3A2400"/>
    <ellipse cx="46" cy="-14" rx="19" ry="24" fill="#3A2400"/>
    <circle cx="-39" cy="-24" r="7" fill="#FFFFFF"/>
    <circle cx="53" cy="-24" r="7" fill="#FFFFFF"/>
    <path d="M-52 34 Q0 98 52 34 Z" fill="#7A2600" stroke="#5A3500" stroke-width="7" stroke-linejoin="round"/>
    <path d="M-30 58 Q0 80 30 58 Q0 72 -30 58 Z" fill="#E2584A"/>`;

// Tamil "த" (tha, for thangam) embossed on the coin, in coin units.
const THA = `
    <text x="4" y="66" text-anchor="middle" font-family="Nirmala UI" font-weight="700" font-size="190" fill="#FFF3B8" opacity="0.9">த</text>
    <text x="0" y="60" text-anchor="middle" font-family="Nirmala UI" font-weight="700" font-size="190" fill="#9A6200">த</text>`;

const RUPEE = `
    <text x="4" y="70" text-anchor="middle" font-family="Nirmala UI" font-weight="700" font-size="200" fill="#FFF3B8" opacity="0.9">₹</text>
    <text x="0" y="64" text-anchor="middle" font-family="Nirmala UI" font-weight="700" font-size="200" fill="#9A6200">₹</text>`;

const sparkle = (x, y, s, color = '#FFE27A') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 L5 -5 L20 0 L5 5 L0 20 L-5 5 L-20 0 L-5 -5 Z" fill="${color}"/>`;

const svg = (body, size = 512) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">${DEFS}${body}</svg>`;

const redBackground = `<rect width="512" height="512" fill="url(#kumkum)"/>${rays(256, 236, 24, 120, 420, '#FFD36B', 0.09)}`;

// ---------- concepts ----------

const concepts = {
  'A-mascot-red': svg(`${redBackground}${coin(256, 250, 172, FACE)}${sparkle(410, 120, 1.6)}${sparkle(104, 392, 1.1)}`),
  'B-tamil-red': svg(`${redBackground}${coin(256, 250, 172, THA)}${sparkle(410, 120, 1.6)}${sparkle(104, 392, 1.1)}`),
  'C-rupee-saffron': svg(
    `<rect width="512" height="512" fill="url(#saffron)"/>${rays(256, 236, 24, 120, 420, '#F7B500', 0.12)}${coin(256, 250, 172, RUPEE)}`,
  ),
};

function render(svgText, width, out) {
  const png = new Resvg(svgText, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: [TAMIL_FONT], loadSystemFonts: false, defaultFontFamily: 'Nirmala UI' },
  })
    .render()
    .asPng();
  writeFileSync(out, png);
  return png;
}

for (const [name, text] of Object.entries(concepts)) {
  writeFileSync(`${OUT}${name}.svg`, text);
  render(text, 512, `${OUT}${name}.png`);
}

// ---------- comparison sheet: our concepts among real competitor icons ----------

const competitors = readFileSync(`${OUT}competitors.png`).toString('base64');
const iconAt = (name, x, y, size) =>
  `<g transform="translate(${x} ${y})"><clipPath id="c-${name}-${x}"><rect width="${size}" height="${size}" rx="${size * 0.22}"/></clipPath>` +
  `<image width="${size}" height="${size}" clip-path="url(#c-${name}-${x})" href="data:image/png;base64,${readFileSync(`${OUT}${name}.png`).toString('base64')}"/></g>`;

// Competitor sheet is 1280x551; cover three slots in the first row with our concepts.
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="551" viewBox="0 0 1280 551">
  <image width="1280" height="551" href="data:image/png;base64,${competitors}"/>
  <rect x="955" y="10" width="300" height="95" fill="#FFFFFF"/>
  ${iconAt('A-mascot-red', 988, 16, 64)}${iconAt('B-tamil-red', 1088, 16, 64)}${iconAt('C-rupee-saffron', 1188, 16, 64)}
  <text x="1020" y="98" font-family="Arial" font-size="12" text-anchor="middle">A</text>
  <text x="1120" y="98" font-family="Arial" font-size="12" text-anchor="middle">B</text>
  <text x="1220" y="98" font-family="Arial" font-size="12" text-anchor="middle">C</text>
</svg>`;
render(sheet, 1280, `${OUT}compare-in-search.png`);

// Small-size check: each concept at 48, 72 and 144 px on a phone-like background.
const sizes = [48, 72, 144];
const strip = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <rect width="900" height="280" fill="#1F1F1F"/><rect y="280" width="900" height="280" fill="#F2F2F2"/>
  ${Object.keys(concepts)
    .map((name, row) =>
      sizes
        .map((s, col) => iconAt(name, 40 + col * 180 + row * 0, 0, 0))
        .join(''),
    )
    .join('')}
</svg>`;
void strip; // replaced below by a clearer grid

let grid = '';
Object.keys(concepts).forEach((name, i) => {
  const x0 = 40 + i * 290;
  sizes.forEach((s, j) => {
    const x = x0 + [0, 60, 145][j];
    grid += iconAt(name, x, 40 + (144 - s) / 2, s) + iconAt(name, x, 320 + (144 - s) / 2, s);
  });
  grid += `<text x="${x0 + 120}" y="230" font-family="Arial" font-size="20" fill="#FFFFFF" text-anchor="middle">${name}</text>`;
});
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520"><rect width="900" height="260" fill="#1F1F1F"/><rect y="260" width="900" height="260" fill="#F2F2F2"/>${grid}</svg>`,
  900,
  `${OUT}small-sizes.png`,
);

// ---------- final assets (concept B) ----------

const SPARKLES = `${sparkle(410, 120, 1.6)}${sparkle(104, 392, 1.1)}`;
const finalIcon = svg(`${redBackground}${coin(256, 250, 172, THA)}${SPARKLES}`);

// Play Store listing icon: 512x512 full square; Play applies the rounded mask itself.
writeFileSync(`${OUT}play-store-icon.svg`, finalIcon);
render(finalIcon, 512, `${OUT}play-store-icon-512.png`);
// Legacy launcher icon used by Expo.
render(finalIcon, 1024, `${ASSETS}icon.png`);

// Adaptive icon layers (1024 canvas = 108dp). Launchers crop to a central circle of 66dp,
// so the coin and sparkles are scaled to sit inside that safe zone.
const SAFE = 0.72;
const fg = `<g transform="translate(256 256) scale(${SAFE}) translate(-256 -256)">${coin(256, 250, 172, THA)}${SPARKLES}</g>`;
render(svg(fg), 1024, `${ASSETS}android-icon-foreground.png`);
render(svg(redBackground), 1024, `${ASSETS}android-icon-background.png`);

// Themed (monochrome) icon: the launcher tints it, so only the shape matters.
const MONO_THA = `<text x="0" y="60" text-anchor="middle" font-family="Nirmala UI" font-weight="700" font-size="190" fill="#FFFFFF">த</text>`;
const mono = `<g transform="translate(256 256) scale(${SAFE}) translate(-256 -256)">
  <g transform="translate(256 250)"><circle r="160" fill="none" stroke="#FFFFFF" stroke-width="26"/>${MONO_THA}</g></g>`;
render(svg(mono), 1024, `${ASSETS}android-icon-monochrome.png`);

// Splash: the coin alone on a transparent background.
render(svg(coin(256, 250, 172, THA)), 1024, `${ASSETS}splash-icon.png`);

console.log('Rendered concepts to', OUT, 'and final icons to', ASSETS);

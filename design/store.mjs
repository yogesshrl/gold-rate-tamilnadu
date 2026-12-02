// Builds the Google Play store graphics (phone screenshots and feature graphic) in Tamil and
// English from raw app captures. Run: node design/store.mjs
// Raw captures are read from ../screenshots/store/raw (outside the repo).
import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const RAW = fileURLToPath(new URL('../../screenshots/store/raw/', import.meta.url));
const OUT = fileURLToPath(new URL('../../screenshots/store/final/', import.meta.url));
const ICON = fileURLToPath(new URL('./out/play-store-icon-512.png', import.meta.url));
const FONT = 'C:/Windows/Fonts/Nirmala.ttc';
mkdirSync(OUT, { recursive: true });

const b64 = (path) => readFileSync(path).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function render(svg, width, out) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'Nirmala UI' },
  })
    .render()
    .asPng();
  writeFileSync(out, png);
}

/**
 * Renders SVG with headless Chrome. resvg does not shape Tamil script correctly (it drops and
 * reorders vowel signs), while Chrome uses HarfBuzz with Windows' Nirmala UI font.
 */
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
function renderChrome(svg, width, height, out) {
  const file = out.replace(/\.png$/, '.svg');
  writeFileSync(file, svg.replace('<svg ', '<svg style="font-family: Nirmala UI, sans-serif" '));
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${tmpdir()}/store-render-profile`,
      `--window-size=${width},${height}`,
      `--screenshot=${out}`,
      'file:///' + file.replace(/\\/g, '/'),
    ],
    { stdio: 'ignore' },
  );
}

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

const DEFS = `<defs>
  <radialGradient id="bg" cx="50%" cy="22%" r="85%">
    <stop offset="0" stop-color="#D7263D"/><stop offset="0.55" stop-color="#A3122B"/><stop offset="1" stop-color="#5E0817"/>
  </radialGradient>
  <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFF1B0"/><stop offset="1" stop-color="#F7C12A"/>
  </linearGradient>
</defs>`;

/** A phone frame showing `shot`, bleeding off the bottom edge of the canvas. */
function phone(shot, x, y, screenW) {
  const screenH = Math.round(screenW * (2400 / 1080));
  const bezel = 22;
  return `
  <g transform="translate(${x} ${y})">
    <rect x="${-bezel + 10}" y="${-bezel + 18}" width="${screenW + bezel * 2}" height="${screenH + bezel * 2}" rx="78" fill="#3A0410" opacity="0.45"/>
    <rect x="${-bezel}" y="${-bezel}" width="${screenW + bezel * 2}" height="${screenH + bezel * 2}" rx="78" fill="#18181B"/>
    <clipPath id="screen"><rect width="${screenW}" height="${screenH}" rx="58"/></clipPath>
    <image width="${screenW}" height="${screenH}" clip-path="url(#screen)" href="data:image/png;base64,${b64(RAW + shot)}"/>
  </g>`;
}

function headline(lines, sub, size) {
  const lineH = size * 1.22;
  const top = 150;
  const text = lines
    .map((l, i) => `<text x="540" y="${top + i * lineH}" text-anchor="middle" font-weight="700" font-family="Nirmala UI" font-size="${size}" fill="url(#goldText)">${esc(l)}</text>`)
    .join('');
  const subY = top + (lines.length - 1) * lineH + size * 0.95;
  return `${text}<text x="540" y="${subY}" text-anchor="middle" font-size="40" fill="#FFE3E6" opacity="0.95">${esc(sub)}</text>`;
}

function screenshotSlide({ lines, sub, shot, size = 84 }) {
  const textBottom = 150 + (lines.length - 1) * size * 1.22 + size * 0.95;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">${DEFS}
    <rect width="1080" height="1920" fill="url(#bg)"/>
    ${rays(540, 420, 28, 160, 1500, '#FFD36B', 0.06)}
    ${headline(lines, sub, size)}
    ${phone(shot, 150, Math.round(textBottom + 90), 780)}
  </svg>`;
}

function summarySlide({ lines, points, tagline, size = 92 }) {
  const coin = `<image x="340" y="560" width="400" height="400" href="data:image/png;base64,${b64(ICON)}" clip-path="url(#iconClip)"/>`;
  const items = points
    .map((p, i) => {
      const y = 1130 + i * 150;
      return `<g><rect x="170" y="${y - 70}" width="740" height="112" rx="56" fill="#FFFFFF" opacity="0.1"/>
        <circle cx="240" cy="${y - 14}" r="26" fill="#F7C12A"/>
        <path d="M228 ${y - 14} l9 9 l17 -18" stroke="#7A0B1E" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <text x="300" y="${y}" font-size="46" font-weight="700" font-family="Nirmala UI" fill="#FFFFFF">${esc(p)}</text></g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">${DEFS}
    <clipPath id="iconClip"><rect x="340" y="560" width="400" height="400" rx="92"/></clipPath>
    <rect width="1080" height="1920" fill="url(#bg)"/>
    ${rays(540, 760, 28, 220, 1500, '#FFD36B', 0.07)}
    ${headline(lines, tagline, size)}
    ${coin}
    ${items}
  </svg>`;
}

const copy = {
  ta: {
    slides: [
      { lines: ['இன்றைய தங்கம் விலை', 'ஒரே பார்வையில்'], sub: '22K · 24K · வெள்ளி · தினமும் புதுப்பிப்பு', shot: 'ta-1-rates.png', size: 66 },
      { lines: ['நகை பில்லை', 'முன்பே கணக்கிடுங்கள்'], sub: 'சேதாரம், செய்கூலி, GST உட்பட', shot: 'ta-2-calc-burst.png', size: 62 },
      { lines: ['விலை ஏறியதா?', 'இறங்கியதா?'], sub: 'நாள்தோறும் விலை வரலாறு', shot: 'ta-4-history.png', size: 74 },
      { lines: ['1 பவுன் விலை?', 'ஒரே தட்டில்!'], sub: 'கிராம் அல்லது பவுன் · உடனே கணக்கு', shot: 'ta-3-calc-top.png', size: 74 },
    ],
    summary: {
      lines: ['தமிழ்நாட்டுக்கான', 'தங்கம் விலை ஆப்'],
      size: 72,
      tagline: 'எளிமையானது · வேகமானது',
      points: ['தமிழ் & English', 'தினமும் புதுப்பிக்கப்படும்', 'முற்றிலும் இலவசம்'],
    },
    feature: { title: ['இன்றைய', 'தங்கம் விலை'], sub: 'தமிழ்நாடு · 22K · 24K · வெள்ளி' },
  },
  en: {
    slides: [
      { lines: ["Today's gold rate", 'at a glance'], sub: '22K · 24K · Silver · Updated daily', shot: 'en-1-rates.png' },
      { lines: ['Know your jewellery', 'bill before you buy'], sub: 'Wastage, making charge and GST included', shot: 'en-2-calc-burst.png', size: 80 },
      { lines: ['Is gold up', 'or down today?'], sub: 'Day-by-day price history', shot: 'en-4-history.png' },
      { lines: ['1 pavan price?', 'Just one tap'], sub: 'Grams or pavan, worked out instantly', shot: 'en-3-calc-top.png' },
    ],
    summary: {
      lines: ['Made for', 'Tamil Nadu'],
      tagline: 'Simple · Fast · Friendly',
      points: ['தமிழ் & English', 'Updated every day', 'Free to use'],
    },
    feature: { title: ['Gold Rate', 'Today'], sub: 'Tamil Nadu · 22K · 24K · Silver' },
  },
};

function featureGraphic({ title, sub }, shot) {
  // 1024 x 500, no transparency. Keep the important content away from the edges.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">${DEFS}
    <clipPath id="fgIcon"><rect x="70" y="150" width="200" height="200" rx="46"/></clipPath>
    <clipPath id="fgScreen"><rect width="300" height="667" rx="34"/></clipPath>
    <rect width="1024" height="500" fill="url(#bg)"/>
    ${rays(170, 250, 24, 120, 900, '#FFD36B', 0.07)}
    <image x="70" y="150" width="200" height="200" href="data:image/png;base64,${b64(ICON)}" clip-path="url(#fgIcon)"/>
    ${title.map((t, i) => `<text x="305" y="${205 + i * 62}" font-size="48" font-weight="700" font-family="Nirmala UI" fill="url(#goldText)">${esc(t)}</text>`).join("")}
    <text x="307" y="318" font-size="26" fill="#FFE3E6">${esc(sub)}</text>
    <g transform="translate(700 40) rotate(-6)">
      <rect x="-14" y="-14" width="328" height="695" rx="46" fill="#18181B"/>
      <image width="300" height="667" clip-path="url(#fgScreen)" href="data:image/png;base64,${b64(RAW + shot)}"/>
    </g>
  </svg>`;
}

for (const [lang, c] of Object.entries(copy)) {
  c.slides.forEach((slide, i) => renderChrome(screenshotSlide(slide), 1080, 1920, `${OUT}${lang}-screenshot-${i + 1}.png`));
  renderChrome(summarySlide(c.summary), 1080, 1920, `${OUT}${lang}-screenshot-5.png`);
  renderChrome(featureGraphic(c.feature, `${lang}-1-rates.png`), 1024, 500, `${OUT}${lang}-feature-graphic.png`);
}

// Contact sheet so all ten screenshots can be reviewed at once.
const thumbs = ['ta', 'en']
  .flatMap((lang, row) =>
    [1, 2, 3, 4, 5].map(
      (n, col) =>
        `<image x="${30 + col * 300}" y="${30 + row * 560}" width="270" height="480" href="data:image/png;base64,${b64(`${OUT}${lang}-screenshot-${n}.png`)}"/>`,
    ),
  )
  .join('');
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1530" height="1120"><rect width="1530" height="1120" fill="#F2F2F2"/>${thumbs}</svg>`,
  1530,
  `${OUT}overview.png`,
);
console.log('Store graphics written to', OUT);

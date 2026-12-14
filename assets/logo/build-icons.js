// Builds Fastr's icon SVGs (plate clock logo) and renders them to PNG with headless Edge/Chrome.
// Usage: node assets/logo/build-icons.js "<path to msedge.exe or chrome.exe>"
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const GREEN = '#1F8A70';
const AMBER = '#F2A541';
const MINT = '#DDF1EA';
const WHITE = '#FFFFFF';

// The mark in a 100-unit box, centred on (50, 50): plate with a 16:8 dial, fork on the left.
function mark({ mono = false } = {}) {
  const fg = mono ? WHITE : GREEN;
  const plate = mono
    ? `<circle cx="57" cy="50" r="26" fill="none" stroke="${WHITE}" stroke-width="4"/>`
    : `<circle cx="57" cy="50" r="28" fill="${WHITE}"/>`;
  const eat = mono ? '' : `<path d="M57 50 L40.55 59.5 A19 19 0 0 1 57 31 Z" fill="${AMBER}"/>`;
  return `${plate}
  <path d="M57 50 L57 31 A19 19 0 1 1 40.55 59.5 Z" fill="${fg}"/>${eat}
  <rect x="15" y="25" width="2.6" height="13" rx="1.3" fill="${fg}"/>
  <rect x="19.2" y="25" width="2.6" height="13" rx="1.3" fill="${fg}"/>
  <rect x="23.4" y="25" width="2.6" height="13" rx="1.3" fill="${fg}"/>
  <rect x="15" y="35" width="11" height="6" rx="3" fill="${fg}"/>
  <rect x="18.7" y="38" width="3.6" height="35" rx="1.8" fill="${fg}"/>`;
}

// scale: how much of the canvas the 100-unit box covers (1 = edge to edge).
function svg(size, { background = null, rounded = false, scale = 1, mono = false } = {}) {
  const bg = background
    ? `<rect width="100" height="100" ${rounded ? 'rx="22"' : ''} fill="${background}"/>`
    : '';
  const t = (1 - scale) * 50;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  ${bg}
  <g transform="translate(${t} ${t}) scale(${scale})">
  ${mark({ mono })}
  </g>
</svg>
`;
}

const outputs = {
  // iOS / default icon: full square, no transparency, the OS rounds the corners.
  'icon.png': svg(1024, { background: MINT }),
  // Android adaptive icon: the mark must sit in the centre 66% safe circle.
  'android-icon-foreground.png': svg(1024, { scale: 0.74 }),
  'android-icon-background.png': svg(1024, { background: MINT, scale: 0 }).replace(/<g[\s\S]*<\/g>/, ''),
  'android-icon-monochrome.png': svg(1024, { scale: 0.74, mono: true }),
  // Splash: transparent, shown on the mint splash background.
  'splash-icon.png': svg(1024, { scale: 0.9 }),
  'favicon.png': svg(48, { background: MINT, rounded: true }),
};

const here = __dirname;
const assets = path.join(here, '..');
fs.writeFileSync(path.join(here, 'fastr-logo.svg'), svg(512, { background: MINT, rounded: true }));

const browser = process.argv[2];
if (!browser) throw new Error('Pass the path to msedge.exe or chrome.exe');
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fastr-icons-'));
for (const [name, content] of Object.entries(outputs)) {
  const size = Number(content.match(/width="(\d+)"/)[1]);
  const html = path.join(tmp, name + '.html');
  fs.writeFileSync(html, `<html><body style="margin:0;background:transparent">${content}</body></html>`);
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${size},${size}`,
    `--screenshot=${path.join(assets, name)}`, 'file:///' + html.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });
  console.log('wrote', name, size + 'x' + size);
}
fs.rmSync(tmp, { recursive: true, force: true });

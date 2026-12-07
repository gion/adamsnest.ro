// Renders the PNG / ICO favicon set from public/favicon.svg.
// Usage: node tools/favicon/render.cjs   (needs playwright + ImageMagick `convert`)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const pub = path.join(__dirname, '../../public');
const svg = fs.readFileSync(path.join(pub, 'favicon.svg'), 'utf8');
// Full-bleed square (iOS / Android round the corners themselves).
const square = svg.replace(/rx="[\d.]+"/, 'rx="0"');
// Maskable: content shrunk into the 80% safe zone.
const maskable = square.replace(/(<rect[^>]*\/>)(.*)<\/svg>/s, '$1<g transform="translate(6.4 6.4) scale(0.8)">$2</g></svg>');

const jobs = [
  ['favicon-16.png', svg, 16],
  ['favicon-32.png', svg, 32],
  ['apple-touch-icon.png', square, 180],
  ['icon-192.png', square, 192],
  ['icon-512.png', square, 512],
  ['icon-maskable-512.png', maskable, 512],
];

(async () => {
  const browser = await chromium.launch();
  for (const [name, src, size] of jobs) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${src}`);
    await page.screenshot({ path: path.join(pub, name), omitBackground: true });
    await page.close();
  }
  await browser.close();
  execFileSync('convert', ['favicon-16.png', 'favicon-32.png', 'favicon.ico'], { cwd: pub });
  for (const f of ['favicon-16.png', 'favicon-32.png']) fs.unlinkSync(path.join(pub, f));
})();

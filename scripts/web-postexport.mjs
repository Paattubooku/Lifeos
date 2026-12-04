// After `expo export -p web`: make the website installable as a home-screen
// app (web manifest, Apple touch icon, theme colour, full-screen on iPhone).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const BG = '#0A0F1C';

copyFileSync('assets/icon.png', join(dist, 'icon.png'));

const manifest = {
  name: 'Life',
  short_name: 'Life',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: BG,
  theme_color: BG,
  icons: [{ src: '/icon.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' }],
};
writeFileSync(join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

const head = [
  '<link rel="manifest" href="/manifest.webmanifest" />',
  '<link rel="apple-touch-icon" href="/icon.png" />',
  `<meta name="theme-color" content="${BG}" />`,
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '<meta name="apple-mobile-web-app-title" content="Life" />',
  // iOS home-screen apps with a see-through status bar report a page height
  // that is short by the status bar, leaving a strip under the tab bar. There
  // the app always covers the whole screen, so size it to the screen instead.
  `<style id="life-standalone">html, body, #root { height: var(--app-h, 100%); }</style>`,
  `<script>(function () {
      if (!window.navigator.standalone) return;
      var fit = function () {
        var land = window.matchMedia('(orientation: landscape)').matches;
        var a = window.screen.width, b = window.screen.height;
        var h = land ? Math.min(a, b) : Math.max(a, b);
        document.documentElement.style.setProperty('--app-h', h + 'px');
      };
      fit();
      window.addEventListener('resize', fit);
      window.addEventListener('orientationchange', fit);
    })();</script>`,
].join('\n    ');

const file = join(dist, 'index.html');
let html = readFileSync(file, 'utf8');
if (!html.includes('manifest.webmanifest')) {
  html = html
    // Safe areas on notched iPhones; no zoom-in when a text box is tapped.
    .replace(
      /<meta name="viewport"[^>]*>/,
      '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />',
    )
    .replace('</head>', `    ${head}\n  </head>`);
  writeFileSync(file, html);
}
console.log('web-postexport: manifest + icons added to', dist);

// Renders every graphic in tools/graphics.json to img/<slug>-1600x900.jpg and img/<slug>-1080x1920.jpg.
// Usage: node tools/render-graphics.js [slug ...]   (no slug = only graphics whose files are missing)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
(async () => {
  const want = process.argv.slice(2);
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'graphics.json'), 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, 'graphic.html'));
  for (const o of list) {
    for (const [W, H] of [[1600, 900], [1080, 1920]]) {
      const out = path.join(root, 'img', `${o.slug}-${W}x${H}.jpg`);
      if (want.length ? !want.includes(o.slug) : fs.existsSync(out)) continue;
      const data = await page.evaluate(([o, W, H]) => window.render(o, W, H), [o, W, H]);
      fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
      console.log('wrote', path.relative(root, out));
    }
  }
  await browser.close();
})();

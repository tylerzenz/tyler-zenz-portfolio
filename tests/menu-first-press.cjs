// Run against a local static build with Playwright available on the Node module path.
// BASE_URL, BROWSER (chromium or webkit), and CHROMIUM_EXECUTABLE are optional.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const linkedIn = 'https://www.linkedin.com/in/tyler-zenz-profile/';

async function singleTap(page, link) {
  const box = await link.boundingBox();
  assert(box, 'Link must already be visible');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  assert(await link.evaluate((el, point) => el.contains(document.elementFromPoint(...point)), [x, y]));
  // One physical-coordinate tap. No locator retry, forced click or fallback visit.
  await page.touchscreen.tap(x, y);
}

async function run() {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
  const failures = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url === linkedIn) return route.fulfill({ contentType: 'text/html', body: '<h1>LinkedIn destination intercepted</h1>' });
      return url.startsWith(base + '/') ? route.continue() : route.abort();
    });
    const cases = [
      ['/', '/experience/', 'Experience'],
      ['/projects/', '/experience/', 'Experience'],
      ['/', '/about/', 'About me'],
      ['/', linkedIn, 'LinkedIn destination intercepted']
    ];
    for (const expanded of [true, false]) {
      for (const [start, dest, heading] of cases) {
        const page = await context.newPage();
        try {
          await page.goto(base + start);
          await page.locator('#menu-toggle').tap();
          if (expanded) {
            await page.locator('.project-disclosure summary').tap();
            assert.equal(await page.locator('#nav-projects a:visible').count(), 10);
          }
          const link = page.locator('#nav-links > a[href="' + dest + '"]');
          await singleTap(page, link);
          await page.waitForURL(new URL(dest, base).href, { timeout: 2500 });
          assert.equal(await page.locator('h1').innerText(), heading);
        } catch (error) {
          failures.push({ start, dest, expanded, actual: page.url(), error: error.message });
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  assert.deepEqual(failures, []);
  console.log('All eight independent first-tap journeys passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });

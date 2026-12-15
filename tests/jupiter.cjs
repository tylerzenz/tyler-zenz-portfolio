// Run against a local static build with the same Playwright setup as cansat.cjs.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const path = '/projects/jupiter-trajectories/';
const routes = {
  venus: ['launch','venus','earth-1','earth-2','arrival'],
  earth: ['launch','burn','earth','arrival'],
  direct: ['launch','arrival'],
};
const link = (route,stop = 'launch') => base + path + (route === 'venus' ? '' : route + '/') +
  (stop === 'launch' ? '' : '?stop=' + stop) + '#routes';

async function checkStep(page, route, stop) {
  const i = routes[route].indexOf(stop);
  const where = page.locator('#detail-' + route);
  assert(await where.isVisible());
  assert.equal(await page.locator('.choice input:checked').inputValue(),route);
  assert.equal(await where.locator('.stops input:checked').inputValue(),stop);
  assert.equal(await where.locator('.note:visible').getAttribute('id'), route + '-' + stop);
  assert.equal(await where.locator('.stop.active').getAttribute('data-stop-marker'),String(i));
  assert.equal(await where.locator('.traveled[stroke-dashoffset="0"]').count(),i);
  assert.equal(await where.locator('.passed').count(),i);
  assert.equal(page.url(),link(route,stop));
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function visitRoutes(page, mobile) {
  const press = target => mobile ? target.tap() : target.click();
  for (const [route,stops] of Object.entries(routes)) {
    await page.goto(base + '/#featured-jupiter');
    const home = page.locator('[data-jupiter-link="' + route + '"]');
    const diagram = await home.locator('.transfer').first().getAttribute('d');
    await home.evaluate(a => a.scrollIntoView({block:'center'}));
    const y = await page.evaluate(() => scrollY);
    await press(home);
    await page.waitForURL(link(route));
    await page.locator('.workbench.ready').waitFor();
    const here = page.locator('#detail-' + route);
    assert.equal(await here.locator('.route-line').getAttribute('d'),diagram);
    const rect = await here.locator('.controls').boundingBox();
    assert(rect.y + rect.height <= page.viewportSize().height);
    assert.equal(await here.locator('.traveled').count(),stops.length-1);
    await checkStep(page, route, 'launch');
    for (const [i,stop] of stops.entries()) {
      const label = here.locator('.stops label').nth(i);
      const box = await label.boundingBox();
      assert(box.width >= 44 && box.height >= 44);
      await press(label);
      await checkStep(page,route,stop);
      assert.deepEqual(await here.locator('.controls').boundingBox(),rect);
    }
    assert.equal(await here.locator('.play span').textContent(),'Replay route');
    await press(here.locator('.expand'));
    assert(await page.locator('dialog[open]').isVisible());
    const original = await here.locator('.thumbnail').getAttribute('href');
    assert.equal(await page.locator('#full-size').getAttribute('href'),base + original);
    await press(page.locator('#close-figure'));
    await page.goBack();
    await page.waitForURL(base + '/#featured-jupiter');
    await page.waitForFunction(y => Math.abs(scrollY - y) < 3,y);
  }
}

// The cover opens the case study at the top. A first Play must show both
// the route and Pause, including in a small landscape viewport.
async function fromCover(page, mobile) {
  const press = target => mobile ? target.tap() : target.click();
  await page.goto(base + '/#featured-jupiter');
  const cover = page.locator('[data-jupiter-cover-link]');
  await cover.locator('img').evaluate(img => img.decode());
  await press(cover);
  await page.waitForURL(base + path);
  await page.locator('.workbench.ready').waitFor();
  assert.equal(await page.evaluate(() => scrollY),0);
  const play = page.locator('#detail-venus .play');
  await press(play);
  assert.equal(await page.locator('#detail-venus .hint').textContent(),'Next · Venus');
  for (const part of ['.route-map svg','.controls']) {
    const rect = await page.locator('#detail-venus ' + part).boundingBox();
    assert(rect.y >= -1 && rect.y + rect.height <= page.viewportSize().height + 1,
      part + ' is cut off after pressing Play');
  }
  const y = await page.evaluate(() => scrollY);
  await page.waitForTimeout(250);
  await press(play);
  assert.equal(await page.evaluate(() => scrollY),y);
  await page.goto(base + path + '#flyby');
  await press(page.locator('#flyby .locate'));
  await page.waitForURL(link('earth','earth'));
  await checkStep(page,'earth','earth');
}

async function navigation(page) {
  await page.goto(link('venus'));
  await page.locator('.choice input:checked').focus();
  await page.keyboard.press('ArrowLeft');
  await checkStep(page,'earth','launch');
  await page.keyboard.press('Tab');
  assert(await page.locator('#detail-earth .play:focus-visible').count());
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await checkStep(page,'earth','burn');
  await page.keyboard.press('ArrowRight');
  await checkStep(page,'earth','earth');
  await page.evaluate(() => {
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
      async writeText(s) { window.copied = s; },
    }});
  });
  await page.locator('.copy-view').click();
  assert.equal(await page.evaluate(() => window.copied),link('earth','earth'));
  await page.reload();
  await checkStep(page,'earth','earth');
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.locator('.copy-view').click();
  assert.equal(await page.locator('.manual-copy input').inputValue(),link('earth','earth'));
  await page.keyboard.press('Escape');
  assert(await page.locator('.manual-copy').isHidden());
  assert(await page.locator('.copy-view:focus').count());
  await page.goto(link('venus','earth-2'));
  await checkStep(page,'venus','earth-2');
  await page.goto(link('direct','earth-2'));
  assert.equal(await page.locator('#detail-direct .current-stop').getAttribute('id'),'direct-launch');
  await page.locator('#flyby input:checked').focus();
  assert.deepEqual(await page.locator('#frame-sun .magnitude').allTextContents(),['34.22 km/s','39.25 km/s']);
  const tip = () => page.locator('#flyby .relative').evaluate(el => el.getCTM().e);
  const initial = await tip();
  await page.keyboard.press('ArrowRight');
  assert(await page.locator('#frame-sun').isHidden());
  assert(await page.locator('#frame-earth').isVisible());
  const lengths = await page.locator('#flyby .relative line').evaluateAll(lines => lines.map(el => el.getTotalLength()));
  assert.equal(lengths.length,2);
  assert(Math.abs(lengths[0]-lengths[1]) < .002);
  await page.locator('#flyby .relative').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  assert(await tip() < initial);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('ArrowLeft');
  assert(await page.locator('#frame-sun').isVisible());
  assert.equal(await tip(),initial);
  assert.equal(await page.locator('#flyby .plots').evaluate(el => el.getAnimations({subtree:true}).length),0);
  await page.emulateMedia({reducedMotion:'no-preference'});
}

async function playback(page) {
  await page.goto(link('venus'));
  const play = page.locator('#detail-venus .play');
  const marker = page.locator('#detail-venus .craft');
  await play.click();
  await page.waitForTimeout(250);
  assert.equal(await play.innerText(),'Pause route');
  assert.equal(await marker.getAttribute('opacity'),'1');
  await play.click();
  const frozen = await marker.getAttribute('transform');
  assert(frozen);
  await page.waitForTimeout(150);
  assert.equal(await marker.getAttribute('transform'),frozen);
  await play.click();
  await page.waitForURL(link('venus','venus'));
  await page.locator('#detail-venus .stops label').nth(3).click();
  await checkStep(page,'venus','earth-2');
  await play.click();
  await page.waitForURL(link('venus','arrival'));
  await checkStep(page,'venus','arrival');
  await play.click();
  await page.waitForTimeout(100);
  await page.emulateMedia({reducedMotion:'reduce'});
  // Chromium dispatches media-query changes on the next rendering update.
  await page.waitForFunction(() => document.querySelector('#detail-venus .play span').textContent === 'Play route');
  await checkStep(page,'venus','launch');
  assert.equal(await marker.getAttribute('opacity'),'0');
  await play.click();
  await page.waitForTimeout(450);
  assert.equal(await marker.getAttribute('opacity'),'0');
  await page.waitForURL(link('venus','venus'));
  await checkStep(page,'venus','venus');
  await page.locator('.choice').first().click();
  assert.equal(await page.locator('#detail-venus .play.playing').count(),0);
  await checkStep(page,'direct','launch');
  await page.locator('#detail-direct .play').click();
  await page.locator('#detail-direct .expand').click();
  assert(await page.locator('dialog[open]').isVisible());
  assert.equal(await page.locator('#detail-direct .play.playing').count(),0);
}

async function run() {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
  const errors = [];
  try {
    for (const [width,height] of [[1280,720],[390,844],[320,670],[844,390],[568,320]]) {
      const mobile = width < 900;
      const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      page.setDefaultTimeout(6500);
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.abort());
      await fromCover(page,mobile);
      if (height >= 670) await visitRoutes(page,mobile);
      if (!mobile) {
        await navigation(page);
        await playback(page);
      }
      await page.close();
      console.log('Passed Jupiter explorer at',width);
    }
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await plain.goto(link('earth'));
    assert.equal(await plain.locator('.play:visible').count(),0);
    assert.equal(await plain.locator('.note:visible').count(),4);
    await plain.locator('.choice').last().click();
    assert.equal(await plain.locator('.note:visible').count(),5);
    assert.equal(await plain.locator('.view-link:visible').getAttribute('href'),path+'#routes');
    await plain.locator('#flyby label').last().click();
    assert(await plain.locator('#frame-earth').isVisible());
    assert.deepEqual(errors,[]);
    console.log('Passed keyboard, sharing, playback, reduced motion, Back and no JavaScript');
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });

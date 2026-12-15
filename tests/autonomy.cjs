// Run with Playwright available on the Node path against a static build.
// BASE_URL, CHROMIUM_EXECUTABLE and BROWSER work as in menu-first-press.cjs.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const route = '/projects/autonomy-simulator/';
const sample = require('../src/data/autonomy-results.json');

async function test(browser, width, height, reducedMotion, javaScriptEnabled = true) {
  const touch = width <= 760;
  const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch, reducedMotion, javaScriptEnabled});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
  const click = selector => touch ? page.tap(selector) : page.click(selector);
  const value = selector => page.locator(selector).textContent();
  const position = async vehicle => page.locator('.projection:not([hidden]) [data-'+vehicle+']').getAttribute('transform');
  const fit = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.goto(base+route);
  await fit();
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
  assert(await page.locator('[data-map=oblique]').isVisible());
  assert.equal(await page.locator('#nav-projects a').count(),10);
  assert.equal(await page.locator('.sim-links a').last().getAttribute('href'),'https://github.com/tylerzenz/autonomy-simulator-cpp');
  if (!javaScriptEnabled) {
    assert.equal(await page.locator('.autonomy button:visible,.autonomy input:visible').count(),0);
    assert.match(await value('.finish-times'), /15.66/);
    assert.match(await value('.replay-note'), /waypoint 3/);
    assert.equal(await value('[data-fixed]'),'0.857 m');
    assert(await page.locator('.original a').first().isVisible());
    await page.goto(base+'/');
    assert.equal(await page.locator('.sim-feature').getAttribute('href'),route+'?t=15.66');
    assert.match(await page.locator('.sim-feature svg').getAttribute('aria-label'),/15\.66 seconds/);
    const markers=await page.locator('.sim-feature .vehicle').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('transform')));
    await fit();
    await click('.sim-feature');
    assert.match(await value('.replay-note'),/15\.66 s/);
    assert.deepEqual([await position('ideal'),await position('limited')],markers);
    await page.close();
    return;
  }
  assert.equal(await value('[data-current]'),'0.00');
  assert(await page.locator('[data-now]').isVisible());
  assert.equal(await value('[data-map=oblique] .caption'),'peak at 27.64 s');
  assert.equal(await page.locator('.projection:visible [data-limited] circle').first().isVisible(),false);
  if (width === 390 || width === 1280) {
    const lastJump = await page.locator('[data-frame="3273"]').boundingBox();
    assert(lastJump.y + lastJump.height <= height,'All three jumps should fit on the opening screen');
  }
  assert.equal(await position('limited'),await position('ideal'));
  const idealStart = await position('ideal');
  await click('[data-play]');
  await page.waitForFunction(()=>Number(document.querySelector('[data-current]').textContent)>.65);
  await click('[data-play]');
  const held = await value('[data-current]');
  await page.waitForTimeout(120);
  assert.equal(await value('[data-current]'),held);
  assert.notEqual(await position('ideal'),idealStart);
  assert.notEqual(await position('limited'),await position('ideal'));
  await click('[data-reset]');
  assert.equal(await value('[data-current]'),'0.00');
  await click('[data-frame="1566"]');
  assert.deepEqual(await page.locator('[data-state]').allTextContents(),['Finished','To waypoint 3']);
  assert.equal(await value('[data-track-error]'),'1.05 m');
  assert.equal(new URL(page.url()).search,'?t=15.66');
  assert(await page.locator('.projection:visible [data-limited] circle').first().isVisible());
  const trail = await page.locator('.projection:visible [data-tail]').last().getAttribute('d');
  assert.equal(Boolean(trail),reducedMotion !== 'reduce');
  const stopped = await position('ideal');
  await click('[data-frame="2764"]');
  assert.equal(await position('ideal'),stopped);
  assert.equal(await value('[data-track-error]'),'3.50 m');
  assert.equal(new URL(page.url()).search,'?t=27.64');
  const peak = await position('limited');
  await click('[data-view=top]');
  assert.notEqual(await position('limited'),peak);
  assert.equal(await value('[data-current]'),'27.64');
  await click('[data-view=oblique]');
  assert.equal(await position('limited'),peak);
  await page.reload();
  assert.equal(await position('limited'),peak);
  await click('[data-frame="3273"]');
  assert.equal(await value('[data-current]'),'32.73');
  assert.deepEqual(await page.locator('[data-state]').allTextContents(),['Finished','Finished']);
  assert.equal(await value('[data-track-error]'),'Finished');
  assert.equal(await page.locator('[data-now]').isVisible(),false);
  assert.equal((await value('[data-play] span')).trim(),'Replay');
  const slider=page.locator('#replay-time');
  await slider.press('Home');
  await slider.press('ArrowRight');
  assert.equal(await value('[data-current]'),'0.01');
  assert(await page.locator('[data-now]').isVisible());
  await slider.press('End');
  await slider.press('ArrowLeft');
  assert.equal(await value('[data-current]'),'32.72');
  await click('[data-play]');
  await page.waitForFunction(()=>document.querySelector('[data-current]').textContent==='32.73');
  const graph = page.locator('.track-wrap .time-chart');
  await graph.scrollIntoViewIfNeeded();
  const box=await graph.boundingBox();
  const point=[box.x+box.width*.5,box.y+box.height*.5];
  if(touch) await page.touchscreen.tap(...point); else await page.mouse.click(...point);
  assert(Math.abs(Number(await value('[data-current]')) - 16.365)<.19);
  await fit();
  const outage=page.locator('#outage-time');
  await outage.press('Home');
  assert.equal(await value('[data-fix-time]'),'21.0 s');
  assert.equal(await value('[data-fixed]'),sample.fixed[0].toFixed(3)+' m');
  await outage.press('End');
  assert.equal(await value('[data-fix-time]'),'31.0 s');
  await click('[data-outage-peak]');
  assert.equal(await value('[data-fix-time]'),'28.9 s');
  assert.equal(await value('[data-fixed]'),'0.857 m');
  assert.equal(await value('[data-kalman]'),'0.154 m');
  await outage.press('ArrowRight');
  assert.equal(await value('[data-fix-time]'),'29.0 s');
  assert.equal(await value('[data-kalman]'),sample.kalman[80].toFixed(3)+' m');
  await click('a.expand');
  assert(await page.locator('dialog').isVisible());
  const original=await page.locator('#full-size').getAttribute('href');
  assert(original.endsWith('/figures/autonomy/mission-loop.svg'));
  assert.equal((await page.request.get(new URL(original,base).href)).status(),200);
  await page.keyboard.press('Escape');
  assert(await page.locator('a.expand').evaluate(el=>document.activeElement===el));
  if(touch){
    await page.evaluate(()=>scrollTo(0,0));
    await click('#menu-toggle');
    await click('.project-disclosure summary');
    await click('#nav-projects a[href="/projects/autonomy-simulator/"]');
    await page.waitForURL(base+route);
  }
  for (const path of ['/','/projects/']) {
    const home = path === '/';
    await page.goto(base+path);
    await fit();
    const feature=page.locator('.sim-feature');
    await feature.evaluate(el=>el.scrollIntoView({block:'center'}));
    const preview = await feature.locator('.vehicle').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('transform')));
    assert.equal(await feature.getAttribute('href'),route+(home?'?t=15.66':''));
    if (home) {
      assert.match(await feature.innerText(),/Open replay at 15\.66 s/);
      assert.doesNotMatch(await feature.innerText(),/peak error/i);
    }
    if (home && !touch) {
      await page.locator('.phase-link').last().evaluate(el=>el.focus({preventScroll:true}));
      await page.keyboard.press('Tab');
      assert(await feature.evaluate(el=>el.matches(':focus-visible')));
    }
    if (home) {
      const active = await feature.locator('.highlight').evaluateAll(paths =>
        paths.filter(path=>getComputedStyle(path).animationName!=='none').length);
      assert.equal(active,touch || reducedMotion==='reduce' ? 0 : 2);
    }
    const y=await page.evaluate(()=>scrollY);
    if (home && !touch) await page.keyboard.press('Enter');
    else await click('.sim-feature');
    await page.waitForURL(base+route+(home?'?t=15.66':''));
    assert.equal(await value('[data-current]'),home?'15.66':'0.00');
    if (home) {
      assert.equal(await value('[data-play] span'),'Resume');
      assert.equal(await page.locator('[data-frame="1566"]').getAttribute('aria-current'),'true');
      assert.deepEqual([await position('ideal'),await position('limited')],preview);
    }
    await click(home?'[data-frame="2764"]':'[data-frame="1566"]');
    await page.goBack();
    await page.waitForURL(base+path);
    await page.waitForFunction(y=>Math.abs(scrollY-y)<4,y);
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const engine=process.env.BROWSER==='webkit'?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{});
  try {
    for(const [width,height,motion,js] of [[1280,720,'no-preference',true],[390,844,'no-preference',true],[320,680,'reduce',true],[1024,768,'reduce',true],[390,844,'no-preference',false]]){
      await test(browser,width,height,motion,js);
      console.log('Passed',width,height,motion,js?'JS':'static');
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

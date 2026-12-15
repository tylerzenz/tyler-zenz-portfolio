// Run against a static build with the same Playwright setup as autonomy.cjs.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const route = '/projects/lunar-cubesat/';
const phases = [
  ['imaging', 0, 'camera', 'Lunar center', '+b₁'],
  ['relay', 2500, 'antenna', 'Gateway', '−b₁'],
  ['recharge', 5000, 'panel-plus', 'Sun', '+b₂'],
];

async function checkPlots(page, time, start) {
  const plots = await page.locator('#mission .axes').evaluateAll(axes => axes.map(axis => {
    const bounds = axis.querySelector('svg').getBoundingClientRect();
    const band = axis.querySelector('[data-interval]');
    const interval = band.getBoundingClientRect();
    return {
      x: bounds.left, width: bounds.width,
      marker: axis.querySelector('[data-marker]').getBoundingClientRect().left,
      from: band.hidden ? null : interval.left, to: interval.right
    };
  }));
  assert.equal(plots.length, 2);
  assert.deepEqual(plots[0], plots[1], 'Both plots should share a time scale and cursor');
  const {x,width,marker,from,to} = plots[0];
  assert(width > 200);
  assert(Math.abs(marker - (x + width*time/7500)) < 1);
  if (start === undefined) assert.equal(from, null);
  else {
    assert(Math.abs(from - (x + width*start/7500)) < 1);
    assert(Math.abs(to - marker) < 1);
  }
}

async function checkOriginal(page, number, width, height) {
  const link = page.locator('#mission .expand[href*="/'+number+'_"]');
  const original = await link.getAttribute('href');
  assert.equal(await page.locator('#pointing-results .plot[href*="/'+number+'_"]').getAttribute('href'), original);
  await link.press('Enter');
  await page.waitForSelector('dialog[open]');
  assert((await page.locator('#figure-title').textContent()).includes('Fig. '+number));
  assert.equal(await page.locator('#full-size').getAttribute('href'), base+original);
  const img = page.locator('.dialog-image img');
  assert.deepEqual(await img.evaluate(async image => {
    await image.decode();
    return [image.src,image.naturalWidth,image.naturalHeight];
  }), [base+original, width, height]);
  await page.locator('.plot-scale').click();
  assert.equal((await img.boundingBox()).width,width);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.matches('#mission .expand'));
  assert(await link.evaluate(el => el === document.activeElement));
}

async function checkPointing(page, [id,,face,target,axis]) {
  const craft = page.locator('#mission .craft');
  await page.waitForSelector('.craft:not([data-turning])');
  assert.equal(await craft.locator('[data-active]').getAttribute('data-surface'), face);
  assert.equal(await craft.locator('[data-current]').getAttribute('data-destination'), id);
  assert.equal(await craft.locator('[data-target]').textContent(), target);
  assert.equal(await craft.locator('[data-axis]').textContent(), axis);
  // The origin should stay on the hardware through changes of aspect ratio and phase.
  const error = await craft.evaluate(svg => {
    const center = selector => {
      const b = svg.querySelector(selector).getBoundingClientRect();
      return [b.x+b.width/2,b.y+b.height/2];
    };
    const [x,y] = center('[data-active] [data-payload]');
    const [u,v] = center('[data-origin]');
    return Math.hypot(x-u,y-v);
  });
  assert(error < 1, id+' vector is offset by '+error+' pixels');
}

async function test(browser, width, height, reducedMotion) {
  const touch = width <= 760;
  const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch, reducedMotion});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
  const fit = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const time = page.locator('#mission-time');
  const play = page.locator('[data-play]');
  const home = base+'/#projects';
  await page.goto(home);
  await fit();
  assert.equal(await page.locator('.intro-link').getAttribute('href'), route);
  assert.equal(await page.locator('.mission-link').getAttribute('href'), route+'#mission');
  assert.equal(await page.locator('.phase-link').count(), phases.length);
  // Sample the icon, line and labels. The next project's map extends beyond its visible edges.
  assert(await page.locator('.phase-link').evaluateAll(links => links.every(link => {
    const {left,top,width,height} = link.getBoundingClientRect();
    return [0.1,0.5,0.9].every(x => [0.2,0.5,0.8].every(y =>
      link.contains(document.elementFromPoint(left+x*width, top+y*height))));
  })));
  for (const phase of phases) {
    const [id,start] = phase;
    const link = page.locator('[data-phase-link='+id+']');
    const url = route+'?phase='+id+'#mission';
    assert.equal(await link.getAttribute('href'), url);
    const keyboard = !touch && id === 'relay';
    if (keyboard) {
      await page.locator('[data-phase-link=imaging]').focus();
      await page.keyboard.press('Tab');
      assert(await link.evaluate(a => a.matches(':focus-visible')));
    } else if (!touch) await link.hover();
    if (!touch) await page.waitForFunction(id =>
      getComputedStyle(document.querySelector('[data-phase-link='+id+'] .face-accent')).opacity === '1', id);
    const scroll = await page.evaluate(() => scrollY);
    if (keyboard) await page.keyboard.press('Enter');
    else if (touch) await link.tap();
    else await link.click();
    await page.waitForURL(base+url);
    await page.waitForSelector('#mission[data-ready]');
    await page.waitForFunction(() => Math.abs(document.querySelector('#mission').getBoundingClientRect().top-12) < 3);
    await fit();
    assert.equal(await page.locator('[data-start][aria-pressed=true]').getAttribute('data-start'), String(start));
    await checkPointing(page, phase);
    assert.equal(await page.locator('[data-clock]').textContent(), start.toLocaleString('en-US')+' s');
    await checkPlots(page, start);
    assert.equal(await time.inputValue(), String(start));
    assert.equal(await play.textContent(), 'Play');
    if (touch || reducedMotion === 'reduce') assert.equal(await page.locator('#mission').evaluate(
      el => el.getAnimations({subtree:true}).length), 0);
    await page.goBack();
    await page.waitForURL(home);
    await page.waitForFunction(([id,scroll]) =>
      document.activeElement.dataset.phaseLink === id && Math.abs(scrollY-scroll) < 3, [id,scroll]);
    assert.equal(await page.locator('.phase-study[data-sequence]').count(), 0);
  }
  await page.locator('.mission-link').click();
  await page.waitForURL(base+route+'#mission');
  assert.equal(await time.inputValue(), '0');
  const playPosition = async () => play.evaluate(button => button.getBoundingClientRect().top+scrollY);
  const initial = await playPosition();
  for (const phase of [phases[2],phases[1]]) {
    await page.locator('[data-start="'+phase[1]+'"]').click();
    if (reducedMotion === 'reduce') assert.equal(await page.locator('.craft[data-turning]').count(), 0);
    await checkPointing(page, phase);
    assert(Math.abs(await playPosition()-initial) < 1, 'Playback shifted on phase change');
  }
  await play.click();
  await page.waitForFunction(() => Number(document.querySelector('#mission-time').value) > 2500);
  await play.click();
  assert.equal(await play.textContent(), 'Play');
  await time.press('End');
  assert.equal(await play.textContent(), 'Replay');
  for (const [burst, start, text] of [[2800,2500,'300 s into Relay'],[6500,5000,'1,500 s into Recharge']]) {
    const button = page.locator('[data-event="'+burst+'"]');
    if (touch) await button.tap();
    else await button.press('Enter');
    assert.equal(await time.inputValue(), String(burst));
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#mission').getAttribute('data-view'), 'torque');
    const note = await page.locator('[data-observation]').textContent();
    assert(note.includes(text));
    assert.match(note, /plots alone cannot establish why/);
    await checkPlots(page,burst,start);
    assert(Math.abs(await playPosition()-initial) < 1, 'Playback shifted on inspection');
    await time.press('ArrowRight');
    await checkPlots(page,burst+1);
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    const url = '?burst='+burst+'#mission';
    const link = page.locator('#pointing-results a[href="'+url+'"]');
    await link.click();
    await page.waitForURL(base+route+url);
    await page.waitForSelector('#mission[data-ready]');
    assert.equal(await play.textContent(), 'Play');
    assert(await page.locator('#mission .signals').isVisible());
    await checkPlots(page,burst,start);
    if (width===390 || width===1280) {
      const bounds = await page.locator('.inspection').boundingBox();
      assert(bounds.y + bounds.height <= height, 'Burst explanation is below the fold');
    }
    await time.press('ArrowLeft');
    await link.click();
    await checkPlots(page,burst,start);
  }
  await checkOriginal(page,23,1105,721);
  await checkOriginal(page,24,1587,1279);
  await play.click();
  await page.waitForFunction(() => Number(document.querySelector('#mission-time').value) > 6500);
  await page.locator('#mission .expand').first().click();
  assert.equal(await play.textContent(), 'Play');
  await page.keyboard.press('Escape');
  await checkPlots(page,Number(await time.inputValue()));
  await page.goto(base+route+'?phase=unknown&burst=999#mission');
  await page.waitForSelector('#mission[data-ready]');
  assert.equal(await time.inputValue(), '0');
  assert.equal(await page.locator('#mission').getAttribute('data-view'), 'spacecraft');
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkStatic(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, javaScriptEnabled:false});
  await page.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
  await page.goto(base+route+'?burst=2800#mission');
  assert.equal(await page.locator('.schedule dt:visible').count(),3);
  assert.equal(await page.locator('#mission button:visible').count(),0);
  assert.equal(await page.locator('#pointing-results a.plot:visible').count(),2);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.close();
}

async function checkSharing(browser, phone) {
  const page = await browser.newPage({
    viewport:phone ? {width:390,height:844} : {width:1280,height:720},
    isMobile:phone, hasTouch:phone, reducedMotion:'reduce'
  });
  page.setDefaultTimeout(4500);
  await page.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
  // Exercise success, denial and an interrupted request without touching the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{async writeText(link) {
      if (window.deny) throw new Error('Clipboard disabled');
      if (window.delay) await new Promise(resolve => window.finish = resolve);
      window.copied = link;
    }}});
  });
  const button = page.locator('[data-copy-moment]');
  const field = page.locator('[data-manual-link] input');
  const range = page.locator('#mission-time');
  const play = page.locator('[data-play]');
  const copy = () => phone ? button.tap() : button.press('Enter');
  const open = async link => {
    await page.goto(link);
    await page.waitForSelector('#mission[data-ready]');
  };
  const roundTrip = async (query, view) => {
    const before = page.url(), time = await range.inputValue();
    await copy();
    assert.equal(await button.locator('span').textContent(), 'Copied');
    assert.equal(page.url(),before);
    const link = await page.evaluate(() => window.copied);
    assert.equal(link, base+route+'?'+query+'#mission');
    await open(link);
    assert.equal(await range.inputValue(),time);
    assert.equal(await page.locator('#mission').getAttribute('data-view'),view);
    assert.equal(await play.textContent(),time==='7500' ? 'Replay' : 'Play');
  };
  await open(base+route+'?phase=relay&unrelated=omit#mission');
  assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),
    'https://tylerzenz.pages.dev/sharing/lunar-cubesat.jpg');
  await roundTrip('phase=relay','spacecraft');
  await page.locator('[data-event="2800"]').click();
  await roundTrip('burst=2800','torque');
  await range.press('ArrowRight');
  await roundTrip(phone?'t=2801&view=torque':'t=2801',phone?'torque':'spacecraft');
  await page.locator('[data-event="6500"]').click();
  if (phone) await page.locator('[data-view-choice=spacecraft]').tap();
  await roundTrip(phone?'burst=6500&view=spacecraft':'burst=6500',phone?'spacecraft':'torque');
  await range.press('End');
  await roundTrip('t=7500','spacecraft');
  await page.evaluate(() => window.deny = true);
  await range.press('Home');
  await copy();
  const url = base+route+'?phase=imaging#mission';
  assert.equal(await field.inputValue(),url);
  assert(await field.evaluate(el => el.readOnly && el === document.activeElement &&
    el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await field.press('Escape');
  assert(await field.isHidden());
  assert(await button.evaluate(el => el === document.activeElement));
  await page.evaluate(() => { window.deny = false; window.delay = true; });
  await copy();
  await range.press('ArrowRight');
  await page.evaluate(() => window.finish());
  assert.equal(await button.locator('span').textContent(),'Copy link');
  for (const invalid of ['-1','1.5','7501','oops']) {
    await open(base+route+'?t='+invalid+'&view=unknown#mission');
    assert.equal(await range.inputValue(),'0');
    assert.equal(await page.locator('#mission').getAttribute('data-view'),'spacecraft');
  }
  await page.close();
}

(async () => {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
  try {
    await checkStatic(browser);
    await checkSharing(browser,false);
    await checkSharing(browser,true);
    console.log('Passed sharing on desktop and phone, including the manual fallback');
    for (const [width,height,motion] of [[1280,720,'no-preference'],[390,844,'no-preference'],[320,680,'reduce'],[1024,768,'reduce']]) {
      await test(browser, width, height, motion);
      console.log('Passed', width, height, motion);
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

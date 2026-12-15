// Use the same local Playwright setup as cubesat.cjs, against a static build.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const path = '/projects/aircraft-stability/';
const url = base + path;
const anchor = '#rudder-command';

async function checkCursor(page, time, end = 6) {
  const plots = await page.locator('[data-plot]').evaluateAll(nodes => nodes.map(node => {
    const {left, width} = node.getBoundingClientRect();
    const ink = node.querySelector('.trace-ink').getBoundingClientRect();
    const cursor = node.querySelector('.time-marker').getBoundingClientRect().left;
    return {left, width, cursor, ink: ink.width};
  }));
  assert.equal(plots.length, 2);
  assert.deepEqual(plots[0], plots[1], 'Figures 3 and 4 must share the cursor and time scale');
  const {left, width, cursor, ink} = plots[0];
  assert(width > 200 && Math.abs(ink - width * 20 / end) < 1);
  assert(Math.abs(cursor - left - width * time / end) < 1);
  const slider = await page.locator('.transport input').boundingBox();
  assert(Math.abs(slider.x + 8 - left) < 1 && Math.abs(slider.width - 16 - width) < 1);
  assert.equal(await page.locator('[data-time]').textContent(),time.toFixed(1)+' s');
  assert.equal(await page.locator('.transport input').inputValue(),String(time));
  assert.equal(await page.locator('.window [aria-pressed=true]').getAttribute('data-window'),String(end));
}

async function checkOriginal(page, number, filename) {
  const link = page.locator('.linked-plots .expand[href$="'+filename+'"]');
  await link.press('Enter');
  await page.waitForSelector('dialog[open]');
  assert((await page.locator('#figure-title').textContent()).includes('Figure '+number));
  const src = base+'/figures/aircraft/'+filename;
  assert.equal(await page.locator('#full-size').getAttribute('href'), src);
  const image = page.locator('.dialog-image img');
  assert.deepEqual(await image.evaluate(async el => {
    await el.decode();
    return [el.src,el.naturalWidth,el.naturalHeight];
  }),[src,1120,840]);
  await page.locator('.plot-scale').click();
  assert.equal((await image.boundingBox()).width,1120);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.matches('.linked-plots .expand'));
  assert(await link.evaluate(el => el === document.activeElement));
}

async function checkStatic(browser) {
  const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:680}});
  await page.goto(url+anchor);
  assert.equal(await page.locator('#rudder-command :is(button,input,.time-marker):visible').count(),0);
  assert.equal(await page.locator('[data-plot] .trace-ink:visible').count(),2);
  assert.equal(await page.locator('.scale span').last().innerText(),'20 s');
  assert.equal(await page.locator('.original a:visible').count(),4);
  assert(await page.locator('noscript p').isVisible());
  await page.close();
}

async function checkSharing(browser, phone) {
  const page = await browser.newPage({
    viewport:phone ? {width:390,height:844} : {width:1280,height:720},
    isMobile:phone,hasTouch:phone,reducedMotion:'reduce'
  });
  page.setDefaultTimeout(5000);
  // Simulate clipboard responses without modifying the reviewer's clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{async writeText(link) {
      if (window.deny) throw new Error('Clipboard disabled');
      if (window.delay) await new Promise(resolve => window.finish = resolve);
      window.copied = link;
    }}});
  });
  const open = async href => {
    await page.goto(href);
    await page.waitForSelector('#rudder-command[data-ready]');
  };
  const button = page.locator('[data-copy-moment]');
  const field = page.locator('[data-manual-link] input');
  const range = page.locator('.transport input');
  const copy = () => phone ? button.tap() : button.press('Enter');
  const roundTrip = async (time, end, query) => {
    const before = page.url();
    await copy();
    assert.equal(await button.locator('span').textContent(),'Copied');
    assert.equal(page.url(),before);
    const link = await page.evaluate(() => window.copied);
    assert.equal(link,url+'?'+query+anchor);
    await open(link);
    await checkCursor(page,time,end);
  };
  await open(url+'?t=3.2&unrelated=omit'+anchor);
  await roundTrip(3.2,6,'t=3.2');
  await page.locator('[data-window="20"]').click();
  await roundTrip(3.2,20,'t=3.2&window=20');
  await range.press('End');
  await roundTrip(20,20,'t=20');
  await range.press('Home');
  await range.press('Space');
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber > 0);
  await copy();
  const time = Number(await range.inputValue());
  assert.equal(await page.locator('[data-gust-play]').textContent(),'Play');
  assert.equal(await page.evaluate(() => window.copied),url+'?t='+time+'&window=20'+anchor);
  await page.evaluate(() => window.deny = true);
  await range.press('Home');
  await copy();
  assert.equal(await field.inputValue(),url+'?t=0&window=20'+anchor);
  assert(await field.evaluate(el => el.readOnly && el === document.activeElement &&
    el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await field.press('Escape');
  assert(await field.isHidden());
  assert(await button.evaluate(el => el === document.activeElement));
  await page.evaluate(() => { window.deny = false; window.delay = true; });
  await copy();
  await page.locator('[data-plot=closed]').click();
  await page.evaluate(() => window.finish());
  assert.equal(await button.locator('span').textContent(),'Copy link');
  await page.close();
}

async function test(browser,width,height,motion) {
  const phone = width < 500;
  const page = await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:motion});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const press = selector => page.locator(selector)[phone?'tap':'click']();
  const range = page.locator('.transport input');
  const play = page.locator('[data-gust-play]');
  const jump = time => press('[data-moment="'+time+'"]');
  await page.goto(url);
  await press('a[href="#gust-responses"]');
  await page.waitForURL(url+'#gust-responses');
  const zoom = () => page.locator('.comparison-plots .open .trace-ink').evaluate(el =>
    el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width);
  assert.equal(await zoom(),1);
  await press('#match-time');
  assert(Math.abs(await zoom()-5) < 0.01);
  await press('[data-peak-link]');
  await page.waitForURL(url+anchor);
  assert(await page.locator('#match-time').isChecked());
  await page.waitForSelector('#rudder-command[data-ready]');
  await checkCursor(page,2);
  await jump(0.5);
  await press('[data-peak-link]');
  await checkCursor(page,2);
  await page.goBack();
  await page.waitForURL(url+'#gust-responses');
  await page.waitForSelector('#match-time:checked');
  await press('#report-time');
  await page.goBack();
  await press('.evidence-links a[href="#rudder-command"]');
  await page.waitForURL(url+anchor);
  await page.waitForSelector('#rudder-command[data-ready]');
  await checkCursor(page,2);
  assert.equal(await page.locator('[data-roll]').textContent(),'≈ −6°');
  assert.deepEqual(await page.locator('[data-moment] b').allTextContents(),
    ['Initial response','Maximum bank','Opposite commands']);
  const preset = page.locator('.moments [aria-pressed=true]');
  for (const [key, time] of [['ArrowRight',3.2],['ArrowLeft',2],['Home',0.5],['End',3.2]]) {
    await preset.press(key);
    await checkCursor(page,time);
    assert(await preset.evaluate(el => el === document.activeElement));
  }
  await jump(2);
  assert(await page.evaluate(() => {
    const plane = document.querySelector('[data-bank-plane]').getBoundingClientRect();
    const stage = document.querySelector('.bank-stage').getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && plane.width > stage.width*0.7 &&
      plane.left >= stage.left && plane.right <= stage.right &&
      [...document.querySelectorAll('.instrument,.linked-plots,.transport,.moments-line,.settings')].every(el =>
        el.scrollWidth <= el.clientWidth+1);
  }));
  if (width === 390 || width === 1280) {
    const box = await page.locator('.instrument').boundingBox();
    assert(box.y >= 0 && box.y + box.height <= height);
  }
  for (const [t, limits] of [[0.5,[-5]],[2,[5]],[3.2,[-5,5]]]) {
    await jump(t);
    await checkCursor(page,t);
    assert.equal(await page.locator('.moments [aria-pressed=true]').getAttribute('data-moment'),String(t));
    assert.deepEqual(await page.locator('[data-limit]:visible').evaluateAll(points =>
      points.map(p => Number(p.dataset.limit)).sort((a,b) => a-b)),limits);
  }
  const note = await page.locator('[data-reading]').innerText();
  assert(note.includes('−5° at Mach 0.8') && note.includes('+5° at Mach 0.7'));
  for (const [kind,frac] of [['closed',0.25],['rudder',0.75]]) {
    const plot = page.locator('[data-plot='+kind+']');
    const box = await plot.boundingBox();
    const position = {x:box.width*frac,y:box.height/2};
    await plot[phone?'tap':'click']({position});
    await checkCursor(page,6*frac);
    assert.equal(await page.locator('[data-limit]:visible').count(),0);
  }
  await press('[data-window="20"]');
  await checkCursor(page,4.5,20);
  await range.press('End');
  await checkCursor(page,20,20);
  await press('[data-window="6"]');
  await checkCursor(page,0);
  await range.press('ArrowRight');
  await checkCursor(page,0.1);
  await play.press('Space');
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber >= 0.3);
  await play.press('Space');
  const stopped = Number(await range.inputValue());
  assert(stopped > 0.1 && stopped < 6);
  await page.waitForTimeout(320);
  await checkCursor(page,stopped);
  await range.press('End');
  await range.press('ArrowLeft');
  await play.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-gust-play]').innerText === 'Replay');
  await checkCursor(page,6);
  await play.press('Enter');
  await checkOriginal(page,3,'closed-loop.png');
  assert.equal(await play.innerText(),'Play');
  await checkOriginal(page,4,'rudder-command.png');
  await page.goto(url+'?t=3.2'+anchor);
  await checkCursor(page,3.2);
  await page.goBack();
  await page.waitForURL(url+anchor);
  await page.goto(url+'?t=12'+anchor);
  await checkCursor(page,12,20);
  await page.goto(url+'?t=21'+anchor);
  await checkCursor(page,2);
  assert.deepEqual(errors,[]);
  await page.close();
}

(async () => {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
  try {
    await checkStatic(browser);
    await checkSharing(browser,false);
    await checkSharing(browser,true);
    console.log('Passed static fallback and moment sharing on desktop and phone');
    for (const [width,height,motion] of [[1280,720,'no-preference'],[390,844,'no-preference'],[320,680,'reduce'],[1024,768,'reduce']]) {
      await test(browser,width,height,motion);
      console.log('Passed',width,height,motion);
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});

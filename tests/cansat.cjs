// Run against a local static build with the same Playwright setup as aircraft.cjs.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4322';
const path = '/projects/cansat-telemetry/';
const anchor = '#packet-inspector';
const url = base + path;
const packet = n => url + 'packet/' + n + '/' + anchor;

async function sample(page) {
  const rows = await page.locator('.rows tbody tr').evaluateAll(rows =>
    rows.map(row => [...row.cells].map(cell => cell.textContent.trim())));
  const readings = new Map(rows.map(([n,state,h,v]) => [Number(n), [state,h+' m',v+' V']]));
  assert.equal(rows.length,29);
  assert(!readings.has(24));
  assert.deepEqual(readings.get(9), ['Ascent','25.6 m','4.6 V']);
  assert.deepEqual(readings.get(21), ['Ascent','723.6 m','4.4 V']);
  assert.deepEqual(readings.get(30), ['Descent','666.2 m','4.1 V']);
  return readings;
}

async function check(page, rows, n) {
  const result = await page.evaluate(() => {
    const el = selector => document.querySelector(selector);
    const text = sel => el(sel).textContent.trim();
    const visible = sel => el(sel).getClientRects().length > 0;
    const graph = el('.history').getBoundingClientRect();
    return {
      number:Number(text('[data-number]')),
      values:[text('[data-state]'),text('[data-altitude]'),text('[data-voltage]')],
      fields:[text('[data-field-input]'), text('[data-field-output]')],
      hasReading:visible('[data-values]') && visible('[data-field-path]'),
      gap:visible('[data-neighbors]') && visible('[data-field-gap]'),
      picker:Number(el('[data-packet-choice]').value),
      position:el('.history input').valueAsNumber,
      disabled:[el('[data-prev]').disabled,el('[data-next]').disabled],
      marks:[...document.querySelectorAll('[data-channel]')].map(channel => {
        const dot = channel.querySelector('[data-point]');
        if (!dot.getClientRects().length) return null;
        const bounds = channel.getBoundingClientRect(), mark = dot.getBoundingClientRect();
        return [(mark.left + mark.width/2 - graph.left)/graph.width,
          (mark.top + mark.height/2 - bounds.top)/bounds.height];
      }),
      top:el('[data-play]').getBoundingClientRect().top - el('#packet-inspector').getBoundingClientRect().top,
      overflow:document.documentElement.scrollWidth > innerWidth,
    };
  });
  const present = n !== 24;
  assert.equal(result.number,n);
  assert.deepEqual(result.values,rows.get(n) || ['No reading','—','—']);
  assert.equal(result.hasReading,present);
  assert.equal(result.gap,!present);
  assert(!result.overflow);
  if (present) {
    const [,alt,volts] = rows.get(n);
    assert.deepEqual(result.fields,['"'+volts.slice(0,-2)+'"',volts]);
    for (const [i, y] of [1-parseFloat(alt)/800,(4.8-parseFloat(volts))/.8].entries()) {
      const [left,top] = result.marks[i];
      assert(Math.abs(left - (n-1)/29) < .001 && Math.abs(top-y) < .002,
        `Misaligned marker at ${n}, plot ${i}. Expected ${(n-1)/29}, ${y}. Got ${left}, ${top}`);
    }
  } else {
    assert.deepEqual(result.marks,[null,null]);
    assert.deepEqual(result.fields,['','']);
    assert.deepEqual(await page.locator('[data-neighbors] tbody tr').evaluateAll(rows =>
      rows.map(row => [...row.cells].map(cell => cell.textContent.trim()))),
      [['23','721.1 m','4.3 V'],['25','718.6 m','4.3 V']]);
  }
  assert.equal(result.picker,n);
  assert.equal(result.position,n);
  assert.deepEqual(result.disabled,[n===1,n===30]);
  return result.top;
}

async function compareDashboard(p, touch, reduced) {
  const panel = p.locator('#dashboard');
  const choose = field => panel.locator('input[value='+field+']')[touch?'tap':'click']();
  const initialHeight = (await panel.boundingBox()).height;
  const verify = async (layout, group, fields, positions) => {
    const diagram = panel.locator('.diagram:visible');
    assert.equal(await diagram.getAttribute('data-layout'),layout);
    assert(await diagram.evaluate(el => Number(getComputedStyle(el).opacity) >= .75),
      'The selected diagram should remain legible even with a paused transition');
    assert.equal(await panel.locator('.field-set:visible').getAttribute('data-fields'),group);
    assert.deepEqual(await panel.locator('.field-set:visible code').allTextContents(),fields);
    assert.equal(await panel.locator('.field small span:visible').count(),layout==='roll'?2:0);
    const cells = await diagram.locator('> div').evaluateAll(plots =>
      plots.map(cell => ({
        sensor:cell.dataset.plot,
        active:getComputedStyle(cell).boxShadow !== 'none',
        label:cell.querySelector('strong')?.textContent,
      })));
    assert.equal(cells.filter(c => c.sensor).length, {original:2,roll:3,separate:9}[layout]);
    assert.deepEqual(cells.flatMap((cell,i) => cell.active ? [i+1] : []), positions);
    for(const n of positions) assert.equal(cells[n-1].sensor,group);
    if(layout==='roll') assert(cells.filter(c=>c.sensor).every(c=>c.label==='Roll'));
    if(reduced) assert.equal(await panel.evaluate(el=>el.getAnimations({subtree:true}).length),0);
    assert(Math.abs((await panel.boundingBox()).height-initialHeight)<1,'Layout shifted at '+layout);
    assert(await panel.evaluate(el=> el.scrollWidth<=el.clientWidth &&
      [...el.querySelectorAll('label')].every(label=>label.offsetHeight>=44)));
  };
  await verify('separate','gyro',['GYRO_R','GYRO_P','GYRO_Y'],[6,7,8]);
  await choose('mag');
  const mag = ['MAG_R','MAG_P','MAG_Y'];
  await verify('separate','mag',mag,[12,13,14]);
  await choose('roll');
  await verify('roll','mag',mag,[8]);
  await choose('original');
  await verify('original','rotation',['ROT_Z'],[7]);
  await choose('tilt');
  await verify('original','tilt',['TILT_X','TILT_Y'],[8]);
  await choose('roll');
  await verify('roll','mag',mag,[8]);
  const accel = ['ACCEL_R','ACCEL_P','ACCEL_Y'];
  await choose('accel');
  await verify('roll','accel',accel,[7]);
  await choose('separate');
  await verify('separate','accel',accel,[9,10,11]);
  if (!touch) {
    await panel.locator('input[value=separate]').press('ArrowLeft');
    await p.keyboard.press('Tab');
    await p.keyboard.press('ArrowUp');
    await verify('roll','gyro',['GYRO_R','GYRO_P','GYRO_Y'],[6]);
    assert(await panel.locator('[value=gyro]:focus-visible').count());
  }
}

async function checkStatic(browser) {
  const p = await browser.newPage({javaScriptEnabled:false, viewport:{width:320,height:680}});
  await p.goto(url+'#dashboard');
  await compareDashboard(p,false,false);
  await p.goto(url+anchor);
  const rows = await sample(p);
  assert.equal(await p.locator('.inspector :is(button,input):visible').count(),0);
  assert.equal(await p.locator('[data-number]').textContent(),'9');
  await p.locator('[data-gap]').click();
  await p.waitForURL(packet(24));
  assert(await p.locator('[data-neighbors]').isVisible());
  assert(await p.locator('[data-field-gap]').isVisible());
  await p.locator('.rows summary').click();
  assert(await p.locator('.rows table').isVisible());
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for(let n=1;n<=30;n++){
    await p.goto(packet(n));
    assert.equal(await p.locator('.packet-link').getAttribute('href'),packet(n).slice(base.length));
    assert.equal(await p.locator('[data-number]').textContent(),String(n));
    assert.equal(await p.locator('[data-static-packet]').textContent(),'Packet '+n);
    assert.equal(await p.locator('[data-field-output]').textContent(),rows.get(n)?.[2] || '');
  }
  await p.close();
}

async function inspect(browser,width,height,motion) {
  const phone=width<=844;
  const p = await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:motion});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on('pageerror',e => errors.push(e.message));
  // Never overwrite the local clipboard.
  await p.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(link) {
      if (window.deny) throw new Error('Clipboard denied');
      if (window.delay) await new Promise(resolve => window.done = resolve);
      window.copied=link;
    }
  }}));
  const click = selector => p.locator(selector)[phone?'tap':'click']();
  await p.goto(url+anchor);
  await p.waitForSelector('#packet-inspector[data-ready]');
  const rows = await sample(p);
  const slider = p.getByRole('slider',{name:'Inspect packet by number'});
  const initial = await check(p,rows,9);
  assert(initial+44<=height);
  assert.deepEqual(await p.locator('.series .trace').evaluateAll(paths => paths.map(path =>
    Array.from(path.getAttribute('d').matchAll(/[ML]/g)).length)),[23,6,23,6]);
  assert.equal(await p.locator('[data-telemetry-art]').count(),1);
  const key = (s) => slider.press(s);
  for(let n=1;n<=30;n++){
    await key(n===1?'Home':'ArrowRight');
    const top=await check(p,rows,n);
    assert(Math.abs(top-initial)<1, 'Controls shifted for packet '+n);
  }
  await key('End');
  await key('ArrowLeft');
  await check(p,rows,29);
  for (const n of [27,21,9,24]){
    await click('[data-jump="'+n+'"]');
    assert.equal(await p.locator('[data-jump][aria-current=true]').getAttribute('data-jump'),String(n));
    await check(p,rows,n);
  }
  assert.equal(p.url(),url+anchor);
  for(const n of [23,25,23]) {
    await click(n===23?'[data-prev]':'[data-next]');
    await check(p,rows,n);
  }
  await key('ArrowRight');
  await check(p,rows,24);
  await click('[data-copy]');
  assert.equal(await p.evaluate(()=>window.copied),packet(24));
  await p.goto(packet(24));
  await check(p,rows,24);
  await click('[data-next]');
  await check(p,rows,25);
  await p.evaluate(()=>window.deny=true);
  await click('[data-copy]');
  const manual=p.locator('[data-manual-link] input');
  assert.equal(await manual.inputValue(),packet(25));
  await manual.press('Escape');
  assert(await manual.isHidden());
  assert(await p.locator('[data-copy]').evaluate(el => document.activeElement===el));
  await p.evaluate(()=>{window.deny=false;window.delay=true;});
  await click('[data-copy]');
  await click('[data-prev]');
  await p.evaluate(()=>window.done());
  assert.equal(await p.locator('[data-copy] span').textContent(),'Copy link');
  await click('.explore a[href="#voltage-field"]');
  await p.waitForURL(packet(24).replace(anchor,'#voltage-field'));
  assert.equal(await p.locator('[data-field-output]').textContent(),'4.3 V');
  await p.locator('[data-packet-choice]').selectOption('9');
  await check(p,rows,9);
  await p.locator('#voltage-field .back').click();
  await p.waitForURL(packet(24));
  await check(p,rows,9);
  await p.locator(anchor).evaluate(el=>el.scrollIntoView());
  for(const [key,n] of [['altitude',1],['voltage',21],['voltage',24],['altitude',30]]) {
    const box=await p.locator('[data-channel='+key+']').boundingBox();
    const x=box.x+box.width*(n-1)/29+(n===1?-3:n===30?3:0);
    const y=box.y+box.height*.5;
    if(phone) await p.touchscreen.tap(x,y);
    else await p.mouse.click(x,y);
    await check(p,rows,n);
  }
  if (!phone) {
    const box=await p.locator('.history').boundingBox();
    await p.mouse.move(box.x+2,box.y+20);
    await p.mouse.down();
    await p.mouse.move(box.x+box.width*23/29,box.y+box.height-15,{steps:12});
    await check(p,rows,24);
    await p.mouse.move(box.x+box.width+20,box.y+box.height-15);
    await p.mouse.up();
    await check(p,rows,30);
  }
  if (motion==='reduce') assert.equal(await p.evaluate(()=>document.getAnimations().length),0);
  await click('[data-gap]');
  await check(p,rows,24);
  const compare = '.explore a[href="#dashboard"]';
  const targets = await p.locator('.explore a').evaluateAll(links =>
    links.map(link => [link.offsetHeight,link.scrollWidth-link.clientWidth]));
  assert.equal(targets.length,2);
  assert(targets.every(([height,overflow]) => height>=44 && overflow<=1));
  await click(compare);
  await p.waitForURL(packet(24).replace(anchor,'#dashboard'));
  await compareDashboard(p,phone,motion==='reduce');
  await p.goBack();
  await p.waitForURL(packet(24));
  await check(p,rows,24);
  await click('.case-summary a[href="#dashboard"]');
  await p.waitForURL(packet(24).replace(anchor,'#dashboard'));
  const title = await p.locator('#dashboard-title').boundingBox();
  assert(title && title.y >= 0 && title.y + title.height <= height);
  assert.deepEqual(errors,[]);
  await p.close();
}

async function playback(browser) {
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  await p.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{writeText:async link=>window.copied=link}}));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.goto(url+anchor);
  await p.waitForSelector('#packet-inspector[data-ready]');
  const rows=await sample(p);
  const play=p.locator('[data-play]');
  await p.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  await play.press('Space');
  await check(p,rows,1);
  await p.clock.runFor(650);
  await play.press('Space');
  await p.clock.runFor(1000);
  await check(p,rows,2);
  assert.equal(await play.innerText(),'Resume');
  await play.press('Enter');
  await p.locator('.explore a[href="#dashboard"]').press('Enter');
  await p.clock.runFor(1000);
  await check(p,rows,2);
  assert.equal(await play.innerText(),'Resume');
  await p.goBack();
  await play.press('Enter');
  await p.clock.runFor(650);
  await p.locator('[data-copy]').press('Enter');
  assert.equal(await p.evaluate(()=>window.copied),packet(3));
  await p.clock.runFor(1000);
  await check(p,rows,3);
  await play.press('Space');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.clock.runFor(50);
  await p.waitForFunction(()=>!document.querySelector('[data-playing]'),null,{polling:100,timeout:2500});
  await play.press('Enter');
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  await p.clock.runFor(800);
  await check(p,rows,3);
  await p.locator('.history input').press('Space');
  for(const n of [...rows.keys()].slice(3)){
    await p.clock.runFor(650);
    await check(p,rows,n);
  }
  assert.equal(await play.innerText(),'Replay');
  await p.clock.runFor(900);
  await check(p,rows,30);
  await play.press('Enter');
  await check(p,rows,1);
  await p.locator('[data-gap]').press('Enter');
  await p.clock.runFor(1000);
  await check(p,rows,24);
  await p.close();
}

(async()=>{
  const engine=process.env.BROWSER==='webkit'?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{});
  try {
    for(const [w,h,m] of [[1280,720,'no-preference'],[390,844,'no-preference'],[320,680,'reduce'],[844,390,'reduce']]){
      await inspect(browser,w,h,m);
      console.log('Passed dashboard comparison, packet positions, sharing and controls', w,h,m);
    }
    await playback(browser);
    console.log('Passed replay, pause, copy, hidden tab, reduced motion and gap handling');
    await checkStatic(browser);
    console.log('Passed script-free dashboard and all 30 static packet links');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

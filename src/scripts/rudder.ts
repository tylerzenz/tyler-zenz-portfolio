import { aircraftPanels, gustMoments, illustratedBank, peakBankTime } from '../data/aircraft';
import { bindCopyLink } from './copy-link';

export function bindRudder(root: HTMLElement) {
  const play = root.querySelector<HTMLButtonElement>('[data-gust-play]')!;
  const range = root.querySelector<HTMLInputElement>('input[type=range]')!;
  const clock = root.querySelector<HTMLElement>('[data-time]')!;
  const roll = root.querySelector<HTMLElement>('[data-roll]')!;
  const plane = root.querySelector<SVGGElement>('[data-bank-plane]')!;
  const reading = root.querySelector<HTMLElement>('[data-reading]')!;
  const plots = root.querySelectorAll<HTMLElement>('[data-plot]');
  const limits = root.querySelectorAll<HTMLElement>('[data-limit]');
  const scale = root.querySelector<HTMLElement>('.scale')!;
  const windows = root.querySelectorAll<HTMLButtonElement>('[data-window]');
  const jumps = root.querySelectorAll<HTMLButtonElement>('[data-moment]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const full = aircraftPanels.rudder.seconds;
  const detail = 6;
  let end: number = full;
  let time = 0;
  let frame: number | undefined;
  let selected: number | undefined;

  // Describe broad parts of the printed curves. Keep the text still during playback.
  function describe() {
    if (frame !== undefined) return 'Watch how quickly the command changes direction while the aircraft is still banking.';
    if (time < 1) return 'Both runs begin with the rudder command at its negative limit of −5°.';
    if (time < 1.4) return 'The first reversal comes slightly earlier at Mach 0.8. Both commands go from −5° to +5°.';
    if (time < 3) return 'Both commands hold at +5° as the bank angles reach their lowest points and start to recover.';
    if (time < 3.6) return 'The second reversal also comes earlier at Mach 0.8. The commands briefly point opposite ways.';
    if (time < 4.3) return 'Both commands are back at −5°. The red bank angle crosses zero first.';
    if (time < 6) return 'The next correction peaks at about +3°, below the +5° limit at both speeds.';
    return 'The commands taper toward zero. The blue bank angle stays slightly positive for longer.';
  }

  function draw(value: number) {
    time = Math.min(end, Math.max(0, value));
    const angle = illustratedBank(time);
    const rounded = Math.round(angle);
    const label = time.toFixed(1);
    plane.setAttribute('transform', 'rotate(' + angle + ')');
    root.style.setProperty('--moment', 100*time/end + '%');
    root.style.setProperty('--bank-angle', String(angle));
    const degrees = '≈ ' + String(rounded).replace('-', '−') + '°';
    if (roll.textContent !== degrees) roll.textContent = degrees;
    if (clock.textContent !== label + ' s') clock.textContent = label + ' s';
    if (range.valueAsNumber !== Number(label)) range.value = label;
    const spoken = label + ' seconds after the gust. Mach 0.8 bank about ' + rounded + ' degrees.';
    if (range.getAttribute('aria-valuetext') !== spoken) range.setAttribute('aria-valuetext', spoken);

    const moment = frame === undefined ? gustMoments.find(m => m.time === time) : undefined;
    if (selected !== moment?.time) {
      selected = moment?.time;
      jumps.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.moment) === selected)));
      limits.forEach(point => {
        point.hidden = !moment?.limits.some(value => value === Number(point.dataset.limit));
      });
    }
    const note = moment?.note ?? describe();
    if (reading.textContent !== note) reading.textContent = note;
  }

  function seek(value: number) {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    delete root.dataset.playing;
    draw(Math.round(value*10)/10);
    play.textContent = time === end ? 'Replay' : 'Play';
  }
  function pause() {
    if (frame !== undefined) seek(time);
  }
  function setWindow(seconds: number, value: number) {
    end = seconds;
    range.max = String(end);
    windows.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.window) === end)));
    root.style.setProperty('--window-width', 100*full/end + '%');
    const step = end === full ? 5 : 1;
    scale.replaceChildren();
    for (let i = 0; i <= end; i += step) {
      const tick = document.createElement('span');
      tick.textContent = i + ' s';
      scale.append(tick);
    }
    seek(value > end ? 0 : value);
  }

  play.addEventListener('click', () => {
    if (frame !== undefined) return pause();
    const start = performance.now();
    const from = time === end ? 0 : time;
    function tick(now: number) {
      const next = from + Math.max(0, now - start)/1000;
      if (next >= end) return seek(end);
      // With reduced motion, advance only in discrete steps after an explicit Play.
      if (!reduced.matches) draw(next);
      else if (next - time >= 0.25) draw(Math.floor(next*4)/4);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    root.dataset.playing = '';
    play.textContent = 'Pause';
    draw(from);
  });
  jumps.forEach((btn, index) => {
    btn.addEventListener('click', () => seek(Number(btn.dataset.moment)));
    btn.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let next = index;
      if (event.key === 'ArrowRight') next++;
      else if (event.key === 'ArrowLeft') next--;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = jumps.length - 1;
      else return;
      event.preventDefault();
      const target = jumps[(next + jumps.length) % jumps.length];
      target.focus({preventScroll:true});
      target.click();
    });
  });
  windows.forEach(btn => btn.addEventListener('click', () => setWindow(Number(btn.dataset.window), time)));
  range.addEventListener('input', () => seek(range.valueAsNumber));
  range.addEventListener('pointerdown', pause);
  range.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) play.click();
  });

  const resetCopy = bindCopyLink(root, () => {
    // Hold the exact displayed instant, even when Copy is pressed mid-playback.
    pause();
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('t', String(time));
    if (end === full && time <= detail) url.searchParams.set('window', String(full));
    url.hash = root.id;
    return { link: url.href, seconds: time.toFixed(1) };
  });

  // Use the plotted bounds, excluding the axis labels. Let vertical touch gestures scroll.
  for (const plot of plots) {
    let contact: PointerEvent | undefined;
    function move(event: PointerEvent) {
      const box = plot.getBoundingClientRect();
      seek((event.clientX - box.left) / box.width * end);
    }
    plot.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      resetCopy();
      plot.setPointerCapture(event.pointerId);
      if (event.pointerType === 'touch') contact = event;
      else move(event);
    });
    plot.addEventListener('pointermove', event => {
      if (!event.isPrimary || !plot.hasPointerCapture(event.pointerId)) return;
      if (contact) {
        const dx = Math.abs(event.clientX - contact.clientX);
        const dy = Math.abs(event.clientY - contact.clientY);
        if (dx < 6 || dx < dy) return;
        contact = undefined;
      }
      move(event);
    });
    plot.addEventListener('pointerup', event => {
      if (event.isPrimary && plot.hasPointerCapture(event.pointerId)) move(event);
    });
    plot.addEventListener('lostpointercapture', event => { if (event.isPrimary) contact = undefined; });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  reduced.addEventListener('change', pause);
  root.querySelectorAll('.expand').forEach(link => link.addEventListener('click', pause));

  const params = new URLSearchParams(location.search);
  const raw = params.get('t');
  const initial = raw && /^\d{1,2}(?:\.\d)?$/.test(raw) && Number(raw) <= full ? Number(raw) : peakBankTime;
  setWindow(initial > detail || params.get('window') === String(full) ? full : detail, initial);
  // The ordinary case-study URL opens at the peak. Keep the hop within the
  // document so the visitor's chosen Figure 2 time scale stays in place.
  const peakLink = document.querySelector<HTMLAnchorElement>('[data-peak-link]');
  if (peakLink && !location.search) peakLink.href = '#' + root.id;
  peakLink?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || peakLink.search !== location.search) return;
    resetCopy();
    setWindow(detail, peakBankTime);
  });
  root.dataset.ready = '';
}

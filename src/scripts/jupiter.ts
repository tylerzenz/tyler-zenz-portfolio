const explorer = document.querySelector<HTMLElement>('#routes')!;
const workbench = explorer.querySelector<HTMLElement>('.workbench')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const copy = explorer.querySelector<HTMLButtonElement>('.copy-view')!;
const status = explorer.querySelector<HTMLElement>('.copy-status')!;
const manual = explorer.querySelector<HTMLLabelElement>('.manual-copy')!;
const field = manual.querySelector('input')!;
let copyAttempt = 0;
let feedbackTimer: number | undefined;

function resetCopy() {
  copyAttempt++;
  window.clearTimeout(feedbackTimer);
  copy.textContent = 'Copy this view';
  status.textContent = '';
  manual.hidden = true;
}

// The saved state is an encounter, never a timestamp from the illustration.
function viewLink(choice: HTMLInputElement, stop: string) {
  const url = new URL(choice.dataset.viewLink!, location.origin);
  if (stop !== 'launch') url.searchParams.set('stop', stop);
  return url.href;
}

// A laptop can show Play before the launch point, and a phone can show it
// after the map has scrolled away. Reveal just the missing part on Play.
function revealPlayer(panel: HTMLElement) {
  const map = panel.querySelector('.route-map')!.getBoundingClientRect();
  const controls = panel.querySelector('.controls')!.getBoundingClientRect();
  const notes = panel.querySelector('.notes')!.getBoundingClientRect();
  const height = document.documentElement.clientHeight;
  const top = Math.min(map.top, controls.top);
  const bottom = Math.max(map.bottom, controls.bottom);
  if (top >= 0 && bottom <= height && notes.bottom <= height) return;

  const end = notes.bottom - top <= height - 20 ? Math.max(notes.bottom, bottom) : bottom;
  if (end - top > height) {
    // At high zoom keep the pause button within reach.
    panel.querySelector('.play')!.scrollIntoView({block:'nearest',behavior:'instant'});
    return;
  }
  const section = explorer.getBoundingClientRect();
  if (Math.max(bottom, notes.bottom) - section.top + 20 <= height) {
    explorer.scrollIntoView({block:'start', behavior:'instant'});
    return;
  }
  const inset = Math.min(10, (height - (end - top)) / 2);
  const shift = top < 0 ? top - inset : Math.max(0, end - height + inset);
  if (shift) window.scrollBy({top:shift, behavior:'instant'});
}

function playerFor(choice: HTMLInputElement) {
  const panel = document.getElementById(choice.getAttribute('aria-controls')!)!;
  const controls = panel.querySelector<HTMLElement>('.controls')!;
  const play = controls.querySelector<HTMLButtonElement>('.play')!;
  const action = play.querySelector('span')!;
  const hint = controls.querySelector<HTMLElement>('.hint')!;
  const buttons = [...controls.querySelectorAll('input')];
  const notes = panel.querySelectorAll('.note');
  const markers = panel.querySelectorAll('[data-stop-marker]');
  const legs = panel.querySelectorAll<SVGPathElement>('.traveled');
  const lengths: number[] = [];
  const arrows = panel.querySelectorAll('.direction');
  const craft = panel.querySelector<SVGPathElement>('.craft')!;
  const last = legs.length;
  let stop = 0;
  let frame = 0;
  let elapsed = 0;
  let hold = 0;
  let previousTime = 0;

  function label() {
    play.classList.toggle('playing', !!frame);
    const next = buttons[stop + 1]?.closest('label')?.textContent?.trim();
    hint.textContent = !next ? 'Route complete' : (frame || elapsed) ? 'Next · ' + next : 'Choose a stop';
    action.textContent = frame ? 'Pause route' : stop === last ? 'Replay route' : elapsed ? 'Resume route' : 'Play route';
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    label();
  }

  const link = () => viewLink(choice, buttons[stop].value);

  function select(index: number, save = true) {
    stop = index;
    elapsed = hold = 0;
    craft.setAttribute('opacity','0');
    arrows.forEach((arrow,i) => {
      arrow.classList.toggle('traced', i < stop);
      arrow.classList.remove('tracing');
    });
    legs.forEach((leg,i) => leg.setAttribute('stroke-dashoffset', i < stop ? '0' : '1'));
    buttons.forEach((button,i) => {
      button.checked = i === stop;
      button.closest('label')!.classList.toggle('passed', i < stop);
      markers[i].classList.toggle('active', i === stop);
      notes[i].classList.toggle('current-stop', i === stop);
    });
    if (stop === last) pause();
    else label();
    if (save) {
      resetCopy();
      // Keep Back as one hop to the page the visitor came from.
      history.replaceState(history.state, '', link());
    }
  }

  // Playback leaves time to read each stop. Travel times are illustrative.
  function tick(now: number) {
    elapsed += Math.max(0, now - previousTime);
    previousTime = now;
    const leg = legs[stop];
    const length = lengths[stop] ??= leg.getTotalLength();
    const duration = 1300 + length * 3;
    const progress = reduced.matches ? elapsed / 3400 : (elapsed - hold) / duration;
    if (progress >= 1) {
      select(stop + 1);
      if (stop === last) return;
      hold = 2300;
    } else if (!reduced.matches && progress > 0) {
      const distance = length * progress;
      const point = leg.getPointAtLength(distance);
      const ahead = leg.getPointAtLength(Math.min(length, distance + 1));
      const heading = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
      leg.setAttribute('stroke-dashoffset', String(1-progress));
      craft.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(' + heading + ')');
      arrows[stop].classList.add('tracing');
      craft.setAttribute('opacity','1');
    }
    frame = requestAnimationFrame(tick);
  }

  play.addEventListener('click', () => {
    if (frame) return pause();
    resetCopy();
    if (stop === last) select(0);
    revealPlayer(panel);
    previousTime = performance.now();
    frame = requestAnimationFrame(tick);
    label();
  });

  buttons.forEach((button,i) => {
    button.addEventListener('change', () => { pause(); select(i); });
    // Pressing the selected stop again returns to it from a partial leg.
    button.addEventListener('click', () => {
      if (i === stop && (frame || elapsed)) { pause(); select(i); }
    });
  });
  panel.querySelectorAll('.source a').forEach(a => a.addEventListener('click', pause));
  controls.hidden = false;
  return {
    pause, link,
    snapToStop: () => { pause(); select(stop, false); },
    open: (id: string | null, save: boolean) => {
      pause();
      select(Math.max(0,buttons.findIndex(button => button.value === id)), save);
    },
  };
}

const choices = [...workbench.querySelectorAll<HTMLInputElement>('.choice input')];
const players = choices.map(playerFor);
let active = players[choices.findIndex(input => input.checked)];
choices.forEach((choice,i) => choice.addEventListener('change', () => {
  active.pause();
  active = players[i];
  active.open(null, true);
}));
active.open(new URLSearchParams(location.search).get('stop'), false);
workbench.classList.add('ready');

copy.hidden = false;
copy.addEventListener('click', async () => {
  active.snapToStop();
  resetCopy();
  const attempt = copyAttempt;
  const url = active.link();
  try {
    await navigator.clipboard.writeText(url);
    if (attempt !== copyAttempt) return;
    copy.textContent = 'Link copied';
    status.textContent = 'Link copied';
    feedbackTimer = window.setTimeout(resetCopy, 2200);
  } catch {
    if (attempt !== copyAttempt) return;
    field.value = url;
    manual.hidden = false;
    field.focus({preventScroll: true});
    field.select();
  }
});
field.addEventListener('keydown', event => {
  if (event.key === 'Escape') { resetCopy(); copy.focus(); }
});
// Retain the short expansion from a matching homepage sketch on a fresh visit.
const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
let entrance: Animation | undefined;
if (location.hash === '#routes' && visit?.type === 'navigate' && document.referrer === location.origin + '/' &&
    !reduced.matches && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const selected = choices.find(input => input.checked)!;
  const svg = document.querySelector('#detail-' + selected.value + ' .route-map svg');
  entrance = svg?.animate([{transform:'scale(.88)'},{transform:'scale(1)'}],
    {duration:250, easing:'cubic-bezier(.21,.65,.32,1)'});
}
workbench.addEventListener('click', () => entrance?.cancel(), {once:true});
reduced.addEventListener('change', () => { entrance?.cancel(); active.snapToStop(); });
document.getElementById('flyby')?.addEventListener('change', () => active.pause());
document.addEventListener('visibilitychange', () => { if (document.hidden) active.pause(); });
window.addEventListener('pagehide', () => { entrance?.cancel(); active.pause(); resetCopy(); });
export {};

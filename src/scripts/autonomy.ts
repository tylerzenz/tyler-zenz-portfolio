import { ideal, limited, limitedErrors, end, events, seconds, fixed, kalman, position, project, xy, type Run, type View } from '../data/autonomy';

const replay = document.querySelector<HTMLElement>('.mission-replay')!;
const play = replay.querySelector<HTMLButtonElement>('[data-play]')!;
const reset = replay.querySelector<HTMLButtonElement>('[data-reset]')!;
const slider = replay.querySelector<HTMLInputElement>('#replay-time')!;
const chart = slider.closest<HTMLElement>('.time-chart')!;
const current = replay.querySelector('[data-current]')!;
const reading = replay.querySelector<HTMLElement>('[data-track-error]')!;
const nowLabel = replay.querySelector<HTMLElement>('[data-now]')!;
const errorDot = chart.querySelector<HTMLElement>('.tracking-dot')!;
const states = replay.querySelectorAll<HTMLElement>('[data-state]');
const note = replay.querySelector('[data-note]')!;
const jumps = replay.querySelectorAll<HTMLButtonElement>('[data-frame]');
const views = replay.querySelectorAll<HTMLButtonElement>('[data-view]');
const cameras = Array.from(replay.querySelectorAll<SVGSVGElement>('[data-map]'), svg => ({
  wrapper: svg.parentElement!,
  view: svg.dataset.map as View,
  tails: svg.querySelectorAll('[data-tail]'),
  markers: [svg.querySelector('[data-ideal]')!, svg.querySelector('[data-limited]')!]
}));

let camera = cameras[0];
let frame = 0;
let playing = false;
let request = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const describe = (run:Run, t:number) => {
  if (!t) return 'At start';
  if (t >= run.samples.length) return 'Finished';
  return 'To waypoint ' + run.legs.filter(start => start <= t).length;
};
const put = (node: Element, value: string) => {
  if (node.textContent !== value) node.textContent = value;
};
function labelButton() {
  const name = playing ? 'Pause' : frame === end ? 'Replay' : frame ? 'Resume' : 'Play both';
  put(play.querySelector('span')!, name);
  play.querySelector('path')!.setAttribute('d', playing ? 'M1 1H5V15H1ZM9 1H13V15H9Z' : 'M1 1L13 8 1 15Z');
}

function render(t: number) {
  frame = Math.max(0,Math.min(end,t));
  const value = seconds(frame);
  slider.value = String(frame);
  chart.style.setProperty('--cursor',100*frame/end+'%');
  put(current, value);
  const error = limitedErrors[frame];
  const errorText = error === undefined ? 'Finished' : error.toFixed(2)+' m';
  put(reading, errorText);
  replay.toggleAttribute('data-at-start', frame === 0);
  if (nowLabel.hidden !== (error === undefined)) nowLabel.hidden = error === undefined;
  chart.style.setProperty('--error',100-25*(error ?? 0)+'%');
  errorDot.hidden = error === undefined;
  const status = [ideal,limited].map((run,i) => {
    const pt = project(position(run,frame),camera.view);
    camera.markers[i].setAttribute('transform','translate('+xy(pt)+')');
    // A short section of recorded motion gives the direction of travel
    // when the two runs share nearly the same line. No extrapolation.
    let trail = '';
    if (!reduced.matches && frame < run.samples.length) {
      for (let j = Math.max(0,frame-45); j < frame; j+=3)
        trail += (trail ? 'L' : 'M')+xy(project(run.samples[j],camera.view));
      if (trail) trail += 'L'+xy(pt);
    }
    camera.tails[i].setAttribute('d',trail);
    const state = describe(run,frame);
    put(states[i],state);
    return state;
  });
  slider.setAttribute('aria-valuetext',value+' seconds. Ideal vehicle, '+status[0]+'. Limited vehicle, '+status[1]+'. Tracking error, '+errorText);
  jumps.forEach((btn,i) => {
    const active = String(frame === events[i].frame);
    if (btn.getAttribute('aria-current') !== active) btn.setAttribute('aria-current',active);
  });
  const event = events.find(e => e.frame === frame);
  const message = frame === 0 ? 'Play both runs or drag across the chart. The blue diamond and gold ring overlap at the start.'
    : frame < ideal.samples.length ? 'The ideal vehicle follows the dashed path. The limited vehicle follows the gold path, passing the targets before returning.'
    : frame < limited.legs[3] ? 'The ideal vehicle has finished. The limited vehicle is still tracking waypoint 3.'
    : frame < events[1].frame ? 'The limited vehicle is tracking the last leg. Its reference stops at waypoint 4.'
    : 'The limited vehicle is settling at waypoint 4. It must meet both the position and speed limits before the run ends.';
  put(note, event && !playing ? event.note : message);
}

function pause() {
  playing = false;
  cancelAnimationFrame(request);
  labelButton();
}
// Share the inspected instant without adding a history entry for each sample.
function remember() {
  const url = new URL(location.href);
  if (frame) url.searchParams.set('t',seconds(frame));
  else url.searchParams.delete('t');
  history.replaceState(history.state,'',url);
}
function seek(t: number) {
  pause();
  render(t);
  labelButton();
}

// No automatic playback. Advance on the simulator clock, independently of
// display refresh, and pause when the view is no longer visible.
play.addEventListener('click', () => {
  if (playing) { seek(frame); remember(); return; }
  if (frame === end) render(0);
  const start = performance.now(), initial = frame;
  playing = true;
  labelButton();
  function tick(now:number) {
    if (!playing) return;
    const t = initial + Math.max(0,Math.floor((now-start)/5)); // 100 samples/s at 2×
    if (t >= end) { seek(end); remember(); return; }
    if (t !== frame) render(t);
    request = requestAnimationFrame(tick);
  }
  request = requestAnimationFrame(tick);
});
reset.addEventListener('click',()=>{seek(0); remember();});
slider.addEventListener('pointerdown',pause);
slider.addEventListener('input',()=>seek(slider.valueAsNumber));
slider.addEventListener('change',remember);
jumps.forEach((btn,i)=>btn.addEventListener('click',()=>{
  seek(events[i].frame);
  remember();
}));
views.forEach((btn,i)=>btn.addEventListener('click',()=>{
  camera = cameras[i];
  cameras.forEach((entry,j)=>{
    entry.wrapper.hidden = j !== i;
    views[j].setAttribute('aria-pressed',String(i===j));
  });
  render(frame);
}));
window.addEventListener('pagehide',pause);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });
reduced.addEventListener('change',()=>seek(frame));
new IntersectionObserver(entries=>{
  if (!entries[0].isIntersecting) pause();
}).observe(replay.querySelector('.sim-scene')!);

replay.querySelectorAll<HTMLElement>('.view-picker,.transport,.snapshots,.chart-track,[data-state],.current-reading,input').forEach(el=>el.hidden=false);
const at = Number(new URL(location.href).searchParams.get('t'));
seek(Number.isFinite(at) && at >= 0 && at <= end/100 ? Math.round(at*100) : 0);

const outage = document.querySelector<HTMLElement>('.outage-chart')!;
const range = outage.querySelector<HTMLInputElement>('input')!;
const time = outage.querySelector('[data-fix-time]')!;
const fixedValue = outage.querySelector('[data-fixed]')!;
const kalmanValue = outage.querySelector('[data-kalman]')!;
const track = range.closest<HTMLElement>('.time-chart')!;
function inspect(index:number) {
  range.value = String(index);
  const t = (21+index/10).toFixed(1);
  track.style.setProperty('--cursor',index+'%');
  track.style.setProperty('--fixed',100*(1-fixed[index])+'%');
  track.style.setProperty('--kalman',100*(1-kalman[index])+'%');
  put(time,t+' s');
  put(fixedValue,fixed[index].toFixed(3)+' m');
  put(kalmanValue,kalman[index].toFixed(3)+' m');
  range.setAttribute('aria-valuetext',t+' seconds. Fixed gain '+fixedValue.textContent+'. Kalman filter '+kalmanValue.textContent+'.');
}
range.addEventListener('input',()=>inspect(range.valueAsNumber));
outage.querySelector('[data-outage-peak]')!.addEventListener('click',()=>inspect(79));
range.hidden = outage.querySelector<HTMLElement>('.outage-tools')!.hidden = false;
inspect(range.valueAsNumber);

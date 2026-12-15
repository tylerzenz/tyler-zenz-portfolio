import {
  packets, firstPacket, lastPacket, packetLink, packetReading,
  packetPosition, plotPosition, y, voltageY,
} from '../data/cansat';
import { bindCopyLink } from './copy-link';

const root = document.querySelector<HTMLElement>('#packet-inspector')!;
const graph = root.querySelector<HTMLElement>('.history')!;
const range = graph.querySelector<HTMLInputElement>('input[type=range]')!;
const altitudePoint = graph.querySelector<HTMLElement>('[data-point="altitude"]')!;
const voltagePoint = graph.querySelector<HTMLElement>('[data-point="voltage"]')!;
const values = root.querySelector<HTMLElement>('[data-values]')!;
const neighbors = root.querySelector<HTMLElement>('[data-neighbors]')!;
const jumps = root.querySelectorAll<HTMLAnchorElement>('[data-jump]');
const status = root.querySelector<HTMLElement>('[data-selection-status]')!;
const prev = root.querySelector<HTMLButtonElement>('[data-prev]')!;
const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
const playLabel = play.querySelector('span')!;
const example = document.querySelector<HTMLElement>('.field-example')!;
const packetChoice = example.querySelector<HTMLSelectElement>('[data-packet-choice]')!;
const fieldPath = example.querySelector<HTMLElement>('[data-field-path]')!;
const fieldGap = example.querySelector<HTMLElement>('[data-field-gap]')!;
const fieldInput = example.querySelector<HTMLElement>('[data-field-input]')!;
const fieldOutput = example.querySelector<HTMLElement>('[data-field-output]')!;
const fieldCue = example.querySelector<HTMLElement>('[data-field-cue]')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

let selected = Number(root.dataset.initialPacket);
let timer: number | undefined;
let resumable = false;

function stop() {
  window.clearInterval(timer);
  timer = undefined;
  delete root.dataset.playing;
  playLabel.textContent = selected === lastPacket ? 'Replay' : resumable ? 'Resume' : 'Play from 1';
}

const resetCopy = bindCopyLink(root, () => {
  stop();
  const link = new URL(packetLink(root.dataset.casePath!, selected), location.origin).href;
  return { link, packet: selected };
});

function clearCues() {
  for (const el of [altitudePoint, voltagePoint, fieldCue]) {
    el.getAnimations().forEach(animation => animation.cancel());
  }
}

function select(number: number, manual = false) {
  const changed = selected !== number;
  selected = number;
  if (changed) resetCopy();
  if (manual) {
    resumable = false;
    stop();
  }
  const {row, state, altitude, voltage, note} = packetReading(number);
  root.toggleAttribute('data-missing', !row);
  graph.style.setProperty('--cursor', packetPosition(number));
  altitudePoint.hidden = voltagePoint.hidden = !row;
  if (row) {
    altitudePoint.style.top = plotPosition(y(row.altitude));
    voltagePoint.style.top = plotPosition(voltageY(row.voltage));
  }

  root.querySelector('[data-number]')!.textContent = String(number);
  root.querySelector('[data-state]')!.textContent = state;
  root.querySelector('[data-altitude]')!.textContent = altitude;
  root.querySelector('[data-voltage]')!.textContent = voltage;
  root.querySelector('[data-note]')!.textContent = note;
  values.hidden = !row;
  neighbors.hidden = !!row;
  prev.disabled = number === firstPacket;
  next.disabled = number === lastPacket;
  jumps.forEach(link => link.setAttribute('aria-current', String(Number(link.dataset.jump) === number)));

  packetChoice.value = String(number);
  fieldPath.hidden = !row;
  fieldGap.hidden = !!row;
  fieldInput.textContent = row ? '"' + row.voltage.toFixed(1) + '"' : '';
  fieldOutput.textContent = row ? voltage : '';

  // Snap to an actual position. Never tween through unrecorded sensor values.
  clearCues();
  if (manual && changed && row && !reduced.matches) {
    const timing = {duration:260, easing:'ease-out'};
    for (const point of [altitudePoint, voltagePoint]) {
      point.animate([{scale:'1.4'}, {scale:'1'}], timing);
    }
    fieldCue.animate([{opacity:1, transform:'scaleX(0)'}, {opacity:1, transform:'scaleX(1)'}, {opacity:0}], timing);
  }

  const summary = row ? `Packet ${number}, ${state}, ${altitude}, ${voltage}.` : `Packet ${number}, no reading. ${note}`;
  range.valueAsNumber = number;
  range.setAttribute('aria-valuetext', summary);
  if (manual && document.activeElement !== range) status.textContent = summary;
}

// Playback and the step buttons follow the archive. Direct selection can also visit the gap.
const nextRow = () => packets.find(row => row.number > selected);
prev.addEventListener('click', () => {
  const row = packets.filter(row => row.number < selected).at(-1);
  if (row) select(row.number, true);
});
next.addEventListener('click', () => {
  const row = nextRow();
  if (row) select(row.number, true);
});
jumps.forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  select(Number(link.dataset.jump), true);
}));
// The inspector is also an entry point from the homepage and shared packet URLs.
document.querySelectorAll('a[href="#voltage-field"], a[href="#dashboard"]').forEach(link =>
  link.addEventListener('click', stop)
);
packetChoice.addEventListener('change', () => select(Number(packetChoice.value), true));
packetChoice.addEventListener('focus', stop);
range.addEventListener('input', () => select(range.valueAsNumber, true));
range.addEventListener('keydown', event => {
  if (event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) play.click();
});

// The plot bounds, excluding the axis labels, span exactly the first and last packets.
let touch: PointerEvent | undefined;
function seek(clientX: number) {
  const box = graph.getBoundingClientRect();
  const fraction = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
  const number = firstPacket + Math.round(fraction * (lastPacket - firstPacket));
  if (selected !== number || timer !== undefined) select(number, true);
}
graph.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  graph.setPointerCapture(event.pointerId);
  if (event.pointerType === 'touch') touch = event;
  else {
    range.focus({preventScroll:true});
    seek(event.clientX);
  }
});
graph.addEventListener('pointermove', event => {
  if (!event.isPrimary || !graph.hasPointerCapture(event.pointerId)) return;
  if (touch) {
    const dx = Math.abs(event.clientX - touch.clientX);
    const dy = Math.abs(event.clientY - touch.clientY);
    if (dx < 6 || dx < dy) return;
    touch = undefined;
  }
  seek(event.clientX);
});
graph.addEventListener('pointerup', event => {
  if (!event.isPrimary || !graph.hasPointerCapture(event.pointerId)) return;
  if (touch && Math.abs(event.clientY - touch.clientY) > 6) return;
  seek(event.clientX);
});
graph.addEventListener('lostpointercapture', event => { if (event.isPrimary) touch = undefined; });

play.addEventListener('click', () => {
  if (timer !== undefined) {
    stop();
    return;
  }
  if (!resumable || selected === lastPacket) select(firstPacket);
  resumable = true;
  root.dataset.playing = '';
  playLabel.textContent = 'Pause';
  timer = window.setInterval(() => {
    const row = nextRow();
    if (row) select(row.number);
    if (selected === lastPacket) {
      resumable = false;
      stop();
      status.textContent = 'End of sample. ' + range.getAttribute('aria-valuetext');
    }
  }, 650);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', stop);
reduced.addEventListener('change', () => { stop(); clearCues(); });

select(selected);
stop();
range.hidden = false;
root.querySelector<HTMLElement>('.controls')!.hidden = false;
root.querySelector<HTMLElement>('[data-copy]')!.hidden = false;
root.querySelector<HTMLElement>('.hint')!.hidden = false;
example.querySelector<HTMLElement>('.field-picker')!.hidden = false;
example.querySelector<HTMLElement>('[data-static-packet]')!.hidden = true;
root.dataset.ready = '';

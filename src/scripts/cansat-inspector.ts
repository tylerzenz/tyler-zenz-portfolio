import { packets, initialPacket, missingPacket, lastPacket, packetLink, packetReading, plot, x, y } from '../data/cansat';

const root = document.querySelector<HTMLElement>('.inspector')!;
const graph = root.querySelector<SVGSVGElement>('.history')!;
const cursor = root.querySelector<SVGGElement>('[data-cursor]')!;
const point = root.querySelector<SVGCircleElement>('[data-point]')!;
const pin = root.querySelector<SVGTextElement>('[data-point-label]')!;
const ring = root.querySelector<SVGCircleElement>('[data-ring]')!;
const altitudeReading = root.querySelector<HTMLElement>('[data-altitude]')!;
const example = document.querySelector<HTMLElement>('.field-example')!;
const packetChoice = example.querySelector<HTMLSelectElement>('[data-packet-choice]')!;
const fieldPath = example.querySelector<HTMLElement>('[data-field-path]')!;
const fieldGap = example.querySelector<HTMLElement>('[data-field-gap]')!;
const fieldInput = example.querySelector<HTMLElement>('[data-field-input]')!;
const fieldOutput = example.querySelector<HTMLElement>('[data-field-output]')!;
const fieldCue = example.querySelector<HTMLElement>('[data-field-cue]')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const prev = root.querySelector<HTMLButtonElement>('[data-prev]')!;
const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
const note = root.querySelector<HTMLElement>('[data-note]')!;
const copy = root.querySelector<HTMLButtonElement>('[data-copy]')!;
const copyStatus = root.querySelector<HTMLElement>('[data-copy-status]')!;
const manualCopy = root.querySelector<HTMLLabelElement>('.manual-copy')!;
const linkField = manualCopy.querySelector('input')!;
const firstPacket = packets[0].number;
let selected = Number(root.dataset.initialPacket);
let timer: number | undefined;
let resumable = false;
let copyAttempt = 0;
let feedbackTimer: number | undefined;

function resetCopy() {
  copyAttempt++;
  window.clearTimeout(feedbackTimer);
  copy.textContent = 'Copy this packet';
  copyStatus.textContent = '';
  manualCopy.hidden = true;
}

copy.addEventListener('click', async () => {
  resetCopy();
  const attempt = copyAttempt;
  const number = selected;
  const url = new URL(packetLink(root.dataset.casePath!, number), location.origin).href;
  try {
    await navigator.clipboard.writeText(url);
    if (attempt !== copyAttempt) return;
    copy.textContent = `Copied packet ${number}`;
    copyStatus.textContent = `Link to packet ${number} copied.`;
    feedbackTimer = window.setTimeout(resetCopy, 2400);
  } catch {
    if (attempt !== copyAttempt) return;
    manualCopy.querySelector('[data-link-label]')!.textContent = `Copy the link to packet ${number}`;
    linkField.value = url;
    manualCopy.hidden = false;
    linkField.focus();
    linkField.select();
  }
});

function stop() {
  window.clearInterval(timer);
  timer = undefined;
  play.textContent = selected === lastPacket ? 'Replay' : resumable ? 'Resume' : 'Play from packet 1';
}
function clearSelectionCues() {
  for (const el of [ring, altitudeReading, fieldCue]) el.getAnimations().forEach(animation=>animation.cancel());
}

function select(number: number, manual = false) {
  const changed = number !== selected;
  selected = number;
  if (manual) {
    if (changed) resetCopy();
    resumable = false;
    stop();
  }
  const reading = packetReading(number);
  const {row, state, altitude, voltage} = reading;
  cursor.setAttribute('transform', `translate(${x(number)} 0)`);
  point.style.display = row ? '' : 'none';
  // Leave the rising trace clear once there is room for the label to its left.
  const pinLeft = number >= initialPacket.number;
  pin.setAttribute('x', pinLeft ? '-11' : '11');
  pin.setAttribute('text-anchor', pinLeft ? 'end' : 'start');
  pin.setAttribute('y', String(reading.pinY));
  if (row) {
    const cy = String(y(row.altitude));
    point.setAttribute('cy', cy);
    ring.setAttribute('cy', cy);
  }

  root.querySelector('[data-number]')!.textContent = String(number);
  root.querySelector('[data-state]')!.textContent = state;
  altitudeReading.textContent = altitude;
  root.querySelector('[data-voltage]')!.textContent = voltage;
  pin.textContent = reading.pinText;
  packetChoice.value = String(number);
  fieldPath.hidden = !row;
  fieldGap.hidden = Boolean(row);
  fieldInput.textContent = row ? '"' + row.voltage.toFixed(1) + '"' : '';
  fieldOutput.textContent = row ? voltage : '';
  clearSelectionCues();
  if (manual && changed && row && !reduced.matches) {
    const timing = {duration:360, easing:'ease-out'};
    ring.animate([{opacity:0.8,transform:'scale(1)'},{opacity:0,transform:'scale(1.8)'}], timing);
    altitudeReading.animate([{color:'#fff4dc'},{color:'#e1c698'}], timing);
    fieldCue.animate([{opacity:1,transform:'scaleX(0)'},{opacity:1,transform:'scaleX(1)'},{opacity:0,transform:'scaleX(1)'}], timing);
  }
  note.textContent = reading.note;

  prev.disabled = number === firstPacket;
  next.disabled = number === lastPacket;
  const summary = row ? `Packet ${number}, ${state}, ${altitude}, ${voltage}.` : `Packet ${number}, no reading. ${reading.note}`;
  graph.setAttribute('aria-valuenow', String(number));
  graph.setAttribute('aria-valuetext', summary);
  if (manual) root.querySelector('[data-selection-status]')!.textContent = summary;
}

const nextRow = () => packets.find(row => row.number > selected);
prev.addEventListener('click', () => {
  const earlier = packets.filter(row => row.number < selected);
  if (earlier.length) select(earlier[earlier.length - 1].number, true);
});
next.addEventListener('click', () => {
  const row = nextRow();
  if (row) select(row.number, true);
});
root.querySelector('[data-gap]')!.addEventListener('click', () => select(missingPacket, true));
packetChoice.addEventListener('change', () => select(Number(packetChoice.value), true));
packetChoice.addEventListener('focus', () => { if (timer !== undefined) stop(); });

graph.addEventListener('click', event => {
  const matrix = graph.getScreenCTM();
  if (!matrix) return;
  const location = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  if (location.y < plot.top - 8 || location.y > plot.bottom + 24 ||
      location.x < plot.left - 8 || location.x > plot.right + 8) return;
  const fraction = (location.x - plot.left) / (plot.right - plot.left);
  const number = firstPacket + Math.round(fraction * (lastPacket - firstPacket));
  select(Math.min(lastPacket, Math.max(firstPacket, number)), true);
});
graph.addEventListener('keydown', event => {
  const positions: Record<string, number> = {
    ArrowLeft: selected - 1, ArrowDown: selected - 1,
    ArrowRight: selected + 1, ArrowUp: selected + 1,
    Home: firstPacket, End: lastPacket,
  };
  if (!(event.key in positions)) return;
  event.preventDefault();
  select(Math.min(lastPacket, Math.max(firstPacket, positions[event.key])), true);
});

play.addEventListener('click', () => {
  if (timer !== undefined) {
    stop();
    return;
  }
  if (!resumable || selected === lastPacket) select(firstPacket);
  resumable = true;
  play.textContent = 'Pause';
  timer = window.setInterval(() => {
    const row = nextRow();
    if (row) select(row.number);
    if (selected === lastPacket) {
      resumable = false;
      stop();
    }
  }, 650);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
window.addEventListener('pagehide', () => { stop(); resetCopy(); });
reduced.addEventListener('change', () => { stop(); clearSelectionCues(); });

graph.setAttribute('role', 'slider');
graph.setAttribute('tabindex', '0');
graph.removeAttribute('aria-labelledby');
graph.setAttribute('aria-label', 'Inspect packet by number');
graph.setAttribute('aria-valuemin', String(firstPacket));
graph.setAttribute('aria-valuemax', String(lastPacket));
select(selected);
stop();
root.querySelector<HTMLElement>('.controls')!.hidden = false;
root.querySelector<HTMLElement>('.packet-tools')!.hidden = false;
root.querySelector<HTMLElement>('.hint')!.hidden = false;
example.querySelector<HTMLElement>('.field-picker')!.hidden = false;
example.querySelector<HTMLElement>('[data-static-packet]')!.hidden = true;

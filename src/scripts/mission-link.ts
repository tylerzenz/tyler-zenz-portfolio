import { bursts, missionEnd, phases, seconds } from '../data/lunar';

type View = 'spacecraft' | 'torque';

// Retain the short links from the homepage and the results section.
export function readMoment(params: URLSearchParams) {
  const burst = bursts.find(b => String(b.time) === params.get('burst'));
  const phase = phases.find(p => p.id === params.get('phase'));
  const raw = params.get('t') ?? '';
  const t = /^\d{1,4}$/.test(raw) && Number(raw) <= missionEnd ? Number(raw) : 0;
  const time = burst?.time ?? phase?.start ?? t;
  const view = params.get('view');
  const selectedView: View = view === 'spacecraft' || view === 'torque'
    ? view : burst ? 'torque' : 'spacecraft';
  return { time, view: selectedView, phase: burst ? undefined : phase };
}

function momentLink(time: number, view?: string) {
  // Use the current host for local review and production. Drop unrelated query parameters.
  const url = new URL(location.pathname, location.origin);
  const phase = phases.find(p => p.start === time);
  const burst = bursts.find(b => b.time === time);
  if (phase) url.searchParams.set('phase', phase.id);
  else url.searchParams.set(burst ? 'burst' : 't', String(time));
  if (view && view !== (burst ? 'torque' : 'spacecraft')) url.searchParams.set('view', view);
  url.hash = 'mission';
  return url.href;
}

export function bindMomentLink(root: HTMLElement, currentTime: () => number) {
  const button = root.querySelector<HTMLButtonElement>('[data-copy-moment]')!;
  const caption = button.querySelector('span')!;
  const status = root.querySelector<HTMLElement>('[data-copy-status]')!;
  const manual = root.querySelector<HTMLLabelElement>('[data-manual-link]')!;
  const field = manual.querySelector('input')!;
  let timer: number | undefined;
  let attempt = 0;

  function reset() {
    attempt++;
    window.clearTimeout(timer);
    caption.textContent = 'Copy link';
    status.textContent = '';
    manual.hidden = true;
  }

  button.addEventListener('click', async () => {
    reset();
    const id = attempt;
    const time = currentTime();
    // Both panels are visible on desktop. Only the phone has an explicit view choice.
    const phone = root.querySelector<HTMLElement>('.view-picker')!.offsetWidth > 0;
    const link = momentLink(time, phone ? root.dataset.view : undefined);
    try {
      await navigator.clipboard.writeText(link);
      if (attempt !== id) return;
      caption.textContent = 'Copied';
      status.textContent = `Link copied for ${seconds(time)} seconds.`;
      timer = window.setTimeout(reset, 2200);
    } catch {
      if (attempt !== id) return;
      manual.querySelector('span')!.textContent = `Copy the link to ${seconds(time)} seconds`;
      field.value = link;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape') { reset(); button.focus(); }
  });
  root.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('button') && !button.contains(event.target)) reset();
  });
  root.querySelector('#mission-time')!.addEventListener('input', reset);
  window.addEventListener('pagehide', reset);
}

import { bindCopyLink } from './copy-link';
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
  bindCopyLink(root, () => {
    const time = currentTime();
    // Both panels are visible on desktop. Only the phone has an explicit view choice.
    const phone = root.querySelector<HTMLElement>('.view-picker')!.offsetWidth > 0;
    return { link: momentLink(time, phone ? root.dataset.view : undefined), seconds: seconds(time) };
  });
}

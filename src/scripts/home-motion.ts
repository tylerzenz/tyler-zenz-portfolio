// Content, fragment navigation and history work before this enhancement runs.
const drawings = document.querySelector<HTMLElement>('.phase-study')!;
const firstFace = drawings.querySelector('svg')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
let consumed = Boolean(reduced.matches || location.hash || scrollY || navigationEntry?.type === 'back_forward');
let pending = false;
let lastY = scrollY;
let lastFrame = performance.now();

function finishSequence() {
  consumed = true;
  drawings.removeAttribute('data-sequence');
}

function onFrame(now: number) {
  pending = false;
  const distance = scrollY - lastY;
  const elapsed = Math.max(12, Math.min(now - lastFrame, 64));
  lastY = scrollY;
  lastFrame = now;
  // A fling or a large jump should land on an already finished drawing.
  const travel = Math.abs(distance);
  if (travel > innerHeight * .24 || (travel > 52 && travel / elapsed > 2.6)) {
    finishSequence();
    return;
  }
  if (consumed || distance <= 0 || scrollY < 16) return;
  const face = firstFace.getBoundingClientRect();
  if (face.top <= innerHeight * .82 && face.bottom > 0) {
    consumed = true;
    drawings.setAttribute('data-sequence', '');
  }
}

addEventListener('scroll', () => {
  if (!pending && !reduced.matches) {
    pending = true;
    requestAnimationFrame(onFrame);
  }
}, {passive:true});
document.querySelector('.work-link')!.addEventListener('click', finishSequence);
addEventListener('hashchange', finishSequence);
addEventListener('pagehide', finishSequence);
addEventListener('pageshow', event => {
  if (event.persisted || scrollY > 0 || location.hash) finishSequence();
  lastY = scrollY;
});
reduced.addEventListener('change', () => {
  if (reduced.matches) finishSequence();
});

// Keep the photo visible on direct visits, history navigation and touch devices.
const portrait = document.querySelector<HTMLImageElement>('.home-bio .launch-portrait img');
if (portrait && !consumed && 'IntersectionObserver' in window &&
    matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .12) return;
    observer.disconnect();
    if (!reduced.matches && portrait.complete && entry.boundingClientRect.top > innerHeight * .48) {
      const clear = () => portrait.removeAttribute('data-arriving');
      portrait.addEventListener('animationend', clear, {once:true});
      portrait.addEventListener('animationcancel', clear, {once:true});
      portrait.dataset.arriving = '';
    }
  }, {threshold: .12});
  observer.observe(portrait);
  addEventListener('pagehide', () => observer.disconnect(), {once:true});
  addEventListener('hashchange', () => observer.disconnect(), {once:true});
}

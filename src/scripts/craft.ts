import { phases } from '../data/lunar';

// Square body cross-section with four 60 × 180 faces. Local +b₃ stays upright.
// Orthographic projection; the fixed target direction tilts slightly toward the reader.
export function spacecraft(svg: SVGSVGElement, reduced: MediaQueryList) {
  const faces = [...svg.querySelectorAll<SVGGElement>('[data-surface]')];
  const top = svg.querySelector<SVGGElement>('[data-top]')!;
  const vector = svg.querySelector<SVGGElement>('[data-vector]')!;
  const depth = .32;
  const vertical = Math.sqrt(1 - depth * depth);
  let angle = 0;
  let frame = 0;

  function project(yaw: number) {
    const c = Math.cos(yaw - .55), s = Math.sin(yaw - .55);
    faces.forEach((face, index) => {
      const normal = index * Math.PI / 2 + yaw - .55;
      const nx = Math.cos(normal), ny = Math.sin(normal);
      face.style.display = ny < -0.0001 ? '' : 'none';
      // Map each flat face's horizontal tangent and vertical edge onto the screen.
      face.setAttribute('transform', `matrix(${-ny} ${-depth*nx} 0 ${vertical} ${125+30*(nx+ny)} ${111-90*vertical-30*depth*(ny-nx)})`);
    });
    top.setAttribute('transform', `matrix(${c} ${-depth*s} ${-s} ${-depth*c} ${125-30*(c-s)} ${111-90*vertical+30*depth*(s+c)})`);
  }

  return (phase: typeof phases[number], animate: boolean) => {
    cancelAnimationFrame(frame);
    const start = angle;
    const delta = Math.atan2(Math.sin(phase.angle-start), Math.cos(phase.angle-start));
    const startTime = performance.now();
    faces.forEach(face => face.toggleAttribute('data-active', face.dataset.surface === phase.surface));
    svg.setAttribute('aria-label', `Illustrative turn: ${phase.face} on ${phase.axis} toward ${phase.target}`);
    svg.querySelector('[data-axis]')!.textContent = phase.axis;
    svg.querySelector('[data-target]')!.textContent = phase.target;

    function draw(now: number) {
      const t = animate && !reduced.matches ? Math.min(1, Math.max(0, (now-startTime)/480)) : 1;
      angle = start + delta*t*t*(3-2*t);
      project(angle);
      vector.style.visibility = t === 1 ? 'visible' : 'hidden';
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(startTime);
  };
}

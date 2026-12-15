import { phases } from '../data/lunar';

// Orthographic view of Figure 1's 10 × 10 × 30 cm body, at 6 drawing units/cm.
// A single target direction makes the phase poses comparable. These turns are illustrative.
const halfWidth = 30;
const halfHeight = halfWidth * 3;
const depth = .32;
const vertical = Math.sqrt(1 - depth * depth);
const azimuth = .88;
const targetX = Math.cos(azimuth);
const targetY = depth * Math.sin(azimuth);

export function spacecraft(svg: SVGSVGElement, reduced: MediaQueryList) {
  const faces = [...svg.querySelectorAll<SVGGElement>('[data-surface]')].map(surface => ({
    surface, shade: surface.querySelector<SVGRectElement>('[data-shade]')!
  }));
  const top = svg.querySelector<SVGGElement>('[data-top]')!;
  const targets = [...svg.querySelectorAll<SVGGElement>('[data-destination]')];
  const center = [92,108];
  // Roll the camera view so the projected face normal is horizontal when pointing.
  const roll = -Math.atan2(targetY, targetX) * 180 / Math.PI;
  const origin = center[0] + halfWidth * Math.hypot(targetX, targetY);
  svg.querySelector('[data-body]')!.setAttribute('transform', `translate(${center.join(' ')}) rotate(${roll})`);
  svg.querySelector('[data-origin]')!.setAttribute('transform', `translate(${origin} ${center[1]})`);
  svg.querySelector('[data-ray]')!.setAttribute('d', `M${origin} ${center[1]}H261m-10-6 10 6-10 6`);
  let angle = 0;
  let frame = 0;

  function project(yaw: number) {
    const c = Math.cos(yaw - azimuth), s = Math.sin(yaw - azimuth);
    const z = -halfHeight * vertical;
    faces.forEach(({surface,shade}, index) => {
      const normal = index * Math.PI / 2 + yaw - azimuth;
      const nx = Math.cos(normal), ny = Math.sin(normal);
      surface.style.display = ny < -0.0001 ? '' : 'none';
      if (ny >= -0.0001) return;
      // Each face spans the horizontal tangent (-ny, nx) and the vertical edge.
      const x = halfWidth*(nx+ny), y = z + depth*halfWidth*(nx-ny);
      surface.setAttribute('transform', `matrix(${-ny} ${-depth*nx} 0 ${vertical} ${x} ${y})`);
      // Fixed illustration lighting, independent of simulated Sun direction.
      const light = Math.max(0, .72*nx - .69*ny);
      shade.setAttribute('opacity', String(.52 * (1 - light)));
    });
    top.setAttribute('transform', `matrix(${c} ${-depth*s} ${-s} ${-depth*c} ${-halfWidth*(c-s)} ${z+depth*halfWidth*(s+c)})`);
  }

  return (phase: typeof phases[number], animate: boolean) => {
    cancelAnimationFrame(frame);
    const start = angle;
    const delta = Math.atan2(Math.sin(phase.angle-start), Math.cos(phase.angle-start));
    const startTime = performance.now();
    faces.forEach(({surface}) => surface.toggleAttribute('data-active', surface.dataset.surface === phase.surface));
    targets.forEach(target => target.toggleAttribute('data-current', target.dataset.destination === phase.id));
    svg.setAttribute('aria-label', `Illustrative turn: ${phase.face} on ${phase.axis} toward ${phase.target}`);
    svg.querySelector('[data-part]')!.textContent = phase.face;
    svg.querySelector('[data-axis]')!.textContent = phase.axis;
    svg.querySelector('[data-target]')!.textContent = phase.target;

    function draw(now: number) {
      const t = animate && !reduced.matches ? Math.min(1, Math.max(0, (now-startTime)/480)) : 1;
      angle = start + delta*t*t*(3-2*t);
      project(angle);
      svg.toggleAttribute('data-turning', t < 1);
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(startTime);
  };
}

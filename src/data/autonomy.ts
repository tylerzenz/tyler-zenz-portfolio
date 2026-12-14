// Numeric output of the published simulator. See scripts/extract-autonomy.mjs.
import results from './autonomy-results.json';

export const repository = 'https://github.com/tylerzenz/autonomy-simulator-cpp';
export const source = repository + '/blob/9c14aaa9390bff68a8a10d31057f2d51494dba5b/';
// Undo the two integer differences in the importer before projecting the
// positions. Each XYZ triplet still represents one recorded 0.01 s step.
function unpack({ xyzSecondDifferences, finish, legs }: typeof results.ideal) {
  const position = [0, 0, 0], step = [0, 0, 0];
  const samples: number[][] = [];
  for (let i = 0; i < xyzSecondDifferences.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      step[axis] += xyzSecondDifferences[i + axis];
      position[axis] += step[axis];
    }
    samples.push(position.map(n => n / 100000));
  }
  return { samples, finish, legs };
}
export const ideal = unpack(results.ideal);
export const limited = unpack(results.limited);
export const { limitedErrors, peak, fixed, kalman } = results;
export const end = limited.samples.length;
export const seconds = (frame: number) => (frame / 100).toFixed(2);
export const events = [
  { frame: ideal.samples.length, name: 'Ideal finish', note: 'The ideal vehicle has reached all four waypoints. The limited vehicle is still approaching waypoint 3.' },
  { frame: peak, name: 'Peak error', note: 'The limited vehicle has overshot waypoint 4 by 3.50 m. Its reference has already stopped at the target.' },
  { frame: end, name: 'Limited finish', note: 'The limited vehicle has returned and slowed enough to finish, 17.07 seconds after the ideal vehicle.' }
];
export type Run = typeof ideal;
export type View = 'oblique' | 'top';
export const goals = [[0,0,0], [4,3,2], [8,-1,5], [3,-5,1], [-2,2,4]];
export const position = (run: Run, frame: number) => run.samples[frame] ?? run.finish;

// A single orthographic projection for both runs. An isometric-looking view
// reveals height, and the plan view preserves distances in the XY plane.
const az = 72 * Math.PI / 180, el = 46 * Math.PI / 180;
export function project([x,y,z]: number[], view: View) {
  const u = -Math.sin(az)*x + Math.cos(az)*y;
  const v = Math.cos(az)*x + Math.sin(az)*y;
  return view === 'top' ? [580 + 44*u, 284 + 44*v] :
    [610 + 60*u, 312 + 60*(Math.sin(el)*v - Math.cos(el)*z)];
}
export const xy = (point: number[]) => point.slice(0,2).map(n => +n.toFixed(2)).join(',');

// Simplify the SVG strokes in screen space only. The replay cursor always
// reads the original 100 Hz samples, including at reversals along a straight leg.
export function stroke(points: number[][], tolerance = .32) {
  const path = ['M' + xy(points[0])];
  function segment(first: number, last: number) {
    const [x,y] = points[first], dx = points[last][0]-x, dy = points[last][1]-y;
    const length2 = dx*dx + dy*dy;
    let error = tolerance*tolerance, split = -1;
    for (let i=first+1; i<last; i++) {
      const px = points[i][0]-x, py = points[i][1]-y;
      const t = length2 ? Math.min(1,Math.max(0,(px*dx+py*dy)/length2)) : 0;
      const distance2 = (px-t*dx)**2 + (py-t*dy)**2;
      if (distance2 > error) { error = distance2; split = i; }
    }
    if (split < 0) path.push('L' + xy(points[last]));
    else { segment(first,split); segment(split,last); }
  }
  segment(0,points.length-1);
  return path.join('');
}

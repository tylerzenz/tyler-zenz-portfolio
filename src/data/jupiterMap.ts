import type {JupiterRouteId} from './jupiter';

type Stop = {
  x: number; y: number; label: string; labelX: number; labelY: number;
  body: 'earth' | 'venus' | 'burn' | 'arrival';
  align?: 'start' | 'middle' | 'end';
};
type Leg = {to: Stop; curve: string; arrow: [number,number,number]};

// Compressed illustration coordinates shared by the homepage and explorer.
// Each leg ends at exactly the same point used to draw its encounter marker.
const departure: Stop = {x:99, y:152, body:'earth', label:'Earth departure', labelX:47, labelY:149};
const arrival: Stop = {x:344, y:63, body:'arrival', label:'Jupiter’s orbit', labelX:347, labelY:41};
const earthReturn: Stop = {x:225, y:187, body:'earth', label:'Earth flyby', labelX:247, labelY:219};
const outward: Leg = {to:arrival, curve:'C265 210 341 167', arrow:[298.4,172.6,-41]};

function diagram(segments: Leg[]) {
  const stops = [departure, ...segments.map(leg => leg.to)];
  const start = (stop: Stop) => 'M' + stop.x + ' ' + stop.y;
  const curves = segments.map(({curve, to}) => curve + ' ' + to.x + ' ' + to.y);
  const legs = curves.map((curve,i) => start(stops[i]) + ' ' + curve);
  return {
    stops, legs, arrows:segments.map(leg => leg.arrow), path:start(departure) + ' ' + curves.join(' '),
    inward: segments[0].to.body === 'venus' ? legs[0] : undefined,
  };
}

export const routeMaps = {
  direct: diagram([
    {to:arrival, curve:'C126 233 239 265 313 189 C350 150 360 100', arrow:[348.4,125.3,-77]},
  ]),
  earth: diagram([
    {to:{x:117, y:224, body:'burn', label:'Deep-space burn', labelX:117, labelY:249}, curve:'C83 187 81 213', arrow:[88.5,197,81]},
    {to:earthReturn, curve:'C157 249 200 223', arrow:[176.6,228.4,-23]},
    outward,
  ]),
  venus: diagram([
    {to:{x:144, y:96, body:'venus', label:'Venus', labelX:128, labelY:84, align:'end'}, curve:'Q103 112', arrow:[112.3,118,-51]},
    {to:{x:214, y:56, body:'earth', label:'Earth flyby 1', labelX:214, labelY:30}, curve:'C161 76 187 57', arrow:[175.3,68.9,-32]},
    {to:{...earthReturn, label:'Earth flyby 2'}, curve:'C275 49 298 152', arrow:[269.8,105.8,82]},
    outward,
  ]),
} satisfies Record<JupiterRouteId, ReturnType<typeof diagram>>;

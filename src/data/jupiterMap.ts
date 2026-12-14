import type {routes} from './jupiter';

type RouteId = typeof routes[number]['id'];
type Stop = {
  x: number; y: number; label: string; labelX: number; labelY: number;
  align?: 'start' | 'middle' | 'end';
};

// Designed on compressed concentric orbits; these are diagram coordinates.
const departure: Stop = {x: 99, y: 152, label: 'Earth departure', labelX: 89, labelY: 173, align: 'middle'};
const arrival: Stop = {x: 344, y: 63, label: 'Jupiter’s orbit', labelX: 344, labelY: 45};
const earthReturn = {x: 225, y: 187, labelX: 229, labelY: 212};
const outwardLeg = 'C265 210 341 167 344 63';
const inwardLeg = 'M99 152 Q103 112 144 96';
const outwardArrow = {x: 298, y: 173, angle: -41};
type Arrow = {x: number; y: number; angle: number; inward?: boolean};

export const routeMaps: Record<RouteId, {path: string; inward?: string; stops: Stop[]; arrows: Arrow[]}> = {
  direct: {
    path: 'M99 152 C126 233 239 265 313 189 C350 150 360 100 344 63',
    stops: [departure, arrival],
    arrows: [{x: 348, y: 126, angle: -81}],
  },
  earth: {
    path: 'M99 152 C83 187 81 213 117 224 C157 249 200 223 225 187 ' + outwardLeg,
    stops: [departure, {x: 117, y: 224, label: 'Deep-space burn', labelX: 108, labelY: 244}, {...earthReturn, label: 'Earth flyby'}, arrival],
    arrows: [outwardArrow],
  },
  venus: {
    path: inwardLeg + ' C161 76 187 57 214 56 C275 49 298 152 225 187 ' + outwardLeg,
    inward: inwardLeg,
    arrows: [{x: 112.25, y: 118, angle: -51, inward: true}, outwardArrow],
    stops: [departure, {x: 144, y: 96, label: 'Venus', labelX: 137, labelY: 84, align: 'end'},
      {x: 214, y: 56, label: 'Earth flyby 1', labelX: 214, labelY: 36},
      {...earthReturn, label: 'Earth flyby 2'}, arrival],
  },
};

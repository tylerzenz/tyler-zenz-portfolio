export const aircraftFigures = {
  open: {
    number: 2, file: 'aircraft/open-loop.png', title: 'State histories without feedback',
    alt: 'Four traces over 100 seconds: sideslip and bank angle in degrees, roll and yaw rates in degrees per second. Both conditions oscillate and decay slowly. The red Mach 0.8 roll-rate and bank-angle excursions are larger.'
  },
  closed: {
    number: 3, file: 'aircraft/closed-loop.png', title: 'State histories with rudder feedback',
    alt: 'Same four states over 20 seconds. Both conditions approach zero. In the bottom bank-angle panel the red Mach 0.8 trace dips to about −6 degrees and overshoots, while the blue Mach 0.7 trace retains a small positive offset for longer.'
  },
  rudder: {
    number: 4, file: 'aircraft/rudder-command.png', title: 'Commanded rudder deflection',
    alt: 'Rudder command in degrees versus time from 0 to 20 seconds. Both traces start at −5 degrees, switch to +5, return to −5, then make a smaller positive correction and approach zero. Dashed lines mark the two deflection limits.'
  }
};

// Pixel coordinates of the printed ticks in the approved 1120 × 840 report images.
// Calibration uses axis ticks, independently of the colored traces.
export const aircraftPanels = {
  open: {
    heading: 'Without feedback', figure: aircraftFigures.open, seconds: 100,
    zeroY: 681.5, pixelsPerDegree: 6.65, cropTop: 611, cropBottom: 752,
    reading: 'At Mach 0.8 the first swing reaches about −10°. In the full record, oscillations remain visible tens of seconds later.',
  },
  closed: {
    heading: 'With rudder feedback', figure: aircraftFigures.closed, seconds: 20,
    zeroY: 637.5, pixelsPerDegree: (747.5 - 637.5) / 6, cropTop: 611, cropBottom: 752,
    reading: 'At Mach 0.8 the first swing reaches about −6°. A smaller overshoot follows, then the bank angle returns close to zero.',
  },
  rudder: {
    heading: 'Commanded deflection', figure: aircraftFigures.rudder, seconds: 20,
    zeroY: 405.5, pixelsPerDegree: 34.25, cropTop: 222, cropBottom: 588,
    reading: 'Both commands reach the dashed ±5° limits, reverse, then taper toward zero after a smaller correction.',
  },
} as const;

// Centerline of the red command in Figure 4, traced in report-image pixels.
// The first four seconds occupy x = 146 through 319.6 on the 20 s axis.
// These are approximate drawing coordinates, not simulation time samples.
export const rudderExcerpt = {
  figure: aircraftFigures.rudder.number,
  points: [[146,577], [192,577], [193.5,234], [275,234], [277.5,577], [319.6,577]],
} as const;

// Figure 4 in the same image coordinates. Trace the first 6 seconds to keep
// steep slopes narrow when magnified. At x = 406.4 the report ink takes over.
// Black limit dashes obscure sections where the two commands coincide.
export const commandDetail = {
  right: 406.4,
  lowMach: 'M146 577H198L200 234H293L297 577H356L360.8 390L362.6 350L368.5 308L375 322L380 336L385 353L390 366L396 378L402 386L406.4 389',
  highMach: 'M146 577H192L193.5 234H275L277.5 577H335L339 390L341 350L343 308L349 302L361 339L376 370L392 386L406.4 395',
  overlap: 'M146 577H192M200 234H275M297 577H335',
} as const;

// Approximate center of the red bank-angle trace in Figure 3, in image pixels.
// Columns are 0.25 s apart (146 + t * 868/20). Interpolate for the rear view
// and its marker only. The bank chart itself still uses the original plot.
const bankRows = [
  637.5, 645, 659, 680, 700.5, 721.5, 737.5, 744,
  746, 736.5, 722, 704.5, 682, 661, 641.5, 629,
  620, 616, 614.5, 615.5, 617.5, 619.5, 621.5, 623.5,
  625.5, 627.5, 629.5, 631.5, 632.5, 634, 635.5, 636,
  636.5, 637.5, 637.5, 638.5, 638.5, 638.5, 638.5, 638.5,
  638.5, 638.5, 638.5, 638.5, 638.5, 638.5, 637.5
];

export function illustratedBank(time: number) {
  // From 11.5 s to 20 s the red trace is indistinguishable from the zero line.
  const column = Math.min(Math.max(time * 4, 0), bankRows.length - 1);
  const lo = Math.floor(column);
  const row = bankRows[lo] + (bankRows[Math.ceil(column)] - bankRows[lo]) * (column - lo);
  const {zeroY, pixelsPerDegree} = aircraftPanels.closed;
  return (zeroY - row) / pixelsPerDegree;
}

export const peakBankTime = 2;
// At the three selected instants both commands are on the printed ±5° limits.
// Show a single point when they overlap. Do not interpolate between reversals.
export const gustMoments = [
  {time: 0.5, label: 'Initial response', limits: [-5], note: 'Both commands start at −5°. The aircraft banks more steeply at Mach 0.8.'},
  {time: peakBankTime, label: 'Maximum bank', limits: [5], note: 'At Mach 0.8 the bank reaches about −6°. The command has already reversed to +5°.'},
  {time: 3.2, label: 'Opposite commands', limits: [-5, 5], note: 'Both bank angles move toward zero. The commands are −5° at Mach 0.8 and +5° at Mach 0.7.'},
] as const;

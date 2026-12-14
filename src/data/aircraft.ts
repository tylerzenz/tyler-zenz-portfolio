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

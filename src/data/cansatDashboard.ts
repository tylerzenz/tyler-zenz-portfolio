// These are field names and plot positions, independent of the four-field archive sample.
type Group = {
  name: string;
  short: string;
  quantity: string;
  fields: { key: string; axis: string }[];
};

function axes(prefix: string) {
  return ['Roll', 'Pitch', 'Yaw'].map(axis => ({key: prefix + '_' + axis[0], axis}));
}

export const measurements = {
  rotation: {
    name: 'Rotation rate', short: 'Rotation', quantity: 'Around the Z axis',
    fields: [{key:'ROT_Z', axis:'Z axis'}],
  },
  tilt: {
    name: 'Tilt angles', short: 'Tilt', quantity: 'Along X and Y',
    fields: [{key:'TILT_X', axis:'X axis'}, {key:'TILT_Y', axis:'Y axis'}],
  },
  gyro: {name:'Gyroscope', short:'Gyro', quantity:'Rate of rotation', fields:axes('GYRO')},
  accel: {name:'Accelerometer', short:'Accel', quantity:'Acceleration', fields:axes('ACCEL')},
  mag: {name:'Magnetometer', short:'Mag', quantity:'Magnetic field', fields:axes('MAG')},
} satisfies Record<string, Group>;

export const groups = {
  legacy: ['rotation','tilt'],
  current: ['gyro','accel','mag'],
} as const;

type Measurement = keyof typeof measurements;
type Layout = {
  id: string;
  label: string;
  date: string;
  era: keyof typeof groups;
  description: string;
  plots: {group: Measurement; axes: string}[];
  otherPlots: number;
};

// The team’s Dash layouts fill four columns in row order. The last revision
// uses only the first two positions in row four. Unrelated plots stay muted.
export const layouts: Layout[] = [
  {
    id:'original', label:'Original', date:'2024', era:'legacy',
    description:'Our dashboard put rotation rate on one plot and both tilt angles on another.',
    otherPlots:6,
    plots:[{group:'rotation', axes:'Z'}, {group:'tilt', axes:'X · Y'}],
  },
  {
    // In this two-row revision, titles listed three axes but only the
    // roll traces were active. The receiver already mapped all nine fields.
    id:'roll', label:'Roll only', date:'Apr 8, 2025', era:'current',
    description:'The receiver read all nine fields. Only the roll axis of each sensor appeared on the dashboard.',
    otherPlots:5,
    plots:groups.current.map(group => ({group, axes:'Roll'})),
  },
  {
    id:'separate', label:'All axes', date:'Apr 9, 2025', era:'current',
    description:'I gave each axis its own plot. The dashboard grew from two rows to four.',
    otherPlots:5,
    plots:groups.current.flatMap(group => measurements[group].fields.map(({axis}) => ({group, axes:axis}))),
  },
];

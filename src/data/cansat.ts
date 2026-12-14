// Four approved fields from the archive sample. Packet number is the horizontal coordinate.
export const stateNames = {
  LAUNCH_WAIT: 'Launch wait',
  ASCENT: 'Ascent',
  ROCKET_SEPARATION: 'Rocket separation',
  DESCENT: 'Descent',
};
export interface Packet {
  number: number;
  state: keyof typeof stateNames;
  altitude: number;
  voltage: number;
}

export const packets: Packet[] = [
  { number: 1, state: 'LAUNCH_WAIT', altitude: 3.3, voltage: 4.7 },
  { number: 2, state: 'LAUNCH_WAIT', altitude: 3.3, voltage: 4.7 },
  { number: 3, state: 'LAUNCH_WAIT', altitude: 3.3, voltage: 4.7 },
  { number: 4, state: 'LAUNCH_WAIT', altitude: 3.3, voltage: 4.6 },
  { number: 5, state: 'LAUNCH_WAIT', altitude: 0.0, voltage: 4.6 },
  { number: 6, state: 'LAUNCH_WAIT', altitude: 0.0, voltage: 4.6 },
  { number: 7, state: 'LAUNCH_WAIT', altitude: 0.0, voltage: 4.6 },
  { number: 8, state: 'LAUNCH_WAIT', altitude: 0.3, voltage: 4.6 },
  { number: 9, state: 'ASCENT', altitude: 25.6, voltage: 4.6 },
  { number: 10, state: 'ASCENT', altitude: 59.8, voltage: 4.5 },
  { number: 11, state: 'ASCENT', altitude: 98.3, voltage: 4.5 },
  { number: 12, state: 'ASCENT', altitude: 172.9, voltage: 4.5 },
  { number: 13, state: 'ASCENT', altitude: 245.1, voltage: 4.5 },
  { number: 14, state: 'ASCENT', altitude: 301.2, voltage: 4.5 },
  { number: 15, state: 'ASCENT', altitude: 378.4, voltage: 4.5 },
  { number: 16, state: 'ASCENT', altitude: 456.8, voltage: 4.4 },
  { number: 17, state: 'ASCENT', altitude: 521.7, voltage: 4.4 },
  { number: 18, state: 'ASCENT', altitude: 589.6, voltage: 4.4 },
  { number: 19, state: 'ASCENT', altitude: 658.3, voltage: 4.4 },
  { number: 20, state: 'ASCENT', altitude: 722.4, voltage: 4.4 },
  { number: 21, state: 'ASCENT', altitude: 723.6, voltage: 4.4 },
  { number: 22, state: 'ROCKET_SEPARATION', altitude: 722.3, voltage: 4.3 },
  { number: 23, state: 'ROCKET_SEPARATION', altitude: 721.1, voltage: 4.3 },
  { number: 25, state: 'ROCKET_SEPARATION', altitude: 718.6, voltage: 4.3 },
  { number: 26, state: 'ROCKET_SEPARATION', altitude: 716.9, voltage: 4.2 },
  { number: 27, state: 'DESCENT', altitude: 706.3, voltage: 4.2 },
  { number: 28, state: 'DESCENT', altitude: 695.1, voltage: 4.1 },
  { number: 29, state: 'DESCENT', altitude: 682.3, voltage: 4.1 },
  { number: 30, state: 'DESCENT', altitude: 666.2, voltage: 4.1 },
];

export const missingPacket = 24;
export const initialPacket = packets.find(row => row.state === 'ASCENT')!;
export const lastPacket = packets[packets.length - 1].number;
export const packetNumbers = [...packets.map(row => row.number), missingPacket].sort((a, b) => a - b);
export const packetLink = (casePath: string, number: number) => `${casePath}packet/${number}/#packet-inspector`;

const beforeGap = packets.find(row => row.number === missingPacket - 1)!;
const afterGap = packets.find(row => row.number === missingPacket + 1)!;
export const gapNote = `Packet ${beforeGap.number} recorded ${beforeGap.altitude.toFixed(1)} m and packet ${afterGap.number} recorded ${afterGap.altitude.toFixed(1)} m. The sample doesn’t tell us why packet ${missingPacket} is missing.`;

export function packetReading(number: number) {
  const index = packets.findIndex(row => row.number === number);
  const row: Packet | undefined = packets[index];
  const previous: Packet | undefined = packets[index - 1];
  let note = gapNote;
  if (row) {
    if (number === initialPacket.number) {
      note = 'Packet 9 is the first row marked Ascent. Packet 8 still reports Launch wait.';
    } else if (number === lastPacket) {
      note = 'The sample ends here, during descent.';
    } else if (!previous) {
      note = 'The sample begins here, in Launch wait.';
    } else if (previous.state !== row.state) {
      note = `Packet ${previous.number} reported ${stateNames[previous.state]}. This packet is the first in the sample marked ${stateNames[row.state]}.`;
    } else {
      note = `The preceding archived reading was ${previous.altitude.toFixed(1)} m in packet ${previous.number}.`;
    }
  }
  const altitude = row ? row.altitude.toFixed(1) + ' m' : '—';
  const voltage = row ? row.voltage.toFixed(1) + ' V' : '—';
  const state = row ? stateNames[row.state] : 'No reading';
  const pinText = `#${number} · ${row ? altitude : state}`;
  const pinY = row ? y(row.altitude) - 13 : plot.top;
  return {row, state, altitude, voltage, note, pinText, pinY};
}
export const plot = { left: 50, right: 488, top: 26, bottom: 208, width: 510, height: 262 };
export const x = (number: number) => plot.left + (number - 1) / (lastPacket - 1) * (plot.right - plot.left);
export const y = (altitude: number) => plot.bottom - altitude / 800 * (plot.bottom - plot.top);

// A missing packet ends a run. Both the inspector and preview art share this geometry.
const runs: Packet[][] = [];
for (const packet of packets) {
  const run = runs[runs.length - 1];
  if (run && packet.number === run[run.length - 1].number + 1) {
    run.push(packet);
  } else {
    runs.push([packet]);
  }
}
export const altitudeRuns = runs.map(rows => ({
  first: rows[0].number,
  last: rows[rows.length - 1].number,
  path: rows.map((row, index) => `${index ? 'L' : 'M'}${x(row.number)},${y(row.altitude)}`).join(' '),
}));
export const altitudePath = altitudeRuns.map(run => run.path).join(' ');

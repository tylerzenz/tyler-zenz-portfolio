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
export const highest = packets.reduce((high, row) => row.altitude > high.altitude ? row : high);
export const firstDescent = packets.find(row => row.state === 'DESCENT')!;
export const firstPacket = packets[0].number;
export const lastPacket = packets[packets.length - 1].number;
export const packetNumbers = [...packets.map(row => row.number), missingPacket].sort((a, b) => a - b);
export const packetLink = (casePath: string, number: number) => `${casePath}packet/${number}/#packet-inspector`;

export const beforeGap = packets.find(row => row.number === missingPacket - 1)!;
export const afterGap = packets.find(row => row.number === missingPacket + 1)!;
export const gapNote = `Packet ${beforeGap.number} recorded ${beforeGap.altitude.toFixed(1)} m and packet ${afterGap.number} recorded ${afterGap.altitude.toFixed(1)} m. The sample doesn’t tell us why packet ${missingPacket} is missing.`;

function change(value: number, unit: string) {
  return value === 0 ? 'held steady' : `${value > 0 ? 'rose' : 'fell'} ${Math.abs(value).toFixed(1)} ${unit}`;
}

export function packetReading(number: number) {
  const index = packets.findIndex(row => row.number === number);
  const row: Packet | undefined = packets[index];
  const previous: Packet | undefined = packets[index - 1];
  let note = `The sample jumps from packet ${beforeGap.number} to ${afterGap.number}. It doesn’t tell us why.`;
  if (row) {
    if (number === initialPacket.number) {
      note = 'This is the first packet marked Ascent. Packet 8 reported Launch wait.';
    } else if (number === highest.number) {
      note = 'This is the highest altitude in the sample. Packet 22 reports Rocket separation.';
    } else if (number === beforeGap.number) {
      note = 'This is the last reading before the gap. The next recorded packet is 25.';
    } else if (number === afterGap.number) {
      note = 'This is the first reading after the gap. There’s no reading for packet 24.';
    } else if (number === lastPacket) {
      note = 'The sample ends here, during descent.';
    } else if (!previous) {
      note = 'The sample begins here, in Launch wait.';
    } else if (previous.state !== row.state) {
      note = `The reported state changed from ${stateNames[previous.state]} to ${stateNames[row.state]}.`;
    } else if (row.altitude === previous.altitude && row.voltage === previous.voltage) {
      note = `State, altitude and voltage match packet ${previous.number}.`;
    } else {
      note = `Since packet ${previous.number}, altitude ${change(row.altitude - previous.altitude, 'm')} and voltage ${change(row.voltage - previous.voltage, 'V')}.`;
    }
  }
  const altitude = row ? row.altitude.toFixed(1) + ' m' : '—';
  const voltage = row ? row.voltage.toFixed(1) + ' V' : '—';
  const state = row ? stateNames[row.state] : 'No reading';
  return {row, state, altitude, voltage, note};
}
export const plot = { left: 50, right: 488, top: 26, bottom: 208, width: 510, height: 262 };
export const x = (number: number) => plot.left + (number - firstPacket) / (lastPacket - firstPacket) * (plot.right - plot.left);
export const y = (altitude: number) => plot.bottom - altitude / 800 * (plot.bottom - plot.top);
// The inspector shares the previews' packet positions. Each field has its own vertical scale.
export const voltageY = (voltage: number) => plot.bottom - (voltage - 4) / .8 * (plot.bottom - plot.top);
export const packetPosition = (number: number) => `${100 * (number - firstPacket) / (lastPacket - firstPacket)}%`;
export const plotPosition = (value: number) => `${100 * (value - plot.top) / (plot.bottom - plot.top)}%`;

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
function paths(project: (row: Packet) => number) {
  return runs.map(rows => ({
    first: rows[0].number,
    last: rows[rows.length - 1].number,
    path: rows.map((row, index) => `${index ? 'L' : 'M'}${x(row.number)},${project(row)}`).join(' '),
  }));
}
export const altitudeRuns = paths(row => y(row.altitude));
export const voltageRuns = paths(row => voltageY(row.voltage));

// Run after CTest in tylerzenz/autonomy-simulator-cpp. Only the numeric
// channels used in the two interactive figures enter the portfolio.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the simulator results directory as the first argument.');
function read(name, hz) {
  const [header, ...lines] = readFileSync(join(directory, 'test_' + name + '.csv'), 'utf8').trim().split(/\r?\n/);
  const keys = header.split(',');
  return lines.map((line, index) => {
    const values = line.split(',').map(Number);
    assert(values.length === keys.length && values.every(Number.isFinite));
    const row = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
    assert.equal(row.time, index / hz);
    return row;
  });
}

const round = value => Number(value.toFixed(5));
function mission(kind) {
  const rows = read('waypoint_mission3d_' + kind, 100);
  const changes = rows.filter((r, i) => r.waypoint_index !== rows[i-1]?.waypoint_index);
  assert.deepEqual(changes.map(r => r.waypoint_index), [0, 1, 2, 3]);
  const samples = rows.map(r => {
    const distance = Math.hypot(r.x - r.reference_x, r.y - r.reference_y, r.z - r.reference_z);
    assert(Math.abs(distance - r.tracking_error) < 0.00003);
    return [round(r.x), round(r.y), round(r.z), r.tracking_error];
  });
  // C++ logs at the start of each step. Reconstruct the terminal point with
  // the same semi-implicit Euler update. There is no error sample at finish.
  const last = rows.at(-1);
  const finish = ['x', 'y', 'z'].map(k => round(last[k] + .01 * (last['v'+k] + .01 * last['applied_a'+k])));
  return { samples, finish, legs: changes.map(r => Math.round(100*r.time)) };
}

const ideal = mission('ideal'), limited = mission('actuated');
assert.equal(ideal.samples.length, 1566);
assert.equal(limited.samples.length, 3273);
const peak = limited.samples.reduce((a, b, i) => b[3] > limited.samples[a][3] ? i : a, 0);
assert.equal(peak, 2764);
assert.equal(limited.samples[peak][3].toFixed(2), '3.50');

// Consecutive displacements change very little at 100 Hz. Store the change
// in displacement in integer hundredths of a millimetre. This preserves
// every five-decimal coordinate without sending thousands of long floats.
function pack({samples, finish, legs}) {
  const previous = [0, 0, 0], step = [0, 0, 0];
  const xyzSecondDifferences = [];
  for (const sample of samples) {
    for (let axis = 0; axis < 3; axis++) {
      const coordinate = Math.round(sample[axis] * 100000);
      assert(coordinate / 100000 === sample[axis]);
      const displacement = coordinate - previous[axis];
      xyzSecondDifferences.push(displacement - step[axis]);
      step[axis] = displacement;
      previous[axis] = coordinate;
    }
  }
  return { xyzSecondDifferences, finish, legs };
}

function outage(model) {
  return read('biased_imu_' + model + '2d', 10).slice(210, 311).map(row => {
    assert.equal(row.measurement_valid, Number(row.time < 23 || row.time >= 29));
    return round(Math.hypot(row.estimated_x - row.x, row.estimated_y - row.y));
  });
}
const fixed = outage('fixed_gain'), kalman = outage('kalman');
for (const [values, expected] of [[fixed,'0.857'], [kalman,'0.154']]) {
  assert.equal(values.length, 101);
  assert.equal(Math.max(...values.slice(20,80)), values[79]);
  assert.equal(values[79].toFixed(3), expected);
}
const limitedErrors = limited.samples.map(sample => sample[3]);
writeFileSync(new URL('../src/data/autonomy-results.json', import.meta.url),
  JSON.stringify({ ideal: pack(ideal), limited: pack(limited), limitedErrors, peak, fixed, kalman })+'\n');

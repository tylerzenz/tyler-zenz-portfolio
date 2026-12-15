export const missionEnd = 7500;
export const phases = [
  { id: 'imaging', name: 'Imaging', start: 0, face: 'Camera', surface: 'camera', axis: '+b₁', target: 'Lunar center', targetLabel: 'the Moon', angle: 0,
    text: 'The camera stays pointed toward the center of the Moon as the CubeSat orbits. +b₁ points out through the camera face.' },
  { id: 'relay', name: 'Relay', start: 2500, face: 'Antenna', surface: 'antenna', axis: '−b₁', target: 'Gateway', targetLabel: 'Gateway', angle: Math.PI,
    text: 'The antenna tracks Gateway. −b₁ points out through the antenna face, opposite the camera.' },
  { id: 'recharge', name: 'Recharge', start: 5000, face: 'Solar panel', surface: 'panel-plus', axis: '+b₂', target: 'Sun', targetLabel: 'the Sun', angle: -Math.PI / 2,
    text: 'A solar panel turns toward the Sun. +b₂ points straight out through the panel shown here.' }
] as const;

export const bursts = [
  { time: 2800, phase: phases[1], component: 'third vector component (purple)' },
  { time: 6500, phase: phases[2], component: 'second vector component (gold)' }
] as const;
export const seconds = (value: number) => value.toLocaleString('en-US');

export const figures = {
  geometry: { number: 1, file: '01_part1_p05_cubesat_body_frame_and_payload_layout.png', title: 'Body frame and payload layout', alt: 'Original sketch of the 10 by 10 by 30 cm body, with a centered origin, opposing camera and antenna, and panel locations on the second axis.' },
  energy: { number: 3, file: '03_part2_p11_orbital_energy_error.png', title: 'Orbital energy error', alt: 'Energy change versus seconds. The 10⁻² tolerance curve drifts down toward −3.5 kg km²/s² by 12,000 s. The tighter curves overlap near zero.' },
  torque: { number: 23, file: '23_part6_p22_full_mission_control_torque.png', title: 'Control torque through the mission', alt: 'Three torque components in newton-metres versus time in seconds, with brief excursions at startup, both dashed phase boundaries and within phases.' },
  error: { number: 24, file: '24_part6_p22_full_mission_reference_error_quaternion.png', title: 'Reference error quaternion', alt: 'Four dimensionless error-quaternion components versus time in seconds. Dashed lines mark phase changes at 2,500 and 5,000 seconds. The third vector component dips near 2,800 seconds and the second dips near 6,500 seconds. The scalar component returns toward one after each event.' }
};

// Native pixel coordinates from the printed ticks on Figures 23 and 24.
// Both axes end at 8,000 s. The traces themselves end at 7,500 s.
export const missionPlots = [
  {
    figure: figures.torque, title: 'Control torque', unit: 'N·m',
    width: 1105, height: 721, x0: 175, x8000: 926,
    zero: 323.5, pixelsPerUnit: 131.5, top: 75, bottom: 654,
    ticks: [1.5, 0, -2], legend: [703, 77, 897, 194]
  },
  {
    figure: figures.error, title: 'Error quaternion', unit: 'unitless',
    width: 1587, height: 1279, x0: 135, x8000: 1546,
    zero: 610.5, pixelsPerUnit: 556.5, top: 50, bottom: 1171,
    ticks: [1, 0, -1], legend: [190, 848, 551, 1114]
  }
] as const;

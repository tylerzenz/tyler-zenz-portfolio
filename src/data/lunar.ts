export const missionEnd = 7500;
export const phases = [
  { name: 'Imaging', start: 0, face: 'Camera', surface: 'camera', axis: '+b₁', target: 'Lunar center', targetLabel: 'the Moon', angle: 0,
    text: 'The camera stays pointed toward the center of the Moon as the CubeSat orbits. +b₁ points out through the camera face.' },
  { name: 'Relay', start: 2500, face: 'Antenna', surface: 'antenna', axis: '−b₁', target: 'Gateway', targetLabel: 'Gateway', angle: Math.PI,
    text: 'The antenna tracks Gateway. −b₁ points out through the antenna face, opposite the camera.' },
  { name: 'Recharge', start: 5000, face: 'Solar panel', surface: 'panel-plus', axis: '+b₂', target: 'Sun', targetLabel: 'the Sun', angle: -Math.PI / 2,
    text: 'A solar panel turns toward the Sun. +b₂ points straight out through the panel shown here.' }
] as const;

export const bursts = [
  { time: 2800, text: 'This burst appears during relay, after the switch to Gateway pointing.' },
  { time: 6500, text: 'This burst appears during recharge, well after the switch to Sun pointing.' }
] as const;
export const seconds = (value: number) => value.toLocaleString('en-US');

export const figures = {
  geometry: { number: 1, file: '01_part1_p05_cubesat_body_frame_and_payload_layout.png', title: 'Body frame and payload layout', alt: 'Original sketch of the 10 by 10 by 30 cm body, with a centered origin, opposing camera and antenna, and panel locations on the second axis.' },
  energy: { number: 3, file: '03_part2_p11_orbital_energy_error.png', title: 'Orbital energy error', alt: 'Energy change versus seconds. The 10⁻² tolerance curve drifts down toward −3.5 kg km²/s² by 12,000 s. The tighter curves overlap near zero.' },
  torque: { number: 23, file: '23_part6_p22_full_mission_control_torque.png', title: 'Control torque through the mission', alt: 'Three torque components in newton-metres versus time in seconds, with brief excursions at startup, both dashed phase boundaries and within phases.' },
  error: { number: 24, file: '24_part6_p22_full_mission_reference_error_quaternion.png', title: 'Reference error quaternion', alt: 'Four dimensionless error-quaternion components versus time in seconds. Dashed lines mark phase changes at 2,500 and 5,000 seconds. The third vector component dips near 2,800 seconds and the second dips near 6,500 seconds. The scalar component returns toward one after each event.' }
};

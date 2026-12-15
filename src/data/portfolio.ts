import { missingPacket } from './cansat';

export const linkedIn = 'https://www.linkedin.com/in/tyler-zenz-profile/';
export const projectPath = (project: Project) => `/projects/${project.slug}/`;

export interface Project {
  slug: string;
  title: string;
  field: string;
  date: string;
  intro: string;
  gallerySummary: string;
  homeFinding?: string;
  homeLink?: string;
  detail: string;
  question?: string;
  image?: string;
  portrait?: { src: string; width: number; height: number; alt: string; caption: string };
}

export const projects: Project[] = [
  { slug: 'lunar-cubesat', title: 'Lunar CubeSat simulation', field: 'Spacecraft control', date: '2026',
    gallerySummary: 'I modeled the CubeSat’s orbit and rotation together in MATLAB. Across three pointing tasks and 7,500 simulated seconds, torque commands stayed near zero between short bursts.',
    intro: 'I simulated how closely a CubeSat could point at three targets in lunar orbit and how much torque each maneuver required.',
    detail: 'I coupled orbital and attitude dynamics in MATLAB, estimated orientation from noisy sensors and tested feedback control over a 7,500-second mission.' },
  { slug: 'autonomy-simulator', title: 'C++ autonomy simulator', field: 'Guidance & control', date: '2026',
    gallerySummary: 'I built a C++ simulator to test how well a vehicle follows a planned path. Adding actuator lag and an acceleration limit cost 17.07 seconds over four waypoints.',
    homeFinding: 'I sent two simulated vehicles through the same four waypoints. By the time one finished, the other was still approaching waypoint three.',
    homeLink: 'Replay both runs',
    intro: 'I built a simulator to test a four-waypoint route. Actuator lag and an acceleration limit added 17.07 seconds to the trip.',
    detail: 'I wrote the guidance, control and estimation code in C++17 and tested it with simulated disturbances, sensor outages and actuator faults.' },
  { slug: 'aircraft-stability', title: 'Aircraft stability and gust response', field: 'Flight dynamics', date: '2025', image: 'aircraft',
    gallerySummary: 'I designed rudder feedback to damp roll and yaw in a simulated 747. It steadied the aircraft after a gust, but the rudder command had to swing from −5° to +5° and back.',
    homeFinding: 'I steadied a simulated 747 after a gust. Then I checked what the controller was asking the rudder to do.',
    homeLink: 'Inspect the gust response',
    intro: 'Can a rudder steady a modified Boeing 747-200 after a gust at 40,000 feet?',
    detail: 'Yes. At Mach 0.7 and 0.8, rudder feedback damped the simulated aircraft’s roll and yaw. My report estimates that sideslip, roll rate and yaw rate returned close to their pre-gust values within about 8 seconds at both speeds. Roll angle missed the 10-second settling-time target.' },
  { slug: 'cansat-telemetry', title: 'CanSat flight telemetry', field: 'Ground station software', date: '2024–2025',
    gallerySummary: 'I updated our team’s Python receiver to read sensor values from incoming packets and reorganized the ground-station plots. Explore an archived sample one packet at a time.',
    homeFinding: 'I updated our team’s Python receiver and dashboard. Step through an archived sample to see how each packet becomes a set of sensor readings.',
    homeLink: `Inspect packet ${missingPacket}`,
    intro: 'Follow 29 sample packets from launch wait through descent to see what our ground station could read from each one.',
    detail: 'On the University of Minnesota CanSat software team, I updated how our Python ground station read sensor values from telemetry packets. I revised the XBee receiver code and reorganized the plots in our Dash/Plotly dashboard.' },
  { slug: 'jupiter-trajectories', title: 'Three routes to Jupiter’s orbit', field: 'Orbital mechanics', date: '2024', image: 'jupiter',
    gallerySummary: 'I adjusted the flyby trajectories in MATLAB. Our team estimated that a flyby of Venus and two flybys of Earth reduced the required Δv by about 35% compared with the direct route.',
    homeFinding: 'I adjusted the flybys in MATLAB. Our team’s lowest Δv came from going inward to Venus first, then past Earth twice.',
    homeLink: 'Compare the three routes',
    intro: 'Our team compared the propulsion needed to reach Jupiter’s orbit on a direct transfer and two flyby routes.',
    detail: 'I adjusted the spacecraft trajectories and flyby calculations in MATLAB and checked how closely the simulated paths approached Jupiter.' },
  { slug: 'music-genre-classification', title: 'Classifying music genres from lyrics', field: 'Machine learning', date: '2026', image: 'lyrics',
    question: 'Can you tell a song’s genre from its lyrics alone?',
    gallerySummary: 'I trained a classifier on lyrics alone. It correctly labeled 63.3% of 2,250 test songs. Explore the predictions for each of the five genres.',
    intro: 'On 2,250 held-out songs, my classifier identified the genre correctly 63.3% of the time.',
    detail: 'I used a pretrained MiniLM text encoder to turn each song’s lyrics into 384 numbers. I kept the encoder frozen and trained a small PyTorch classifier on those representations for 10,499 songs across five genres. I used another 2,251 songs for validation.' },
  { slug: 'lightweight-truss', title: 'Lightweight truss design', field: 'Structures', date: '2025',
    gallerySummary: 'I checked member forces and buckling for our team’s redesign, which cut the truss mass from 755 kg to 275 kg but raised its cost.',
    intro: 'Our team redesigned the truss to support the drones directly and shortened members prone to buckling. The new design weighed 275 kg, down from 755 kg for our starting design, but cost more.',
    detail: 'I used MATLAB to compare candidate designs and check member forces, buckling loads and deflections.' },
  { slug: 'paper-airplane-trajectories', title: 'Paper airplane trajectories', field: 'Numerical methods', date: '2024',
    gallerySummary: 'I varied launch speed and angle in a simulation, then fitted an average flight path across the trials.',
    intro: 'I simulated paper airplane flights to see how launch speed and angle changed the path.',
    detail: 'I sampled combinations of launch speed and angle in MATLAB, simulated the flights and fitted a curve to estimate the average path. I also calculated how quickly the plane gained or lost height and how fast it covered horizontal distance.' },
  { slug: 'level-1-rocket', title: 'Level 1 rocket flight', field: 'Flight test', date: '2023',
    gallerySummary: 'I designed the nose cone and flew the rocket to roughly 2,000 feet to earn my Level 1 certification.',
    intro: 'I built and flew a high-power rocket to roughly 2,000 feet.',
    detail: 'I designed the nose cone in SolidWorks and simulated the vehicle in OpenRocket. The flight earned my Level 1 certification in 2023.',
    portrait: {
      src: '/photos/level-1-launch.jpg', width: 900, height: 1600,
      alt: 'Tyler in a yellow Minnesota hoodie holding his rocket upright at the launch field.',
      caption: 'At Gopher Launch with my Level 1 rocket, October 2023.'
    } },
  { slug: 'spacecraft-landing-game', title: 'Spacecraft landing game', field: 'Software', date: '2023',
    gallerySummary: 'I built a Python game where the player steers a falling spacecraft past moving asteroids using the arrow keys.',
    intro: 'I built a keyboard-controlled landing game in Python with moving asteroid obstacles.',
    detail: 'The craft starts at a random position and accelerates toward the surface. Building the game taught me to keep the craft’s state and the code that updates its motion together in a class. I drew the descent with Python’s Turtle graphics and used the arrow keys to let the player steer.' }
];

export const lunarProject = projects.find(project => project.slug === 'lunar-cubesat')!;
export const lunarFinding = 'I built a MATLAB simulation to track how closely the CubeSat held each pointing direction and how much torque the controller commanded during each turn.';

// The homepage follows the same sequence as the gallery and project menu.
export const featuredProjects = projects.flatMap(project =>
  project.homeFinding ? [{ project, finding: project.homeFinding }] : []
);

export interface Position {
  id?: string;
  role: string;
  organization: string;
  date: string;
  contribution?: string;
  project?: Project;
}

interface ExperienceSection {
  title: string;
  id: string;
  positions: Position[];
}

const monthFormat = new Intl.DateTimeFormat('en-US', {month: 'short', timeZone: 'UTC'});
export const internships = [
  {
    id: 'fast-labs', shortName: 'FAST Labs', organization: 'BAE Systems, Inc.',
    role: 'Scientist/Engineer Intern, FAST Labs', startMonth: '2026-06', endMonth: '2026-08',
    preview: 'I automated Monte Carlo runs in Python and checked the results against an independent analytical model.',
    contribution: 'I designed an event-driven state machine in AFSIM that determined when simulated aircraft switched tasks. I automated Monte Carlo runs in Python and compared the simulation results with predictions from an independent analytical model. I presented the findings to internal customers and contributed to the final study report.',
  },
  {
    id: 'gulfstream', shortName: 'Gulfstream', organization: 'Gulfstream Aerospace',
    role: 'Flight Science Software Development and Verification Intern', startMonth: '2025-09', endMonth: '2025-12',
    preview: 'I checked takeoff and landing software against calculations I made by hand from flight-manual charts.',
    contribution: 'I used charts in the Airplane Flight Manual to calculate takeoff and landing performance by hand. I compared those calculations with software-generated values and checked that any differences stayed within the required tolerances and on the conservative side. I also ran and documented hundreds of test cases covering takeoff, landing, and brake-temperature monitoring.',
  },
  {
    id: 'systems-planning', shortName: 'Systems Planning & Analysis', organization: 'Systems Planning & Analysis',
    role: 'Space Systems Research Intern', startMonth: '2025-05', endMonth: '2025-08',
    preview: 'I wrote Python unit tests to check satellite orbit and communications calculations.',
    contribution: 'I wrote Python unit tests with NumPy to check calculations in satellite orbit and communications simulations. I also built a desktop interface in PySide6 that let researchers search, add, save, and export records.',
  },
].map(job => {
  const start = new Date(job.startMonth + '-01T00:00:00Z');
  const end = new Date(job.endMonth + '-01T00:00:00Z');
  const firstYear = start.getUTCFullYear() === end.getUTCFullYear() ? '' : ' ' + start.getUTCFullYear();
  return {...job, date: `${monthFormat.format(start)}${firstYear} – ${monthFormat.format(end)} ${end.getUTCFullYear()}`};
});

export const experience: ExperienceSection[] = [
  { title: 'Industry', id: 'industry', positions: internships },
  { title: 'Research', id: 'research', positions: [
    { role: 'Undergraduate Researcher', organization: 'University of Minnesota · Aerospace Engineering and Mechanics', date: 'Sep 2024 – May 2025', contribution: 'I studied how accurately a receiver could estimate its position without GPS. In MATLAB, I simulated measurements from ground-based transmitters called pseudolites and implemented an iterative least-squares estimator. I varied the transmitter layout and the initial position estimate to see when the estimator converged and how far the result was from the true position.' }
  ] },
  { title: 'Teams & leadership', id: 'teams-and-leadership', positions: [
    { role: 'Software Subteam Member', organization: 'CanSat Project Team', date: 'Sep 2024 – Jun 2025', contribution: 'I revised the Python code that parsed incoming telemetry packets from our XBee receiver and reorganized the plots in the team’s dashboard.', project: projects.find(p => p.slug === 'cansat-telemetry') },
    { role: 'Guidance, Navigation and Control Subteam Member', organization: 'UMN Rocket Team', date: 'Sep 2023 – Dec 2024', contribution: 'Our subteam used MATLAB to simulate the rocket’s flight in six degrees of freedom, tracking both its position and its orientation.' },
    { role: 'Website Manager', organization: 'UMN AIAA · American Institute of Aeronautics and Astronautics', date: 'Aug 2024 – May 2025', contribution: 'I maintained the student chapter’s website and helped organize technical workshops.' }
  ] },
  { title: 'Earlier work', id: 'earlier-work', positions: [
    { role: 'Outside Services', organization: 'Victory Links Golf Course', date: 'May 2021 – Aug 2024' },
    { role: 'General Merchandise Expert', organization: 'Target', date: 'Mar – Aug 2023' },
    { role: 'Mathematics Tutor', organization: 'Mathnasium', date: 'Jan – Jul 2022' }
  ] }
];

interface SharingImage {
  path: string;
  alt: string;
  width: number;
  height: number;
}

const portfolio: SharingImage = {
  path: '/sharing/portfolio.jpg', width: 1200, height: 630,
  alt: 'Tyler Zenz, aerospace engineering and software. An illustrated CubeSat above the lunar horizon.',
};

const projectImages: Record<string, SharingImage> = {
  'autonomy-simulator': {path: '/sharing/autonomy.jpg', width: 1200, height: 630, alt: 'Tyler Zenz’s C++ autonomy simulator. The ideal vehicle finished in 15.66 seconds. The limited vehicle took 32.73 seconds.'},
  'aircraft-stability': {path: '/sharing/aircraft.jpg', width: 1200, height: 630, alt: 'Aircraft stability and gust response, with an illustration of the modified 747 banking above clouds.'},
  'music-genre-classification': {path: '/sharing/music.jpg', width: 1200, height: 630, alt: 'Can you tell a song’s genre from its lyrics alone? A record turns beneath a stylus.'},
  'level-1-rocket': {path: '/sharing/level-1.jpg', width: 1200, height: 630, alt: 'Level 1 rocket flight. Tyler in a Minnesota hoodie holding his rocket at Gopher Launch.'},
  'lunar-cubesat': {path: '/sharing/lunar-cubesat.jpg', width: 1200, height: 630, alt: 'Tyler Zenz’s lunar CubeSat simulation. An illustrated spacecraft above the Moon alongside the simulated control torque and pointing error.'},
  'jupiter-trajectories': {path: '/art/jupiter.jpg', width: 900, height: 600, alt: 'Jupiter’s cloud bands in an illustration for the mission trajectory study.'},
  'cansat-telemetry': {path: '/photos/cansat-workbench.jpg', width: 1320, height: 656, alt: 'Breadboard and USB radio on the CanSat team’s workbench.'},
};

export function sharingImage(pathname: string) {
  const [, section, slug] = pathname.split('/');
  return section === 'projects' ? projectImages[slug] ?? portfolio : portfolio;
}

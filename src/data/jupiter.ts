// Rounded mission budgets reported by the AEM 4301 team, in km/s.
export const routes = [
  {
    id: 'direct', name: 'Direct transfer', shortName: 'Direct transfer', budget: 6.30,
    stops: [
      {id: 'launch', name: 'Launch', heading: 'Straight out from Earth',
        text: 'Our team used a single departure burn to put the spacecraft on a Hohmann-style transfer. With no flybys to help, propulsion had to supply the entire boost.'},
      {id: 'arrival', name: 'Arrival', heading: 'The baseline for comparison',
        text: 'The transfer reached Jupiter’s path around the Sun for 6.30 km/s of Δv. Our comparison ends there, before any burn to enter orbit around Jupiter.'},
    ],
    figure: { number: 3, file: 'jupiter/direct-transfer.png', title: 'Direct transfer trajectory',
      alt: 'The team’s adjusted transfer arc extends from the inner orbit to the outer orbit in the original X–Y plot.' },
  },
  {
    id: 'earth', name: 'Deep-space maneuver and Earth flyby', shortName: 'Deep-space burn + Earth\u00a0flyby', budget: 5.45,
    stops: [
      {id: 'launch', name: 'Launch', heading: 'Leave Earth to meet it again',
        text: 'On our Juno-style route, the spacecraft left Earth with a smaller initial boost. The plan was to return for a gravity assist before heading out to Jupiter’s orbit.'},
      {id: 'burn', name: 'Burn', heading: 'Slow down to set up the return',
        text: 'A 1.15 km/s burn against the direction of travel slowed the spacecraft. That changed when it would cross Earth’s orbit, lining up the flyby.'},
      {id: 'earth', name: 'Earth', heading: 'One turn, two speeds',
        text: 'Earth’s gravity turned the spacecraft. Its speed relative to the Sun rose from 34.22 to 39.25 km/s. Relative to Earth, it left as fast as it arrived.'},
      {id: 'arrival', name: 'Arrival', heading: 'Outward after one flyby',
        text: 'Including the deep-space burn, our team estimated 5.45 km/s of Δv to reach Jupiter’s orbit. That saved 0.85 km/s compared with the direct route.'},
    ],
    figure: { number: 5, file: 'jupiter/juno-earth-flyby.png', title: 'Earth flyby on the Juno-style route',
      alt: 'The team’s Earth flyby sketch shows the bent trajectory and the incoming and outgoing velocity vectors.' },
  },
  {
    id: 'venus', name: 'Venus flyby and two Earth flybys', shortName: 'Venus + two Earth\u00a0flybys', budget: 4.07,
    stops: [
      {id: 'launch', name: 'Launch', heading: 'First inward to Venus',
        text: 'We aimed for Venus first. Its gravity helped set up two passes by Earth that reduced how much work the engines had to do.'},
      {id: 'venus', name: 'Venus', heading: 'Turn back toward Earth',
        text: 'Venus bent the spacecraft’s path back out toward Earth’s orbit. I adjusted the flyby in MATLAB to line up the next encounter.'},
      {id: 'earth-1', name: 'Earth 1', heading: 'Set up a second pass',
        text: 'The first Earth flyby put the spacecraft on a new orbit around the Sun. The challenge was to meet a moving Earth a second time.'},
      {id: 'earth-2', name: 'Earth 2', heading: 'Head for Jupiter’s orbit',
        text: 'The second pass by Earth sent the spacecraft outward. I checked how closely the simulated trajectory approached Jupiter.'},
      {id: 'arrival', name: 'Arrival', heading: 'About 35% less Δv',
        text: 'Our team estimated 4.07 km/s to reach Jupiter’s path around the Sun. The three flybys saved 2.23 km/s of propulsive Δv compared with the direct route.'},
    ],
    figure: { number: 6, file: 'jupiter/venus-flyby.png', title: 'Venus encounter on the three-flyby route',
      alt: 'The team’s Venus flyby sketch shows the planet, the deflected trajectory and velocity vectors before and after the encounter.' },
  },
] as const;
export type JupiterRouteId = typeof routes[number]['id'];
export type JupiterStopId = typeof routes[number]['stops'][number]['id'];
export const defaultRoute: JupiterRouteId = 'venus';
export const reduction = Math.round(100 * (1 - routes[2].budget / routes[0].budget));

export const routeLink = (casePath: string, id: JupiterRouteId, stop: JupiterStopId = 'launch') =>
  casePath + (id === defaultRoute ? '' : id + '/') + (stop === 'launch' ? '' : '?stop=' + stop) + '#routes';

// Rounded mission budgets reported by the AEM 4301 team, in km/s.
export const routes = [
  {
    id: 'direct', name: 'Direct transfer', shortName: 'Direct transfer', budget: 6.30,
    encounters: ['Earth', 'Jupiter’s orbit'],
    heading: 'Outward in one transfer',
    explanation: 'A departure burn sent the spacecraft from Earth into a Hohmann-style transfer. With no planetary flybys, propulsion supplied the velocity change for the outward trip.',
    figure: { number: 3, file: 'jupiter/direct-transfer.png', title: 'Direct transfer trajectory',
      alt: 'The team’s adjusted transfer arc extends from the inner orbit to the outer orbit in the original X–Y plot.' },
  },
  {
    id: 'earth', name: 'Deep-space maneuver and Earth flyby', shortName: 'Deep-space burn + Earth\u00a0flyby', budget: 5.45,
    encounters: ['Earth', 'Deep-space burn', 'Earth', 'Jupiter’s orbit'],
    heading: 'Return to Earth for a boost',
    explanation: 'A 1.15 km/s retrograde burn set up a return to Earth. In our simulation, the flyby increased the spacecraft’s speed relative to the Sun from 34.22 to 39.25 km/s, setting it on the outward leg.',
    figure: { number: 5, file: 'jupiter/juno-earth-flyby.png', title: 'Earth flyby on the Juno-style route',
      alt: 'The team’s Earth flyby sketch shows the bent trajectory and the incoming and outgoing velocity vectors.' },
  },
  {
    id: 'venus', name: 'Venus flyby and two Earth flybys', shortName: 'Venus + two Earth\u00a0flybys', budget: 4.07,
    encounters: ['Earth', 'Venus', 'Earth', 'Earth', 'Jupiter’s orbit'],
    heading: 'First inward to Venus',
    explanation: 'The detour to Venus set up two Earth flybys. A moving planet can turn the spacecraft and change its speed around the Sun. Those encounters supplied part of the outward boost that propulsion would otherwise have to provide.',
    figure: { number: 6, file: 'jupiter/venus-flyby.png', title: 'Venus encounter on the three-flyby route',
      alt: 'The team’s Venus flyby sketch shows the planet, the deflected trajectory and velocity vectors before and after the encounter.' },
  },
] as const;
export type JupiterRouteId = typeof routes[number]['id'];
export const defaultRoute: JupiterRouteId = 'venus';
export const reduction = Math.round(100 * (1 - routes[2].budget / routes[0].budget));

export const routeLink = (casePath: string, id: JupiterRouteId) =>
  casePath + (id === defaultRoute ? '' : id + '/') + '#routes';

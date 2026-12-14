import {trussLayouts} from './galleryEvidence';

// Each original MATLAB plot uses its own pixel spacing for X and Y. Read both
// axes at their printed ticks to place the gallery nodes in a common metre frame.
export const trussDesigns = [
  {
    ...trussLayouts[0], id: 'starting', mass: 755,
    origin: [121, 431], pixelsPerMetre: [33.75, 29.75],
    supports: [3, 4, 5, 6], addedJoints: [],
    caption: 'The four drone supports sit at the corners of the central box.',
    figure: {number: 1, file: 'truss/starting-truss.png', title: 'Starting truss under load',
      alt: 'Original MATLAB plot with four drone locations on a rectangular frame. Gray lines show the starting geometry and colored lines show the simulated response.'},
    credit: 'A teammate designed this truss. Our team used it as the starting point for the redesign.',
  },
  {
    ...trussLayouts[1], id: 'redesign', mass: 275,
    origin: [196, 420], pixelsPerMetre: [28.9, 25.4],
    // Fig. 2 and Fig. 3 number the right tip differently. These indices refer
    // to the undeformed joints in Fig. 3. The support is at (10 m, 6 m).
    supports: [4, 5, 6, 7], addedJoints: [8, 9],
    caption: 'Members branch to the four supports. Two added joints shorten the spans beside the central support.',
    figure: {number: 3, file: 'truss/redesigned-truss.png', title: 'Team redesign under load',
      alt: 'Original MATLAB result for the branched redesign. Gray lines show the undeformed layout. The colored members and the stress scale belong to this simulation.'},
    credit: 'Our team simulated the redesign using our instructor’s MATLAB solver. The report sketch labels the rightmost drone support 9. Figure 3 labels the same location 5.',
  },
] as const;

export type TrussDesign = typeof trussDesigns[number];

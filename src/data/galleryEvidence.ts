// Image-plane coordinates of the undeformed node locations in the approved team
// figures. The gallery draws member connectivity only, without stress or displacement.
export const trussLayouts = [
  {
    label: 'Starting design', viewport: '105 60 303 387',
    nodes: [[172,431],[341,431],[121,312],[391,312],[121,74],[391,74],[188,193],[324,193]],
    members: [[1,2],[1,3],[1,4],[2,4],[3,4],[3,5],[3,7],[4,6],[4,7],[4,8],[5,6],[5,7],[5,8],[6,8]],
  },
  {
    label: 'Team redesign', viewport: '64 149 439 289',
    nodes: [[210,420],[355,420],[283,420],[81,268],[485,268],[283,369],[283,166],[333,340],[232,344]],
    members: [[1,3],[2,3],[1,6],[1,9],[1,4],[2,6],[2,8],[4,9],[5,8],[6,8],[6,9],[2,5],[7,8],[7,9]],
  },
] as const;

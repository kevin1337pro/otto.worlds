// Sparse photogrammetric control in metres. +X follows the boom, +Y is up.
// Mirrored pairs store the +Z point; wheel coordinates refer to the outer hub face.
// Source image picks, camera matrices and residuals: docs/avant-423-bildmessung.json.
export const avantSurvey = {
  frontHub: [0.55, 0.2899, 0.4578],
  rearHub: [-0.55, 0.2899, 0.4578],
  roofRear: [-0.9332, 1.9401, 0.3611],
  roofFront: [-0.0582, 1.9407, 0.2935],
  grappleTip: [1.7420, 1.1543, 0.3871],
  grappleShoulder: [1.9217, 1.4333, 0.3972],
  hitchBall: [-1.3874, 0.3848, 0],
} as const

/** Image-derived colored-stroke candidates. These are hints, not test results. */
export interface ColoredStrokeCandidate {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface ScanBandEvidence {
  width: number;
  height: number;
  candidates: ColoredStrokeCandidate[];
}
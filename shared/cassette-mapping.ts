export type ImagePoint = { x: number; y: number };
export type ImageQuad = [ImagePoint, ImagePoint, ImagePoint, ImagePoint];
export type MappedCassetteWindow = {
  windowId: string;
  printedLabel: string;
  diseaseKey: string | null;
  labelQuad: ImageQuad;
  windowQuad: ImageQuad;
  stripQuad: ImageQuad;
  cassetteRegion: { x: number; y: number; width: number; height: number };
  flowAxis: "x" | "y";
  markers: {
    text: "C" | "T" | "IgM" | "IgG" | "CHL" | "GON";
    role: "control" | "test";
    printedPoint: ImagePoint;
    stripFraction: number;
    // Coordinates in the rectified strip, not the original photo.
    measurementRegion: { x: number; y: number; width: number; height: number };
    // Agreed vision observations, NOT a diagnosis or pixel-threshold decision.
    bandObservation: "seen" | "not-seen" | "uncertain";
    measurement: null | {
      status: string; contrast: number; backgroundNoise: number; signalToNoise: number;
      spatialSupport: number; stabilityCount: number; flags: string[];
    };
  }[];
};
export type CassetteMappingReport = {
  version: string;
  status: "mapped" | "unavailable";
  purpose: "developmental-shadow-only";
  reason?: string;
  imageHash?: string;
  reportHash?: string;
  imageSize?: { width: number; height: number };
  cassetteCorners?: ImageQuad;
  margins?: { left: number; top: number; right: number; bottom: number };
  windows: MappedCassetteWindow[];
  calibration: {
    geometry: "image-derived" | "unavailable";
    optical: "not-calibrated";
    manufacturerProfile: "not-verified";
  };
  limitations: string[];
};

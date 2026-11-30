export type HazardClass =
  | 'stairs'
  | 'curb'
  | 'obstacle'
  | 'vehicle'
  | 'door'
  | 'crosswalk'
  | 'sign'
  | 'person'
  | 'other';

export type Direction = 'ahead' | 'slightly-left' | 'left' | 'slightly-right' | 'right';

export type DistanceBand = 'immediate' | 'two-steps' | 'several-steps' | 'far';

export type Detection = {
  id: string;
  class: HazardClass;
  confidence: number;
  direction: Direction;
  distance: DistanceBand;
  label?: string;
  /** Unix ms when the frame was captured. */
  at: number;
};

export type DetectorResult = {
  detections: Detection[];
  /** True if the frame or a derived crop left the device. */
  leftDevice: boolean;
  source: 'on-device' | 'online' | 'stub';
};

export type SceneDetector = {
  id: string;
  mode: 'on-device' | 'online' | 'stub';
  /** Optional. Implementations may ignore the frame and return a stub result. */
  detect: (frame: { uri?: string; capturedAt: number }) => Promise<DetectorResult>;
};

export const TAU = Math.PI * 2;

export interface RadarBlipSweepState {
  /** Angular lag behind the leading radar beam in [0, 2π). 0 means beam is crossing the blip right now. */
  deltaAngle: number;
  /** Real P39 phosphor persistence intensity in [0.16, 1.0]. */
  persistence: number;
  /** Sharp flare pulse [0, 1] as the sweeping scan line crosses the target. */
  flash: number;
  /** Expanding echo ring progress [0, 1] immediately after contact, or null when inactive. */
  ringProgress: number | null;
  /** True while the leading scan beam is actively illuminating the blip. */
  inBeam: boolean;
}

/**
 * Normalizes any angle in radians into [0, 2π).
 */
export function normalizeAngleRad(angle: number): number {
  const m = angle % TAU;
  return m < 0 ? m + TAU : m;
}

/**
 * Converts a player-relative blip vector (relX right, relZ back) into clockwise radar bearing
 * where 0 = 12 o'clock (straight ahead) and π/2 = 3 o'clock (right).
 */
export function getRadarBlipBearing(relX: number, relZ: number): number {
  return normalizeAngleRad(Math.atan2(relZ, relX) + Math.PI * 0.5);
}

/**
 * Computes realistic CRT phosphor sweep response (afterglow decay, crossing flare, echo ring)
 * for a single radar blip given the current clockwise sweep beam angle.
 */
export function computeRadarBlipSweepState(
  sweepAngle: number,
  relX: number,
  relZ: number,
): RadarBlipSweepState {
  const bearing = getRadarBlipBearing(relX, relZ);
  const deltaAngle = normalizeAngleRad(sweepAngle - bearing);

  // Authentic exponential CRT phosphor decay with faint memory floor so targets stay readable
  const decay = Math.exp(-deltaAngle * 0.65);
  const persistence = 0.16 + decay * 0.84;

  // Bright phosphor hit flare right as the beam sweeps past the target
  const flareWindow = 0.34;
  const flash = deltaAngle < flareWindow ? Math.pow(1 - deltaAngle / flareWindow, 1.8) : 0;

  // Expanding concentric echo ping immediately after contact
  const ringWindow = 0.95;
  const ringProgress = deltaAngle < ringWindow ? deltaAngle / ringWindow : null;

  return {
    deltaAngle,
    persistence,
    flash,
    ringProgress,
    inBeam: deltaAngle < 0.12,
  };
}

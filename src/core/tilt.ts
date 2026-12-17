export type TiltGesture = "down" | "up";

export const TILT_TRIGGER_DEGREES = 35;
export const TILT_REARM_DEGREES = 15;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Raw gamma flips between +90 and -90 exactly when the phone is upright on a forehead,
// so use the screen's elevation (0 upright, +90 facing the ceiling, -90 facing the floor), which stays continuous.
export function screenElevation(beta: number, gamma: number): number {
  const upComponent = Math.cos(toRadians(beta)) * Math.cos(toRadians(gamma));
  return (Math.asin(Math.max(-1, Math.min(1, upComponent))) * 180) / Math.PI;
}

export interface TiltDetector {
  calibrate: (elevation: number) => void;
  update: (elevation: number) => TiltGesture | null;
  reset: () => void;
}

export function createTiltDetector(trigger = TILT_TRIGGER_DEGREES, rearm = TILT_REARM_DEGREES): TiltDetector {
  let neutral = 0;
  let calibrationSamples: number[] = [];
  let armed = true;

  return {
    calibrate(elevation) {
      calibrationSamples.push(elevation);
      neutral = calibrationSamples.reduce((sum, sample) => sum + sample, 0) / calibrationSamples.length;
    },
    update(elevation) {
      const offset = elevation - neutral;
      if (!armed) {
        if (Math.abs(offset) <= rearm) armed = true;
        return null;
      }
      if (offset <= -trigger) {
        armed = false;
        return "down";
      }
      if (offset >= trigger) {
        armed = false;
        return "up";
      }
      return null;
    },
    reset() {
      neutral = 0;
      calibrationSamples = [];
      armed = true;
    },
  };
}

interface OrientationPermissionApi {
  requestPermission?: () => Promise<"granted" | "denied">;
}

export type TiltPermission = "granted" | "denied" | "unsupported";

// iOS only grants motion access from inside a user gesture, so call this first thing in the tap handler.
export function requestTiltPermission(): Promise<TiltPermission> {
  if (typeof DeviceOrientationEvent === "undefined") return Promise.resolve("unsupported");
  const api = DeviceOrientationEvent as unknown as OrientationPermissionApi;
  if (typeof api.requestPermission !== "function") return Promise.resolve("granted");
  return api.requestPermission().catch(() => "denied" as const);
}

export function listenToElevation(onElevation: (elevation: number) => void): () => void {
  const handle = (event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return;
    onElevation(screenElevation(event.beta, event.gamma));
  };
  window.addEventListener("deviceorientation", handle);
  return () => {
    window.removeEventListener("deviceorientation", handle);
  };
}

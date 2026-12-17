import { createTiltDetector, screenElevation } from "./tilt.ts";

describe("screenElevation", () => {
  it("reads 90 face up, 0 upright and -90 face down", () => {
    expect(screenElevation(0, 0)).toBeCloseTo(90);
    expect(screenElevation(0, 90)).toBeCloseTo(0);
    expect(screenElevation(0, -90)).toBeCloseTo(0);
    expect(screenElevation(180, 0)).toBeCloseTo(-90);
  });

  it("stays continuous where gamma flips sign on a phone held upright in landscape", () => {
    const leaningBack = screenElevation(0, -88);
    const leaningBackFlipped = screenElevation(180, 88);
    expect(Math.abs(leaningBack - -leaningBackFlipped)).toBeLessThan(0.001);
    expect(Math.abs(leaningBack)).toBeLessThan(3);
  });

  it("goes negative as an upright landscape phone tilts its screen towards the floor", () => {
    expect(screenElevation(180, 60)).toBeCloseTo(-30);
    expect(screenElevation(0, 60)).toBeCloseTo(30);
  });
});

describe("createTiltDetector", () => {
  it("fires down and up past the trigger angle", () => {
    const detector = createTiltDetector(35, 15);
    expect(detector.update(-20)).toBeNull();
    expect(detector.update(-36)).toBe("down");
    expect(detector.update(0)).toBeNull();
    expect(detector.update(40)).toBe("up");
  });

  it("does not fire again until the phone comes back near neutral", () => {
    const detector = createTiltDetector(35, 15);
    expect(detector.update(-40)).toBe("down");
    expect(detector.update(-60)).toBeNull();
    expect(detector.update(-20)).toBeNull();
    expect(detector.update(-50)).toBeNull();
    expect(detector.update(-10)).toBeNull();
    expect(detector.update(-40)).toBe("down");
  });

  it("measures from the calibrated neutral position", () => {
    const detector = createTiltDetector(35, 15);
    detector.calibrate(20);
    detector.calibrate(10);
    expect(detector.update(-10)).toBeNull();
    expect(detector.update(-21)).toBe("down");
  });

  it("forgets calibration on reset", () => {
    const detector = createTiltDetector(35, 15);
    detector.calibrate(30);
    detector.reset();
    expect(detector.update(-36)).toBe("down");
  });
});

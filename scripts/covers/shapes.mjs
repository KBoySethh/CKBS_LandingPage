/**
 * The plain volumes that hide under the covers, in metres, front towards +z. They are generic on
 * purpose: none of them is taken from a real machine.
 */

const box = (at, size, round, tilt = 0) => {
  const [hx, hy, hz] = size.map((v) => v / 2 - round);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return (px, py, pz) => {
    const dy = py - at[1];
    const dz = pz - at[2];
    const x = Math.abs(px - at[0]) - hx;
    const y = Math.abs(dy * cos + dz * sin) - hy;
    const z = Math.abs(dz * cos - dy * sin) - hz;
    const outside = Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0));
    return outside + Math.min(Math.max(x, y, z), 0) - round;
  };
};

const capsule = (a, b, radius) => {
  const d = b.map((v, i) => v - a[i]);
  const length2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const t = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / length2));
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - radius;
  };
};

/**
 * sheet: `cap` is the flat middle and `flare` how much the rest widens (see layOut), `reach` the
 * distance from the middle to the edge sideways and to the front, `corner` how square the sheet is
 * (2 is round), `turn` its angle, `gathered` and `wave` the waves it starts with (see gather).
 * Another `seed` gives other folds.
 */
export const covers = {
  // An upright column with a wider head and a small shelf at hand height.
  'cover-tower': {
    height: 1.45,
    parts: [
      box([0, 0.09, 0], [0.48, 0.18, 0.46], 0.05),
      box([0, 0.6, -0.03], [0.36, 1.1, 0.32], 0.05),
      box([0, 0.86, 0.14], [0.46, 0.07, 0.36], 0.03),
      box([0, 1.265, -0.02], [0.5, 0.35, 0.34], 0.05),
    ],
    sheet: { cap: 0.2, flare: 0.9, reach: [1.74, 1.67], corner: 2.3, turn: 0.07, seed: 6, gathered: 0.2, wave: 0.24 },
  },
  // A trolley with a screen tilted back on top and a holder on one side.
  'cover-cart': {
    height: 1.2,
    parts: [
      box([0, 0.4, 0], [0.5, 0.72, 0.5], 0.05),
      box([0, 0.85, -0.1], [0.1, 0.3, 0.08], 0.03),
      box([0, 1.005, -0.09], [0.46, 0.34, 0.17], 0.045, -0.22),
      capsule([0.22, 0.66, 0], [0.38, 0.9, 0.04], 0.035),
    ],
    sheet: { cap: 0.2, flare: 0.9, reach: [1.47, 1.37], corner: 2.3, turn: -0.06, seed: 7, gathered: 0.2, wave: 0.22 },
  },
  // A broad low unit with a raised back, standing on a pedestal.
  'cover-tabletop': {
    height: 0.95,
    parts: [
      box([0, 0.29, 0], [0.5, 0.58, 0.38], 0.05),
      box([0, 0.63, 0.02], [0.72, 0.15, 0.5], 0.045),
      box([0, 0.8, -0.09], [0.5, 0.28, 0.24], 0.05),
    ],
    sheet: { cap: 0.25, flare: 0.9, reach: [1.32, 1.17], corner: 2.4, turn: 0.05, seed: 3, gathered: 0.22, wave: 0.24 },
  },
};

// The Pepper Pier circuit: a closed spline through hand-placed corners,
// sampled once into a centerline every other system measures against.
import { TRACK_WIDTH } from "./config.js";

// Control points, clockwise from the start straight (bottom). The loop
// mixes a fast pier straight, a hairpin around the lighthouse (top
// right), an S-bend through the market, and a downhill sweeper home.
const CONTROL = [
  [520, 1450], [1150, 1480], [1750, 1420], [2150, 1180], [2280, 820],
  [2050, 470], [1620, 300], [1180, 430], [900, 300], [560, 420],
  [330, 720], [420, 1080], [520, 1450],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const CENTERLINE = (() => {
  const pts = [];
  const n = CONTROL.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[i + 1], p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < 24; s++) pts.push(catmullRom(p0, p1, p2, p3, s / 24));
  }
  return pts;
})();

export const TRACK_LENGTH = CENTERLINE.length;

// Nearest centerline sample near a hint index (karts only ever need a
// local search; a full scan is the fallback for teleports).
export function nearestIndex(x, y, hint = -1) {
  let best = 0, bestD = Infinity;
  const scan = (i) => {
    const dx = CENTERLINE[i][0] - x, dy = CENTERLINE[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  };
  if (hint >= 0) {
    for (let k = -40; k <= 40; k++) scan((hint + k + TRACK_LENGTH) % TRACK_LENGTH);
  } else {
    for (let i = 0; i < TRACK_LENGTH; i++) scan(i);
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function pointAt(index, lane = 0) {
  const i = ((index % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  const [x, y] = CENTERLINE[i];
  const [nx, ny] = CENTERLINE[(i + 1) % TRACK_LENGTH];
  const [px, py] = CENTERLINE[(i - 1 + TRACK_LENGTH) % TRACK_LENGTH];
  let tx = nx - px, ty = ny - py;
  const len = Math.hypot(tx, ty) || 1;
  tx /= len; ty /= len;
  return { x: x - ty * lane, y: y + tx * lane, angle: Math.atan2(ty, tx) };
}

export const isOnTrack = (dist) => dist <= TRACK_WIDTH / 2;

// Item boxes sit in rows across the track at three corners; boost pads
// reward the brave line through the hairpin exit and the market S.
export const ITEM_BOX_SPOTS = [30, 95, 170, 235].flatMap((idx) =>
  [-62, 0, 62].map((lane) => ({ ...pointAt(idx, lane), taken: 0 })));
export const BOOST_PADS = [58, 205].map((idx) => pointAt(idx, 0));

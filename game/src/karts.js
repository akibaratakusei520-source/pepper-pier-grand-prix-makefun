// Kart physics, the AI drivers, and race progress (laps and places).
import { RACERS, TOTAL_LAPS } from "./config.js";
import { CENTERLINE, TRACK_LENGTH, nearestIndex, pointAt, isOnTrack } from "./track.js";

export function makeGrid() {
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2), lane = i % 2 === 0 ? -48 : 48;
    const start = pointAt(-6 - row * 7, lane);
    return {
      ...r, isPlayer: i === 0,
      x: start.x, y: start.y, angle: start.angle, speed: 0,
      index: ((TRACK_LENGTH - 6 - row * 7) % TRACK_LENGTH),
      lap: 1, progress: -6 - row * 7, finished: 0,
      item: null, shield: 0, boost: 0, spin: 0, driftCharge: 0,
      lane: lane * 0.7, wobble: Math.random() * Math.PI * 2,
    };
  });
}

const wrapDelta = (d) => ((d + TRACK_LENGTH * 1.5) % TRACK_LENGTH) - TRACK_LENGTH / 2;

export function driveKart(k, input, dt, hazards) {
  if (k.spin > 0) {
    k.spin -= dt;
    k.angle += dt * 9;
    k.speed *= Math.pow(0.12, dt);
  } else {
    const near = nearestIndex(k.x, k.y, k.index);
    const onRoad = isOnTrack(near.dist);
    const top = (k.boost > 0 ? 560 : 385) * (onRoad ? 1 : 0.42);
    if (k.boost > 0) k.boost -= dt;
    if (input.throttle) k.speed += (k.boost > 0 ? 520 : 330) * dt;
    if (input.brake) k.speed -= 420 * dt;
    k.speed -= k.speed * (input.throttle ? 0.55 : 1.15) * dt;
    k.speed = Math.max(-90, Math.min(top, k.speed));
    const grip = input.drift && Math.abs(k.speed) > 150 ? 1.55 : 1.0;
    const steerRate = 2.35 * grip * Math.min(1, Math.abs(k.speed) / 190);
    k.angle += input.steer * steerRate * dt * Math.sign(k.speed || 1);
    if (input.drift && input.steer !== 0 && Math.abs(k.speed) > 170) {
      k.driftCharge = Math.min(1.4, k.driftCharge + dt);
    } else if (k.driftCharge > 0.55) {
      k.boost = Math.max(k.boost, 0.55 + k.driftCharge * 0.45); // drift release pays out
      k.driftCharge = 0;
    } else k.driftCharge = 0;
  }
  k.x += Math.cos(k.angle) * k.speed * dt;
  k.y += Math.sin(k.angle) * k.speed * dt;
  // Progress: unwrap the centerline index so laps and places are honest.
  const near = nearestIndex(k.x, k.y, k.index);
  k.progress += wrapDelta(near.index - k.index);
  k.index = near.index;
  k.lap = Math.min(TOTAL_LAPS, Math.floor(k.progress / TRACK_LENGTH) + 1);
  if (!k.finished && k.progress >= TRACK_LENGTH * TOTAL_LAPS) k.finished = performance.now();
  // Slick peels: shield eats one, otherwise exactly one spin.
  for (const h of hazards) {
    if (h.owner === k || h.dead) continue;
    if (Math.hypot(h.x - k.x, h.y - k.y) < 30) {
      h.dead = true;
      if (k.shield > 0) k.shield = 0;
      else if (k.spin <= 0) k.spin = 0.85;
    }
  }
}

export function aiInput(k, dt, leaderProgress) {
  k.wobble += dt * 0.7;
  const lane = k.lane + Math.sin(k.wobble) * 34;
  const target = pointAt(k.index + 16, lane);
  let want = Math.atan2(target.y - k.y, target.x - k.x) - k.angle;
  want = Math.atan2(Math.sin(want), Math.cos(want));
  // Gentle rubber-banding keeps the pack honest but beatable.
  const gap = leaderProgress - k.progress;
  const pace = k.skill * (gap > 160 ? 1.045 : gap < -160 ? 0.965 : 1);
  return {
    throttle: Math.abs(want) < 1.15,
    brake: Math.abs(want) > 0.85 && k.speed > 240 * pace,
    steer: Math.max(-1, Math.min(1, want * 2.4)),
    drift: Math.abs(want) > 0.5 && k.speed > 230,
    pace,
  };
}

export function rankings(karts) {
  return [...karts].sort((a, b) =>
    (a.finished && b.finished ? a.finished - b.finished
      : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
}

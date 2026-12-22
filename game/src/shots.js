// Deterministic screenshot setups (?shot=start|race|item|finish): the
// real game, posed mid-action so screenshots show actual gameplay.
import { ITEMS } from "./config.js";
import { pointAt } from "./track.js";
import { rankings } from "./karts.js";

export function applyShot(state, reset) {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return;
  if (shot === "start") return; // title over the full circuit
  reset();
  state.phase = "race"; state.message = "";
  const place = (k, idx, lane, speed) => {
    const p = pointAt(idx, lane);
    k.x = p.x; k.y = p.y; k.angle = p.angle; k.speed = speed;
    k.index = idx; k.progress = idx;
  };
  if (shot === "race") {
    // The pack storms the pier straight, player mid-pack with a pepper.
    state.karts.forEach((k, i) => place(k, 44 - i * 5, (i % 2 ? 46 : -46), 330));
    state.karts[0].item = ITEMS[0];
    state.karts[0].lap = 2;
    state.karts[2].boost = 1;
  } else if (shot === "item") {
    // Hairpin exit: item boxes ahead, a peel dropped, bubble up.
    state.karts.forEach((k, i) => place(k, 88 - i * 6, (i % 2 ? 40 : -40), 300));
    state.karts[0].item = ITEMS[1];
    state.karts[0].shield = 1;
    state.karts[0].lap = 3;
    const peel = pointAt(80, -20);
    state.hazards.push({ x: peel.x, y: peel.y, owner: state.karts[0], dead: false });
  } else if (shot === "finish") {
    state.karts.forEach((k, i) => {
      place(k, 280 - i * 4, (i % 2 ? 42 : -42), 280);
      k.progress = 288 * 3 - i * 9;
      k.finished = 1000 + i * 700;
      k.lap = 3;
    });
    state.phase = "finish";
  }
  state.order = rankings(state.karts);
}

// Pepper Pier Grand Prix — race state, items, camera and the main loop.
import { ITEMS } from "./config.js";
import { ITEM_BOX_SPOTS, BOOST_PADS } from "./track.js";
import { makeGrid, driveKart, aiInput, rankings } from "./karts.js";
import { playerInput } from "./input.js";
import { drawWorld, drawHud, drawTitle, drawFinish } from "./render.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 0, H = 0;
function resize() {
  W = canvas.width = innerWidth * devicePixelRatio;
  H = canvas.height = innerHeight * devicePixelRatio;
}
addEventListener("resize", resize); resize();

export const state = {
  phase: "title", // title | countdown | race | finish
  karts: makeGrid(), hazards: [], order: [], message: "", clock: 0,
};
state.order = rankings(state.karts);

function reset() {
  state.karts = makeGrid();
  state.hazards = [];
  for (const box of ITEM_BOX_SPOTS) box.taken = 0;
  state.order = rankings(state.karts);
  state.phase = "countdown"; state.clock = 3.6; state.message = "";
}

function giveItem(k) {
  // Comeback weighting: the further back you are, the spicier the box.
  const place = state.order.indexOf(k);
  const pool = place < 2 ? [ITEMS[1], ITEMS[2]] : ITEMS;
  k.item = pool[Math.floor(Math.random() * pool.length)];
}

function useItem(k) {
  if (!k.item) return;
  if (k.item.id === "pepper") k.boost = Math.max(k.boost, 1.5);
  if (k.item.id === "bubble") k.shield = 1;
  if (k.item.id === "peel") {
    state.hazards.push({
      x: k.x - Math.cos(k.angle) * 46, y: k.y - Math.sin(k.angle) * 46,
      owner: k, dead: false,
    });
  }
  k.item = null;
}

let itemLatch = false;
function step(dt) {
  state.clock -= dt;
  if (state.phase === "countdown") {
    state.message = state.clock > 0.6 ? String(Math.ceil(state.clock - 0.6)) : "GO!";
    if (state.clock <= 0) { state.phase = "race"; state.message = ""; }
    return;
  }
  if (state.phase !== "race") return;
  const input = playerInput();
  if (input.useItem && !itemLatch) useItem(state.karts[0]);
  itemLatch = input.useItem;
  const leader = Math.max(...state.karts.map((k) => k.progress));
  for (const k of state.karts) {
    if (k.finished) { driveKart(k, { throttle: true, steer: 0 }, dt, state.hazards); continue; }
    if (k.isPlayer) driveKart(k, input, dt, state.hazards);
    else {
      const ai = aiInput(k, dt, leader);
      driveKart(k, { ...ai, throttle: ai.throttle }, dt, state.hazards);
      if (k.item && Math.random() < dt * 0.35) useItem(k);
    }
    for (const box of ITEM_BOX_SPOTS) {
      if (box.taken <= 0 && !k.item && Math.hypot(box.x - k.x, box.y - k.y) < 38) {
        box.taken = 4; giveItem(k);
      }
    }
    for (const pad of BOOST_PADS)
      if (Math.hypot(pad.x - k.x, pad.y - k.y) < 52) k.boost = Math.max(k.boost, 0.9);
  }
  for (const box of ITEM_BOX_SPOTS) if (box.taken > 0) box.taken -= dt;
  state.hazards = state.hazards.filter((h) => !h.dead);
  // Kart-on-kart bumps: soft push-apart, nobody gets launched.
  for (let i = 0; i < state.karts.length; i++) for (let j = i + 1; j < state.karts.length; j++) {
    const a = state.karts[i], b = state.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 46) {
      const push = (46 - d) / 2;
      a.x -= dx / d * push; a.y -= dy / d * push;
      b.x += dx / d * push; b.y += dy / d * push;
    }
  }
  state.order = rankings(state.karts);
  const player = state.karts[0];
  if (player.finished && state.phase === "race") {
    state.phase = "finish";
    document.getElementById("status").textContent =
      `Finished ${state.order.indexOf(player) + 1} of 8`;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - (frame.last || now)) / 1000);
  frame.last = now;
  const input = playerInput();
  if (state.phase === "title" && input.restart) reset();
  if (state.phase === "finish" && input.restart) reset();
  step(dt);
  const player = state.karts[0];
  const zoom = Math.min(W / 1150, H / 760) * (state.phase === "title" ? 0.62 : 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#2d5a3d"; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom);
  const cam = state.phase === "title" ? { x: 1300, y: 900 } : { x: player.x, y: player.y };
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, state, cam, { w: W / zoom / 2 + 120, h: H / zoom / 2 + 120 });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state.phase === "title") drawTitle(ctx, W, H);
  else if (state.phase === "finish") { drawHud(ctx, state, W, H); drawFinish(ctx, state, W, H); }
  else drawHud(ctx, state, W, H);
}
canvas.addEventListener("pointerdown", () => {
  if (state.phase === "title" || state.phase === "finish") reset();
});
applyShot(state, reset);
requestAnimationFrame(frame);

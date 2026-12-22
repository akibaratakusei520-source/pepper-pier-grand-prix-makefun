// All drawing: the pier-side circuit, karts, items, HUD and minimap.
import { TRACK_WIDTH, TOTAL_LAPS, WORLD } from "./config.js";
import { CENTERLINE, TRACK_LENGTH, ITEM_BOX_SPOTS, BOOST_PADS, pointAt } from "./track.js";

// Deterministic scenery (trees, tents, crates) scattered off the road.
const SCENERY = (() => {
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const out = [];
  while (out.length < 240) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    let d = Infinity;
    for (let i = 0; i < TRACK_LENGTH; i += 4) {
      const dx = CENTERLINE[i][0] - x, dy = CENTERLINE[i][1] - y;
      d = Math.min(d, dx * dx + dy * dy);
    }
    if (d > (TRACK_WIDTH / 2 + 55) ** 2) out.push({ x, y, r: 16 + rnd() * 26, kind: rnd() });
  }
  return out;
})();

function ribbon(ctx, width, style, dash = []) {
  ctx.beginPath();
  CENTERLINE.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.closePath();
  ctx.lineWidth = width; ctx.strokeStyle = style;
  ctx.lineJoin = "round"; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
}

export function drawWorld(ctx, state, cam, view) {
  ctx.fillStyle = "#3e7d4e"; ctx.fillRect(cam.x - view.w, cam.y - view.h, view.w * 2, view.h * 2);
  // Mown stripes on the infield grass.
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let x = Math.floor((cam.x - view.w) / 180) * 180; x < cam.x + view.w; x += 360)
    ctx.fillRect(x, cam.y - view.h, 180, view.h * 2);
  for (const s of SCENERY) {
    if (Math.abs(s.x - cam.x) > view.w + 80 || Math.abs(s.y - cam.y) > view.h + 80) continue;
    if (s.kind < 0.72) { // round tree with a shadow
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath(); ctx.ellipse(s.x + 7, s.y + 9, s.r, s.r * 0.7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = s.kind < 0.36 ? "#2d6a4f" : "#40916c";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath(); ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.45, 0, 7); ctx.fill();
    } else { // market tent
      ctx.fillStyle = s.kind < 0.86 ? "#e76f51" : "#e9c46a";
      ctx.beginPath();
      ctx.moveTo(s.x - s.r, s.y + s.r * 0.7); ctx.lineTo(s.x, s.y - s.r);
      ctx.lineTo(s.x + s.r, s.y + s.r * 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(s.x - 3, s.y - s.r * 0.55, 6, s.r * 1.25);
    }
  }
  ribbon(ctx, TRACK_WIDTH + 34, "#c1443c");            // red kerb edge
  ribbon(ctx, TRACK_WIDTH + 18, "#f4f1de");            // white kerb edge
  ribbon(ctx, TRACK_WIDTH, "#4a4e57");                 // asphalt
  ribbon(ctx, TRACK_WIDTH - 14, "#545964");
  ribbon(ctx, 5, "rgba(255,255,255,0.65)", [34, 30]); // centre dashes
  // Start/finish chequers.
  const start = pointAt(0, 0);
  ctx.save(); ctx.translate(start.x, start.y); ctx.rotate(start.angle);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#141414" : "#fafafa";
    ctx.fillRect(-14 + r * 10, -TRACK_WIDTH / 2 + c * (TRACK_WIDTH / 8), 10, TRACK_WIDTH / 8);
  }
  ctx.restore();
  // Boost pads: glowing chevrons on the brave line.
  for (const pad of BOOST_PADS) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = "rgba(255,140,0,0.85)";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-26 + i * 26, -34); ctx.lineTo(2 + i * 26, 0); ctx.lineTo(-26 + i * 26, 34);
      ctx.lineTo(-12 + i * 26, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Item boxes: spinning gift cubes.
  const t = performance.now() / 1000;
  for (const box of ITEM_BOX_SPOTS) {
    if (box.taken > 0) continue;
    ctx.save(); ctx.translate(box.x, box.y + Math.sin(t * 3 + box.x) * 4); ctx.rotate(t * 1.6);
    ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#b5179e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-19, -19, 38, 38, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b5179e"; ctx.font = "bold 26px system-ui";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 1);
    ctx.restore();
  }
  for (const h of state.hazards) {
    if (h.dead) continue;
    ctx.font = "30px system-ui"; ctx.textAlign = "center";
    ctx.fillText("🍌", h.x, h.y + 10);
  }
  for (const k of state.karts) drawKart(ctx, k);
}

function drawKart(ctx, k) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(4, 7, 30, 19, 0, 0, 7); ctx.fill();
  ctx.rotate(k.angle);
  if (k.boost > 0) { // pepper flames
    ctx.fillStyle = "rgba(255,110,0,0.9)";
    ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(-58 - Math.random() * 22, 0);
    ctx.lineTo(-26, 8); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#1b1b1b"; // wheels
  for (const [wx, wy] of [[16, -17], [16, 17], [-17, -17], [-17, 17]]) {
    ctx.beginPath(); ctx.roundRect(wx - 8, wy - 5, 16, 10, 4); ctx.fill();
  }
  ctx.fillStyle = k.color; // body
  ctx.beginPath(); ctx.roundRect(-27, -16, 54, 32, 12); ctx.fill();
  ctx.fillStyle = k.accent; // nose stripe and spoiler
  ctx.beginPath(); ctx.roundRect(10, -6, 18, 12, 5); ctx.fill();
  ctx.fillRect(-30, -19, 7, 38);
  ctx.fillStyle = "#22223b"; // seat
  ctx.beginPath(); ctx.roundRect(-14, -11, 22, 22, 7); ctx.fill();
  ctx.fillStyle = k.accent; // driver helmet
  ctx.beginPath(); ctx.arc(-3, 0, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#22223b";
  ctx.beginPath(); ctx.roundRect(2, -7, 8, 14, 4); ctx.fill(); // visor
  ctx.restore();
  if (k.shield > 0) {
    ctx.strokeStyle = "rgba(120,220,255,0.85)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(k.x, k.y, 40, 0, 7); ctx.stroke();
  }
  if (k.isPlayer) { // marker so you never lose yourself in the pack
    ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#7f4f24"; ctx.lineWidth = 2;
    const bob = Math.sin(performance.now() / 220) * 4;
    ctx.beginPath();
    ctx.moveTo(k.x - 11, k.y - 58 + bob); ctx.lineTo(k.x + 11, k.y - 58 + bob);
    ctx.lineTo(k.x, k.y - 40 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

export function drawHud(ctx, state, w, h) {
  const player = state.karts[0];
  const place = state.order.indexOf(player) + 1;
  ctx.textBaseline = "alphabetic";
  const panel = (x, y, pw, ph) => {
    ctx.fillStyle = "rgba(16,24,32,0.72)";
    ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 14); ctx.fill();
  };
  panel(18, 18, 238, 96);
  ctx.fillStyle = "#ffd166"; ctx.font = "900 52px system-ui"; ctx.textAlign = "left";
  ctx.fillText(`${place}${["st", "nd", "rd"][place - 1] || "th"}`, 36, 78);
  ctx.fillStyle = "#fff"; ctx.font = "700 25px system-ui";
  ctx.fillText(`Lap ${player.lap}/${TOTAL_LAPS}`, 140, 58);
  ctx.font = "600 19px system-ui"; ctx.fillStyle = "#cfe3ef";
  ctx.fillText(`${Math.max(0, Math.round(player.speed * 0.36))} km/h`, 140, 88);
  // Item slot.
  panel(w - 168, 18, 150, 96);
  ctx.textAlign = "center";
  if (player.item) {
    ctx.font = "46px system-ui"; ctx.fillText(player.item.icon, w - 93, 72);
    ctx.fillStyle = "#fff"; ctx.font = "700 17px system-ui";
    ctx.fillText(player.item.label, w - 93, 100);
  } else {
    ctx.fillStyle = "#8fa6b5"; ctx.font = "700 17px system-ui";
    ctx.fillText("no item", w - 93, 60);
    ctx.font = "600 14px system-ui"; ctx.fillText("hit a ? box", w - 93, 84);
  }
  // Drift charge bar.
  if (player.driftCharge > 0.05) {
    panel(w / 2 - 130, h - 58, 260, 34);
    ctx.fillStyle = player.driftCharge > 0.55 ? "#ff8500" : "#4cc9f0";
    ctx.beginPath();
    ctx.roundRect(w / 2 - 118, h - 48, 236 * Math.min(1, player.driftCharge / 1.1), 14, 7);
    ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 14px system-ui";
    ctx.fillText(player.driftCharge > 0.55 ? "RELEASE FOR BOOST!" : "DRIFTING…", w / 2, h - 64);
  }
  drawMinimap(ctx, state, w, h);
  if (state.message) {
    ctx.textAlign = "center";
    ctx.font = "900 64px system-ui";
    ctx.lineWidth = 10; ctx.strokeStyle = "rgba(16,24,32,0.8)";
    ctx.strokeText(state.message, w / 2, h * 0.34);
    ctx.fillStyle = "#ffd166"; ctx.fillText(state.message, w / 2, h * 0.34);
  }
}

function drawMinimap(ctx, state, w, h) {
  const mw = 230, mh = 158, x0 = w - mw - 18, y0 = h - mh - 18;
  ctx.fillStyle = "rgba(16,24,32,0.66)";
  ctx.beginPath(); ctx.roundRect(x0, y0, mw, mh, 14); ctx.fill();
  const sx = (x) => x0 + 12 + (x / WORLD.w) * (mw - 24);
  const sy = (y) => y0 + 10 + (y / WORLD.h) * (mh - 20);
  ctx.beginPath();
  CENTERLINE.forEach(([x, y], i) => i === 0 ? ctx.moveTo(sx(x), sy(y)) : ctx.lineTo(sx(x), sy(y)));
  ctx.closePath(); ctx.strokeStyle = "#e8e8e8"; ctx.lineWidth = 5; ctx.stroke();
  for (const k of state.karts) {
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 6 : 4.5, 0, 7); ctx.fill();
    if (k.isPlayer) { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
}

export function drawTitle(ctx, w, h) {
  ctx.fillStyle = "rgba(10,26,20,0.45)"; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.font = "900 76px system-ui"; ctx.lineWidth = 12; ctx.strokeStyle = "#173d2a";
  ctx.strokeText("PEPPER PIER", w / 2, h * 0.30);
  ctx.fillStyle = "#ffd166"; ctx.fillText("PEPPER PIER", w / 2, h * 0.30);
  ctx.font = "900 44px system-ui"; ctx.strokeText("GRAND PRIX", w / 2, h * 0.30 + 58);
  ctx.fillStyle = "#fff"; ctx.fillText("GRAND PRIX", w / 2, h * 0.30 + 58);
  ctx.font = "600 23px system-ui"; ctx.fillStyle = "#eaf6ec";
  ctx.fillText("8 karts · 3 laps · item boxes, boost pads and one very smug lighthouse hairpin", w / 2, h * 0.30 + 112);
  ctx.font = "700 24px system-ui"; ctx.fillStyle = "#ffd166";
  ctx.fillText("Press ENTER or click to race", w / 2, h * 0.72);
  ctx.font = "600 19px system-ui"; ctx.fillStyle = "#cfe3ef";
  ctx.fillText("Arrows / WASD drive · SHIFT drift (release for boost) · SPACE use item", w / 2, h * 0.72 + 38);
}

export function drawFinish(ctx, state, w, h) {
  ctx.fillStyle = "rgba(10,20,28,0.62)"; ctx.fillRect(0, 0, w, h);
  const place = state.order.indexOf(state.karts[0]) + 1;
  ctx.textAlign = "center";
  ctx.font = "900 62px system-ui"; ctx.fillStyle = "#ffd166";
  ctx.fillText(place === 1 ? "🏆 YOU WIN THE PIER!" : `FINISHED ${place}${["st", "nd", "rd"][place - 1] || "th"}`, w / 2, h * 0.20);
  ctx.font = "700 27px system-ui";
  state.order.forEach((k, i) => {
    ctx.fillStyle = k.isPlayer ? "#ffd166" : "#eef4f6";
    ctx.fillText(`${i + 1}.  ${k.name}`, w / 2, h * 0.20 + 58 + i * 40);
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(w / 2 - 150, h * 0.20 + 48 + i * 40, 11, 0, 7); ctx.fill();
  });
  ctx.font = "700 22px system-ui"; ctx.fillStyle = "#cfe3ef";
  ctx.fillText("Press R to race again", w / 2, h * 0.20 + 58 + 8 * 40 + 26);
}

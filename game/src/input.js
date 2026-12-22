// Keyboard and touch input, mapped to the four driving verbs.
export const keys = new Set();
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

export function playerInput() {
  const has = (...ks) => ks.some((k) => keys.has(k));
  return {
    throttle: has("arrowup", "w"),
    brake: has("arrowdown", "s"),
    steer: (has("arrowleft", "a") ? -1 : 0) + (has("arrowright", "d") ? 1 : 0),
    drift: has("shift"),
    useItem: has(" ", "e"),
    restart: has("r", "enter"),
  };
}

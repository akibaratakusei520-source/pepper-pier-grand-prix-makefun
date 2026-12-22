// Pepper Pier Grand Prix — shared constants and the starting grid.
export const WORLD = { w: 2600, h: 1750 };
export const TRACK_WIDTH = 210;
export const TOTAL_LAPS = 3;
export const KART_COUNT = 8;

export const RACERS = [
  { name: "You", color: "#e63946", accent: "#ffd166", skill: 1.0 },
  { name: "Miso", color: "#457b9d", accent: "#f1faee", skill: 0.985 },
  { name: "Bramble", color: "#2a9d8f", accent: "#e9c46a", skill: 0.975 },
  { name: "Pudding", color: "#f4a261", accent: "#264653", skill: 0.965 },
  { name: "Violetta", color: "#7b5ea7", accent: "#ffd6ff", skill: 0.955 },
  { name: "Sprout", color: "#6a994e", accent: "#f2e8cf", skill: 0.945 },
  { name: "Comet", color: "#4361ee", accent: "#4cc9f0", skill: 0.935 },
  { name: "Biscuit", color: "#bc6c25", accent: "#fefae0", skill: 0.925 },
];

export const ITEMS = [
  { id: "pepper", label: "Pepper Dash", icon: "🌶", blurb: "a fiery burst of speed" },
  { id: "peel", label: "Slick Peel", icon: "🍌", blurb: "drop it behind you; rivals spin once" },
  { id: "bubble", label: "Bubble Guard", icon: "🫧", blurb: "a shield that eats one hit" },
];

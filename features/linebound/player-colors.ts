export const playerColors = {
  teal: { label: "Teal", className: "text-player-one" },
  rose: { label: "Rose", className: "text-player-two" },
  blue: { label: "Blue", className: "text-player-three" },
  amber: { label: "Amber", className: "text-amber-700 dark:text-amber-300" },
  purple: {
    label: "Purple",
    className: "text-purple-700 dark:text-purple-300",
  },
  green: { label: "Green", className: "text-lime-800 dark:text-lime-300" },
} as const;

export type PlayerColor = keyof typeof playerColors;

export const defaultPlayerColors: readonly PlayerColor[] = [
  "teal",
  "rose",
  "blue",
];

export function isPlayerColor(value: unknown): value is PlayerColor {
  return typeof value === "string" && Object.hasOwn(playerColors, value);
}

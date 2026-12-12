import {
  defaultPlayerColors,
  playerColors,
  type PlayerColor,
} from "../player-colors";

export function playerColorClass(
  seat: number,
  color = defaultPlayerColors[seat],
) {
  return playerColors[color].className;
}

export function PlayerChip({
  seat,
  color,
  className = "size-4",
}: {
  seat: number;
  color?: PlayerColor;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full bg-current ${playerColorClass(seat, color)} ${className}`}
    />
  );
}

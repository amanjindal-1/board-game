export const playerColors = [
  "text-player-one",
  "text-player-two",
  "text-player-three",
];

export function PlayerChip({
  seat,
  className = "size-4",
}: {
  seat: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full bg-current ${playerColors[seat]} ${className}`}
    />
  );
}

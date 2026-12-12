const shapes = [
  "rounded-full bg-player-one",
  "rotate-45 scale-[.83] rounded-[19%] bg-player-two",
  "rounded-sm bg-player-three",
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
      className={`inline-block shrink-0 ${shapes[seat]} ${className}`}
    />
  );
}

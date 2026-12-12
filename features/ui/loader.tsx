export function Loader({
  label,
  className = "size-5",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      role={label ? "status" : undefined}
      className="inline-flex shrink-0 items-center"
    >
      <span
        aria-hidden="true"
        className={`inline-block rounded-full border-2 border-current/25 border-t-current motion-safe:animate-spin ${className}`}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

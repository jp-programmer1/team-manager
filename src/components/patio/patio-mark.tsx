import { cn } from "@/lib/utils";

/** Isotipo de Patio Apps: grilla de 3x3 con un hueco. */
export const PatioMark = ({
  className,
  color = "#245535",
}: {
  className?: string;
  color?: string;
}) => (
  <svg
    viewBox="0 0 28 28"
    aria-hidden="true"
    className={cn("size-7 shrink-0", className)}
  >
    {[
      [0, 0],
      [10, 0],
      [20, 0],
      [0, 10],
      [20, 10],
      [0, 20],
      [10, 20],
    ].map(([x, y]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" fill={color} />
    ))}
  </svg>
);

/** Iniciales para avatares: "Emir Pérez" → "EP". */
export const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

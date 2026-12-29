/** Iniciales para avatares: "Emir Pérez" → "EP". */
export const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

/** Color de avatar estable para cada persona (data-tint, 1 a 9). */
export const tintOf = (id: number) => (Math.abs(Math.trunc(Number(id) || 0)) % 9) + 1;

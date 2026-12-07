const sortDeep = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, sortDeep((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
};

/** Devuelve el JSON formateado o null si el texto no es JSON válido. */
export const formatJson = (text: string, sortKeys: boolean): string | null => {
  if (!text.trim()) return text;
  try {
    const parsed = JSON.parse(text);
    return JSON.stringify(sortKeys ? sortDeep(parsed) : parsed, null, 2);
  } catch {
    return null;
  }
};

export const isJson = (text: string) => {
  if (!text.trim()) return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

export const sortLines = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .sort((a, b) => a.localeCompare(b))
    .join("\n");

export const trimTrailing = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n");

import { diffArrays, diffChars, diffWords, diffWordsWithSpace } from "diff";

export type DiffLevel = "word" | "char" | "line";

export type DiffOptions = {
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  level: DiffLevel;
};

export type InlinePart = { value: string; changed: boolean };

export type DiffLine = {
  /** Número de línea (1-based) en su lado */
  lineNo: number;
  text: string;
  /** Partes con resaltado intra-línea; si no hay, la línea entera se marca */
  parts?: InlinePart[];
};

export type Hunk = {
  index: number;
  /** Índice 0-based de la primera línea afectada en el original */
  oldStart: number;
  oldLines: string[];
  /** Índice 0-based de la primera línea afectada en el modificado */
  newStart: number;
  newLines: string[];
};

export type DiffBlock =
  | { type: "equal"; id: string; left: DiffLine[]; right: DiffLine[] }
  | {
      type: "change";
      id: string;
      hunk: Hunk;
      removed: DiffLine[];
      added: DiffLine[];
    };

export type DiffResult = {
  blocks: DiffBlock[];
  hunks: Hunk[];
  removals: number;
  additions: number;
  oldLineCount: number;
  newLineCount: number;
  identical: boolean;
  /** true si el diff era demasiado grande y se marcó todo como reemplazado */
  truncated: boolean;
};

export const splitLines = (text: string) => text.replace(/\r\n?/g, "\n").split("\n");

const normalizeKey = (line: string, opts: DiffOptions) => {
  let key = line;
  if (opts.ignoreWhitespace) key = key.replace(/\s+/g, " ").trim();
  if (opts.ignoreCase) key = key.toLowerCase();
  return key;
};

/** Diff intra-línea entre una línea eliminada y su par agregado. */
const inlineDiff = (
  oldText: string,
  newText: string,
  opts: DiffOptions,
): { left?: InlinePart[]; right?: InlinePart[] } => {
  if (opts.level === "line") return {};
  // Evitamos trabajo cuadrático en líneas gigantes (JSON minificado, etc.)
  if (oldText.length + newText.length > 20000) return {};

  const changes =
    opts.level === "char"
      ? diffChars(oldText, newText, { ignoreCase: opts.ignoreCase })
      : opts.ignoreWhitespace
        ? diffWords(oldText, newText, { ignoreCase: opts.ignoreCase })
        : diffWordsWithSpace(oldText, newText, { ignoreCase: opts.ignoreCase });

  const left: InlinePart[] = [];
  const right: InlinePart[] = [];
  let common = 0;
  for (const c of changes) {
    // Con "ignorar espacios", un cambio que es sólo whitespace no se resalta
    if ((c.added || c.removed) && opts.ignoreWhitespace && !c.value.trim()) {
      if (c.added) right.push({ value: c.value, changed: false });
      else left.push({ value: c.value, changed: false });
      continue;
    }
    if (c.added) right.push({ value: c.value, changed: true });
    else if (c.removed) left.push({ value: c.value, changed: true });
    else {
      common += c.value.trim().length;
      // En partes "iguales" con ignoreCase/whitespace, cada lado conserva su texto real
      left.push({ value: c.value, changed: false });
      right.push({ value: c.value, changed: false });
    }
  }

  // Si las líneas casi no se parecen, el resaltado interno es ruido: marcamos la línea entera
  const maxLen = Math.max(oldText.trim().length, newText.trim().length);
  if (maxLen > 0 && common / maxLen < 0.3) return {};

  // diffWords/diffChars con ignoreCase devuelven el texto de un solo lado en partes
  // iguales; reconstruimos para que cada lado muestre exactamente su línea.
  const l = rebuildSide(left, oldText);
  const r = rebuildSide(right, newText);
  return l && r ? { left: l, right: r } : {};
};

const rebuildSide = (parts: InlinePart[], real: string): InlinePart[] | undefined => {
  const joined = parts.map((p) => p.value).join("");
  if (joined === real) return parts;
  // Re-mapeamos por longitudes cuando difieren sólo en mayúsculas
  if (joined.length === real.length) {
    let pos = 0;
    return parts.map((p) => {
      const value = real.slice(pos, pos + p.value.length);
      pos += p.value.length;
      return { ...p, value };
    });
  }
  return undefined;
};

export const computeDiff = (
  original: string,
  modified: string,
  opts: DiffOptions,
): DiffResult => {
  const oldLines = splitLines(original);
  const newLines = splitLines(modified);
  const oldKeys = oldLines.map((l) => normalizeKey(l, opts));
  const newKeys = newLines.map((l) => normalizeKey(l, opts));

  let truncated = false;
  let changes = diffArrays(oldKeys, newKeys, { maxEditLength: 4000 });
  if (!changes) {
    truncated = true;
    changes = [
      { value: oldKeys, count: oldKeys.length, removed: true },
      { value: newKeys, count: newKeys.length, added: true },
    ];
  }

  const blocks: DiffBlock[] = [];
  const hunks: Hunk[] = [];
  let oi = 0;
  let ni = 0;
  let removals = 0;
  let additions = 0;

  for (let i = 0; i < changes.length; i++) {
    const c = changes[i];
    const count = c.count ?? c.value.length;

    if (!c.added && !c.removed) {
      const left: DiffLine[] = [];
      const right: DiffLine[] = [];
      for (let k = 0; k < count; k++) {
        left.push({ lineNo: oi + k + 1, text: oldLines[oi + k] });
        right.push({ lineNo: ni + k + 1, text: newLines[ni + k] });
      }
      blocks.push({ type: "equal", id: `e-${oi}-${ni}`, left, right });
      oi += count;
      ni += count;
      continue;
    }

    // Agrupamos un removed seguido de added (o viceversa) en un mismo hunk
    let removedCount = 0;
    let addedCount = 0;
    while (i < changes.length && (changes[i].added || changes[i].removed)) {
      const cc = changes[i];
      const n = cc.count ?? cc.value.length;
      if (cc.removed) removedCount += n;
      else addedCount += n;
      i++;
    }
    i--;

    const hunk: Hunk = {
      index: hunks.length,
      oldStart: oi,
      oldLines: oldLines.slice(oi, oi + removedCount),
      newStart: ni,
      newLines: newLines.slice(ni, ni + addedCount),
    };
    hunks.push(hunk);

    const removed: DiffLine[] = hunk.oldLines.map((text, k) => ({ lineNo: oi + k + 1, text }));
    const added: DiffLine[] = hunk.newLines.map((text, k) => ({ lineNo: ni + k + 1, text }));

    // Emparejamos línea a línea para el resaltado por palabra/carácter
    const pairs = Math.min(removed.length, added.length);
    if (!truncated) {
      for (let k = 0; k < pairs; k++) {
        const { left, right } = inlineDiff(removed[k].text, added[k].text, opts);
        removed[k].parts = left;
        added[k].parts = right;
      }
    }

    blocks.push({ type: "change", id: `c-${oi}-${ni}`, hunk, removed, added });
    removals += removedCount;
    additions += addedCount;
    oi += removedCount;
    ni += addedCount;
  }

  return {
    blocks,
    hunks,
    removals,
    additions,
    oldLineCount: oldLines.length,
    newLineCount: newLines.length,
    identical: hunks.length === 0,
    truncated,
  };
};

/** Reemplaza el rango del hunk en `target` por las líneas del otro lado. */
export const applyHunk = (
  targetText: string,
  hunk: Hunk,
  direction: "toModified" | "toOriginal",
) => {
  const lines = splitLines(targetText);
  if (direction === "toModified") {
    lines.splice(hunk.newStart, hunk.newLines.length, ...hunk.oldLines);
  } else {
    lines.splice(hunk.oldStart, hunk.oldLines.length, ...hunk.newLines);
  }
  return lines.join("\n");
};

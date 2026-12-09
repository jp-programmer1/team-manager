import { cn } from "@/lib/utils";
import { createTwoFilesPatch } from "diff";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Columns2,
  Download,
  FileDiff,
  Rows3,
  UnfoldVertical,
} from "lucide-react";
import { Fragment, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  computeDiff,
  type DiffBlock,
  type DiffLevel,
  type DiffLine,
  type Hunk,
} from "../lib/compute-diff";
import { usePersistentState } from "../lib/use-persistent-state";

const CONTEXT = 3;

type ViewSettings = {
  split: boolean;
  collapse: boolean;
  level: DiffLevel;
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
};

const DEFAULT_SETTINGS: ViewSettings = {
  split: true,
  collapse: true,
  level: "word",
  ignoreWhitespace: false,
  ignoreCase: false,
};

type DiffResultProps = {
  original: string;
  modified: string;
  onApplyHunk: (hunk: Hunk, direction: "toModified" | "toOriginal") => void;
};

type LineKind = "equal" | "removed" | "added" | "empty";

export const DiffResult = ({ original, modified, onApplyHunk }: DiffResultProps) => {
  const [settings, setSettings] = usePersistentState<ViewSettings>(
    "team-manager:diff-settings",
    DEFAULT_SETTINGS,
  );
  const set = <K extends keyof ViewSettings>(k: K, v: ViewSettings[K]) =>
    setSettings((s) => ({ ...s, [k]: v }));

  // Diferimos el cálculo para que tipear en los editores no se trabe con textos grandes
  const deferredOriginal = useDeferredValue(original);
  const deferredModified = useDeferredValue(modified);
  const { level, ignoreWhitespace, ignoreCase } = settings;

  const result = useMemo(
    () =>
      computeDiff(deferredOriginal, deferredModified, {
        level,
        ignoreWhitespace,
        ignoreCase,
      }),
    [deferredOriginal, deferredModified, level, ignoreWhitespace, ignoreCase],
  );

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrent((c) => Math.min(c, Math.max(result.hunks.length - 1, 0)));
  }, [result.hunks.length]);

  const goTo = useCallback(
    (index: number) => {
      const total = result.hunks.length;
      if (!total) return;
      const next = (index + total) % total;
      setCurrent(next);
      const container = scrollRef.current;
      const el = container?.querySelector<HTMLElement>(`[data-hunk="${next}"]`);
      if (container && el) {
        container.scrollTo({
          top: el.offsetTop - container.clientHeight / 3,
          behavior: "smooth",
        });
      }
    },
    [result.hunks.length],
  );

  const patch = useCallback(
    () => createTwoFilesPatch("original", "modified", original, modified, "", "", { context: 3 }),
    [original, modified],
  );

  const copyPatch = async () => {
    try {
      await navigator.clipboard.writeText(patch());
      toast.success("Patch copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  const downloadPatch = () => {
    const url = URL.createObjectURL(new Blob([patch()], { type: "text/x-diff" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "cambios.diff";
    a.click();
    URL.revokeObjectURL(url);
  };

  const bothEmpty = !original && !modified;
  const lastIndex = result.blocks.length - 1;

  return (
    <div className="flex flex-col">
      {/* Encabezado: estadísticas + navegación */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tinta/15 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="mr-2 font-display text-[28px] font-black uppercase leading-none">Cambios</span>
          <span className="inline-flex items-center gap-1.5 bg-naranja px-2.5 py-1.5 font-mono text-[13px] font-semibold text-tinta">
            <span className="text-base leading-none">−</span>
            {result.removals} {result.removals === 1 ? "quitada" : "quitadas"}
          </span>
          <span className="inline-flex items-center gap-1.5 bg-neon px-2.5 py-1.5 font-mono text-[13px] font-semibold text-tinta">
            <span className="text-base leading-none">+</span>
            {result.additions} {result.additions === 1 ? "agregada" : "agregadas"}
          </span>
          <span className="meta hidden text-[11px] text-gris-oscuro md:inline">
            {result.oldLineCount} → {result.newLineCount} líneas
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="meta mr-1 text-gris-oscuro tabular-nums">
            {result.hunks.length
              ? `Cambio ${current + 1} de ${result.hunks.length}`
              : "Sin cambios"}
          </span>
          <ToolButton title="Cambio anterior" onClick={() => goTo(current - 1)} disabled={!result.hunks.length}>
            <ChevronUp className="w-4 h-4" />
          </ToolButton>
          <ToolButton title="Cambio siguiente" onClick={() => goTo(current + 1)} disabled={!result.hunks.length}>
            <ChevronDown className="w-4 h-4" />
          </ToolButton>
          <span className="mx-1.5 h-6 w-px bg-tinta/25" />
          <ToolButton title="Copiar como patch (unified diff)" onClick={copyPatch} disabled={result.identical}>
            <FileDiff className="w-4 h-4" />
          </ToolButton>
          <ToolButton title="Descargar .diff" onClick={downloadPatch} disabled={result.identical}>
            <Download className="w-4 h-4" />
          </ToolButton>
        </div>
      </div>

      {/* Opciones de visualización */}
      <div className="meta flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-tinta px-3.5 py-2.5">
        <Segmented
          value={settings.split ? "split" : "unified"}
          onChange={(v) => set("split", v === "split")}
          options={[
            { value: "split", label: "Dividida", icon: <Columns2 className="w-3.5 h-3.5" /> },
            { value: "unified", label: "Unificada", icon: <Rows3 className="w-3.5 h-3.5" /> },
          ]}
        />
        <Segmented
          value={settings.level}
          onChange={(v) => set("level", v as DiffLevel)}
          options={[
            { value: "word", label: "Palabras" },
            { value: "char", label: "Caracteres" },
            { value: "line", label: "Líneas" },
          ]}
        />
        <Check label="Colapsar sin cambios" checked={settings.collapse} onChange={(v) => set("collapse", v)} />
        <Check label="Ignorar espacios" checked={settings.ignoreWhitespace} onChange={(v) => set("ignoreWhitespace", v)} />
        <Check label="Ignorar mayúsculas" checked={settings.ignoreCase} onChange={(v) => set("ignoreCase", v)} />
      </div>

      {result.truncated && (
        <div className="meta border-b border-tinta/15 bg-ambar/30 px-3.5 py-2 text-[11px]">
          Los textos son demasiado distintos para un diff detallado: se muestran como reemplazo completo.
        </div>
      )}

      {/* Cuerpo */}
      <div ref={scrollRef} className="relative max-h-[70vh] overflow-auto font-mono text-[13px] leading-6">
        {bothEmpty ? (
          <EmptyState text="Pegá texto en Original y Modificado para ver las diferencias." />
        ) : result.identical ? (
          <EmptyState
            text={
              original === modified
                ? "Los textos son idénticos."
                : "Sin diferencias con las opciones actuales (ignorando espacios/mayúsculas)."
            }
          />
        ) : (
          result.blocks.map((block, bi) => (
            <Fragment key={block.id}>
              {block.type === "equal" ? (
                <EqualBlock
                  block={block}
                  split={settings.split}
                  collapse={settings.collapse && !expanded.has(block.id)}
                  isFirst={bi === 0}
                  isLast={bi === lastIndex}
                  onExpand={() => setExpanded((s) => new Set(s).add(block.id))}
                />
              ) : (
                <ChangeBlock
                  block={block}
                  split={settings.split}
                  active={block.hunk.index === current}
                  onSelect={() => setCurrent(block.hunk.index)}
                  onApply={onApplyHunk}
                />
              )}
            </Fragment>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------- Bloques ---------- */

const EqualBlock = ({
  block,
  split,
  collapse,
  isFirst,
  isLast,
  onExpand,
}: {
  block: Extract<DiffBlock, { type: "equal" }>;
  split: boolean;
  collapse: boolean;
  isFirst: boolean;
  isLast: boolean;
  onExpand: () => void;
}) => {
  const total = block.left.length;
  const head = isFirst ? 0 : CONTEXT;
  const tail = isLast ? 0 : CONTEXT;
  const hidden = total - head - tail;

  const renderRange = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, k) => {
      const i = from + k;
      return split ? (
        <SplitRow key={i} left={block.left[i]} right={block.right[i]} leftKind="equal" rightKind="equal" />
      ) : (
        <UnifiedRow key={i} oldNo={block.left[i].lineNo} newNo={block.right[i].lineNo} line={block.right[i]} kind="equal" />
      );
    });

  if (!collapse || hidden <= 1) return <>{renderRange(0, total)}</>;

  return (
    <>
      {renderRange(0, head)}
      <button
        type="button"
        onClick={onExpand}
        className="flex w-full items-center gap-2 border-y border-tinta/15 bg-kraft px-3.5 py-1 font-mono text-[11px] uppercase text-bosque hover:bg-lima"
      >
        <UnfoldVertical className="w-3.5 h-3.5" />
        Mostrar {hidden} líneas sin cambios
      </button>
      {renderRange(total - tail, total)}
    </>
  );
};

const ChangeBlock = ({
  block,
  split,
  active,
  onSelect,
  onApply,
}: {
  block: Extract<DiffBlock, { type: "change" }>;
  split: boolean;
  active: boolean;
  onSelect: () => void;
  onApply: (hunk: Hunk, direction: "toModified" | "toOriginal") => void;
}) => {
  const { removed, added, hunk } = block;
  const rows = Math.max(removed.length, added.length);

  return (
    <div
      data-hunk={hunk.index}
      onClick={onSelect}
      className={cn(
        "relative",
        active &&
          "before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-1 before:bg-bosque",
      )}
    >
      {split
        ? Array.from({ length: rows }, (_, k) => (
            <SplitRow
              key={k}
              left={removed[k]}
              right={added[k]}
              leftKind={removed[k] ? "removed" : "empty"}
              rightKind={added[k] ? "added" : "empty"}
              merge={
                k === 0 ? (
                  <div className="flex h-6 items-center justify-center gap-0.5">
                    <MergeButton
                      title="Usar original en el modificado"
                      onClick={() => onApply(hunk, "toModified")}
                    >
                      <ArrowRight className="w-3 h-3" />
                    </MergeButton>
                    <MergeButton
                      title="Usar modificado en el original"
                      onClick={() => onApply(hunk, "toOriginal")}
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </MergeButton>
                  </div>
                ) : null
              }
            />
          ))
        : (
          <>
            {removed.map((l) => (
              <UnifiedRow key={`r${l.lineNo}`} oldNo={l.lineNo} line={l} kind="removed" />
            ))}
            {added.map((l) => (
              <UnifiedRow key={`a${l.lineNo}`} newNo={l.lineNo} line={l} kind="added" />
            ))}
          </>
        )}
    </div>
  );
};

/* ---------- Filas ---------- */

const rowBg: Record<LineKind, string> = {
  equal: "bg-papel",
  removed: "bg-diff-quitado",
  added: "bg-diff-agregado",
  empty: "bg-crema bg-[repeating-linear-gradient(135deg,transparent,transparent_4px,rgba(15,21,19,0.05)_4px,rgba(15,21,19,0.05)_8px)]",
};
const gutterBg: Record<LineKind, string> = {
  equal: "bg-papel text-gris",
  removed: "bg-diff-quitado text-naranja-texto",
  added: "bg-diff-agregado text-bosque",
  empty: "bg-crema",
};
const sign: Record<LineKind, string> = { equal: "", removed: "−", added: "+", empty: "" };

const SplitRow = ({
  left,
  right,
  leftKind,
  rightKind,
  merge,
}: {
  left?: DiffLine;
  right?: DiffLine;
  leftKind: LineKind;
  rightKind: LineKind;
  merge?: React.ReactNode;
}) => (
  <div className="grid grid-cols-[3.25rem_1.25rem_minmax(0,1fr)_2.75rem_3.25rem_1.25rem_minmax(0,1fr)]">
    <Gutter kind={leftKind}>{left?.lineNo}</Gutter>
    <Sign kind={leftKind} />
    <Text line={left} kind={leftKind} />
    <div className="border-x border-tinta/15 bg-kraft">{merge}</div>
    <Gutter kind={rightKind}>{right?.lineNo}</Gutter>
    <Sign kind={rightKind} />
    <Text line={right} kind={rightKind} />
  </div>
);

const UnifiedRow = ({
  oldNo,
  newNo,
  line,
  kind,
}: {
  oldNo?: number;
  newNo?: number;
  line: DiffLine;
  kind: LineKind;
}) => (
  <div className="grid grid-cols-[3.25rem_3.25rem_1.25rem_minmax(0,1fr)]">
    <Gutter kind={kind}>{oldNo}</Gutter>
    <Gutter kind={kind}>{newNo}</Gutter>
    <Sign kind={kind} />
    <Text line={line} kind={kind} />
  </div>
);

const Gutter = ({ kind, children }: { kind: LineKind; children?: React.ReactNode }) => (
  <div className={cn("select-none text-right pr-2 tabular-nums", gutterBg[kind])}>{children}</div>
);

const Sign = ({ kind }: { kind: LineKind }) => (
  <div
    className={cn(
      "select-none text-center",
      rowBg[kind],
      kind === "removed" && "font-semibold text-naranja-texto",
      kind === "added" && "font-semibold text-bosque",
    )}
  >
    {sign[kind]}
  </div>
);

const Text = ({ line, kind }: { line?: DiffLine; kind: LineKind }) => (
  <div className={cn("whitespace-pre-wrap break-all pr-3 min-h-6", rowBg[kind])}>
    {line?.parts
      ? line.parts.map((p, i) =>
          p.changed ? (
            <span
              key={i}
              className={cn(
                "rounded-[2px]",
                kind === "removed" ? "bg-diff-quitado-fuerte text-tinta" : "bg-diff-agregado-fuerte text-tinta",
              )}
            >
              {p.value}
            </span>
          ) : (
            <span key={i}>{p.value}</span>
          ),
        )
      : line?.text}
  </div>
);

/* ---------- Controles ---------- */

const ToolButton = ({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={cn(
      "flex size-9 items-center justify-center rounded-full border border-tinta text-tinta hover:bg-tinta hover:text-crema disabled:opacity-30 disabled:pointer-events-none",
      className,
    )}
    {...props}
  />
);

const MergeButton = (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    {...props}
    onClick={(e) => {
      e.stopPropagation();
      props.onClick?.(e);
    }}
    className="p-0.5 leading-none text-bosque hover:bg-tinta hover:text-neon"
  />
);

const Segmented = ({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; icon?: React.ReactNode }[];
}) => (
  <div className="inline-flex rounded-full bg-tinta p-[3px]">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        onClick={() => onChange(o.value)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] uppercase transition-colors",
          value === o.value ? "bg-neon text-tinta" : "text-crema hover:text-neon",
        )}
      >
        {o.icon}
        {o.label}
      </button>
    ))}
  </div>
);

const Check = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
    <input
      type="checkbox"
      className="size-4 accent-bosque"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    {label}
  </label>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="meta flex items-center justify-center px-4 py-16 text-center text-gris-oscuro">[ {text} ]</div>
);

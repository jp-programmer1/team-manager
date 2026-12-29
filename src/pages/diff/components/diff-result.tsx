import { copyText } from "@/lib/copy";
import { useMedia } from "@/lib/use-media";
import { Alert, Badge, Choice, Empty, IconButton, Segmented, cx } from "@/patio-ui/react";
import { createTwoFilesPatch } from "diff";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  ChevronDown,
  ChevronUp,
  Columns2,
  Download,
  FileDiff,
  FilePlus2,
  Rows3,
  UnfoldVertical,
} from "lucide-react";
import { Fragment, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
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

  // En pantallas angostas dos columnas no se pueden leer: se muestra unificada sin tocar la preferencia
  const wide = useMedia("(min-width: 768px)");
  const split = settings.split && wide;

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
    <section aria-labelledby="cambios" className="pui-card pui-card--flush">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="cambios" className="pui-title me-2">
            Cambios
          </h2>
          <Badge tone={result.removals ? "danger" : undefined}>
            − {result.removals} {result.removals === 1 ? "quitada" : "quitadas"}
          </Badge>
          <Badge tone={result.additions ? "ok" : undefined}>
            + {result.additions} {result.additions === 1 ? "agregada" : "agregadas"}
          </Badge>
          <span className="pui-text pui-text--sm pui-subtle pui-num hidden md:inline">
            De {result.oldLineCount} a {result.newLineCount} líneas
          </span>
        </div>

        <div className="flex items-center">
          <span className="pui-text pui-text--sm pui-muted pui-num me-1.5" role="status">
            {result.hunks.length ? `Cambio ${current + 1} de ${result.hunks.length}` : "Sin cambios"}
          </span>
          <IconButton label="Cambio anterior" onClick={() => goTo(current - 1)} disabled={!result.hunks.length}>
            <ChevronUp />
          </IconButton>
          <IconButton label="Cambio siguiente" onClick={() => goTo(current + 1)} disabled={!result.hunks.length}>
            <ChevronDown />
          </IconButton>
          <span className="mx-1.5 h-6 w-px bg-pui-line" aria-hidden="true" />
          <IconButton
            label="Copiar como patch (unified diff)"
            onClick={() => copyText(patch(), "Patch copiado")}
            disabled={result.identical}
          >
            <FileDiff />
          </IconButton>
          <IconButton label="Descargar .diff" onClick={downloadPatch} disabled={result.identical}>
            <Download />
          </IconButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-pui-line px-4 pt-2 pb-3">
        {wide && (
          <Segmented
            label="Vista"
            value={settings.split ? "split" : "unified"}
            onChange={(v) => set("split", v === "split")}
            options={[
              { value: "split", label: <><Columns2 aria-hidden />Dividida</> },
              { value: "unified", label: <><Rows3 aria-hidden />Unificada</> },
            ]}
          />
        )}
        <Segmented
          label="Detalle"
          value={settings.level}
          onChange={(v) => set("level", v)}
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
        <Alert tone="warn" className="m-3">
          Los textos son demasiado distintos para un diff detallado: se muestran como reemplazo completo.
        </Alert>
      )}

      <div ref={scrollRef} className="tm-diff relative max-h-[70vh] overflow-auto">
        {bothEmpty ? (
          <EmptyState icon={<FilePlus2 />} title="Todavía no hay textos">
            Pegá uno en Original y otro en Modificado para ver las diferencias.
          </EmptyState>
        ) : result.identical ? (
          <EmptyState
            icon={<CircleCheck />}
            title={original === modified ? "Los textos son idénticos" : "Sin diferencias con estas opciones"}
          >
            {original === modified
              ? "No hay nada para comparar."
              : "Lo único que cambia son espacios o mayúsculas, y elegiste ignorarlos."}
          </EmptyState>
        ) : (
          result.blocks.map((block, bi) => (
            <Fragment key={block.id}>
              {block.type === "equal" ? (
                <EqualBlock
                  block={block}
                  split={split}
                  collapse={settings.collapse && !expanded.has(block.id)}
                  isFirst={bi === 0}
                  isLast={bi === lastIndex}
                  onExpand={() => setExpanded((s) => new Set(s).add(block.id))}
                />
              ) : (
                <ChangeBlock
                  block={block}
                  split={split}
                  active={block.hunk.index === current}
                  onSelect={() => setCurrent(block.hunk.index)}
                  onApply={onApplyHunk}
                />
              )}
            </Fragment>
          ))
        )}
      </div>
    </section>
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
className="flex w-full items-center gap-2 border-y border-pui-line bg-pui-mist px-4 py-1.5 font-pui text-pui-sm font-semibold text-pui-on-mist hover:bg-pui-mist-2 focus-visible:-outline-offset-2"
      >
        <UnfoldVertical className="size-4" aria-hidden />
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
  const merge = (
    <span className="flex h-6 items-center justify-center">
      <MergeButton label="Usar original en el modificado" onClick={() => onApply(hunk, "toModified")}>
        <ArrowRight aria-hidden />
      </MergeButton>
      <MergeButton label="Usar modificado en el original" onClick={() => onApply(hunk, "toOriginal")}>
        <ArrowLeft aria-hidden />
      </MergeButton>
    </span>
  );
  const unified = [
    ...removed.map((line) => ({ line, kind: "removed" as const })),
    ...added.map((line) => ({ line, kind: "added" as const })),
  ];

  return (
    <div
      data-hunk={hunk.index}
      onClick={onSelect}
      className={cx(
        "relative",
        active && "before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-1 before:bg-pui-ink",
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
              merge={k === 0 ? merge : null}
            />
          ))
        : unified.map(({ line, kind }, k) => (
            <UnifiedRow
              key={`${kind}${line.lineNo}`}
              oldNo={kind === "removed" ? line.lineNo : undefined}
              newNo={kind === "added" ? line.lineNo : undefined}
              line={line}
              kind={kind}
              merge={k === 0 ? merge : null}
            />
          ))}
    </div>
  );
};

/* ---------- Filas ---------- */

const rowBg: Record<LineKind, string> = {
  equal: "",
  removed: "bg-(--tm-del)",
  added: "bg-(--tm-add)",
  empty: "tm-hatch",
};
const signColor: Record<LineKind, string> = {
  equal: "text-pui-fg-3",
  removed: "text-(--tm-del-fg)",
  added: "text-(--tm-add-fg)",
  empty: "",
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
  <div className="grid grid-cols-[3.25rem_1.25rem_minmax(0,1fr)_3.5rem_3.25rem_1.25rem_minmax(0,1fr)]">
    <Gutter kind={leftKind}>{left?.lineNo}</Gutter>
    <Sign kind={leftKind} />
    <Text line={left} kind={leftKind} />
    <div className="border-x border-pui-line bg-pui-bg-soft">{merge}</div>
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
  merge,
}: {
  oldNo?: number;
  newNo?: number;
  line: DiffLine;
  kind: LineKind;
  merge?: React.ReactNode;
}) => (
  <div className="grid grid-cols-[2.25rem_2.25rem_1.25rem_minmax(0,1fr)_auto] md:grid-cols-[3.25rem_3.25rem_1.25rem_minmax(0,1fr)_auto]">
    <Gutter kind={kind}>{oldNo}</Gutter>
    <Gutter kind={kind}>{newNo}</Gutter>
    <Sign kind={kind} />
    <Text line={line} kind={kind} />
    <div className={cx(merge ? "px-1" : null, rowBg[kind])}>{merge}</div>
  </div>
);

const Gutter = ({ kind, children }: { kind: LineKind; children?: React.ReactNode }) => (
  <div className={cx("pr-2 text-right tabular-nums select-none", rowBg[kind], signColor[kind])}>{children}</div>
);

const Sign = ({ kind }: { kind: LineKind }) => (
  <div className={cx("text-center font-semibold select-none", rowBg[kind], signColor[kind])}>{sign[kind]}</div>
);

const Text = ({ line, kind }: { line?: DiffLine; kind: LineKind }) => (
  <div className={cx("min-h-6 pr-3 break-all whitespace-pre-wrap", rowBg[kind])}>
    {line?.parts
      ? line.parts.map((p, i) =>
          p.changed ? (
            <span
              key={i}
              className={cx("rounded-[3px]", kind === "removed" ? "bg-(--tm-del-strong)" : "bg-(--tm-add-strong)")}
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

const MergeButton = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className="grid size-6 cursor-pointer place-items-center rounded-full text-pui-ink hover:bg-pui-ink hover:text-pui-on-ink focus-visible:outline-offset-0 [&>svg]:size-3.5"
  >
    {children}
  </button>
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
  <Choice className="tm-choice-sm" checked={checked} onChange={(e) => onChange(e.target.checked)}>
    {label}
  </Choice>
);

const EmptyState = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: string }) => (
  <div className="font-pui text-pui-md">
    <Empty small icon={icon} title={title}>
      {children}
    </Empty>
  </div>
);

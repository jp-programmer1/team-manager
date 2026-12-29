import { copyText } from "@/lib/copy";
import { IconButton, cx, toast } from "@/patio-ui/react";
import { Copy, FileUp, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";

type DiffEditorProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  tone: "original" | "modified";
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const DiffEditor = ({ label, value, onChange, placeholder, tone }: DiffEditorProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const lineCount = useMemo(() => value.split("\n").length, [value]);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => i + 1).join("\n"),
    [lineCount],
  );

  const loadFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast("El archivo supera los 5 MB", { tone: "danger" });
      return;
    }
    onChange(await file.text());
    toast(`Cargado ${file.name}`, { tone: "ok" });
  };

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-pui-line py-1.5 ps-4 pe-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cx("pui-swatch", tone === "original" ? "bg-(--pui-danger)!" : "bg-(--pui-st-done)!")}
            aria-hidden="true"
          />
          <h2 className="pui-title pui-title--xs">{label}</h2>
          <span className="pui-text pui-text--sm pui-subtle pui-num whitespace-nowrap">
            {lineCount} {lineCount === 1 ? "línea" : "líneas"}
          </span>
        </div>
        <div className="flex items-center">
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            aria-label={`Archivo para ${label}`}
            onChange={(e) => {
              loadFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <IconButton label={`Abrir archivo en ${label}`} onClick={() => fileRef.current?.click()}>
            <FileUp />
          </IconButton>
          <IconButton label={`Copiar ${label}`} onClick={() => copyText(value)} disabled={!value}>
            <Copy />
          </IconButton>
          <IconButton label={`Limpiar ${label}`} onClick={() => onChange("")} disabled={!value}>
            <Trash2 />
          </IconButton>
        </div>
      </div>

      <div
        className={cx(
          "tm-code relative flex h-64 focus-within:shadow-[inset_0_0_0_2px_var(--pui-ink)] lg:h-[22.5rem]",
          dragging && "bg-pui-mist shadow-[inset_0_0_0_2px_var(--pui-ink)]",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          loadFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div
          ref={gutterRef}
          aria-hidden
          className="my-0.5 min-w-12 overflow-hidden border-r border-pui-line bg-pui-bg-soft py-2 pr-3 pl-2 text-right whitespace-pre text-pui-fg-3 select-none"
        >
          {lineNumbers}
        </div>
        <textarea
          ref={textareaRef}
          wrap="off"
          spellCheck={false}
          value={value}
          placeholder={placeholder}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onKeyDown={(e) => {
            // Tab inserta indentación en vez de saltar de foco
            if (e.key === "Tab" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              const el = e.currentTarget;
              const { selectionStart: s, selectionEnd: en } = el;
              const next = value.slice(0, s) + "  " + value.slice(en);
              onChange(next);
              requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
            }
          }}
          className="my-0.5 min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3.5 py-2 whitespace-pre outline-none"
        />
        {!value && (
          <span className="pui-text pui-text--sm pui-subtle pointer-events-none absolute right-4 bottom-3 hidden lg:block">
            O arrastrá un archivo
          </span>
        )}
      </div>
    </div>
  );
};

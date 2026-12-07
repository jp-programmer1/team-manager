import { cn } from "@/lib/utils";
import { Copy, FileUp, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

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
      toast.error("El archivo supera los 5 MB");
      return;
    }
    onChange(await file.text());
    toast.success(`Cargado ${file.name}`);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  return (
    <div className="flex flex-col min-w-0">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              tone === "original" ? "bg-red-400" : "bg-green-500",
            )}
          />
          <span className="text-sm font-medium text-gray-700">{label}</span>
          <span className="text-xs text-gray-400">{lineCount} líneas</span>
        </div>
        <div className="flex items-center gap-1">
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              loadFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <IconButton title="Abrir archivo" onClick={() => fileRef.current?.click()}>
            <FileUp className="w-4 h-4" />
          </IconButton>
          <IconButton title="Copiar" onClick={copy} disabled={!value}>
            <Copy className="w-4 h-4" />
          </IconButton>
          <IconButton title="Limpiar" onClick={() => onChange("")} disabled={!value}>
            <Trash2 className="w-4 h-4" />
          </IconButton>
        </div>
      </div>

      <div
        className={cn(
          "relative flex h-[380px] font-mono text-[13px] leading-5",
          dragging && "ring-2 ring-inset ring-indigo-400 bg-indigo-50/50",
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
          className="select-none overflow-hidden whitespace-pre text-right py-2 pl-2 pr-3 text-gray-400 bg-gray-50 border-r border-gray-200 min-w-[3rem]"
        >
          {lineNumbers}
        </div>
        <textarea
          ref={textareaRef}
          wrap="off"
          spellCheck={false}
          value={value}
          placeholder={placeholder}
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
          className="flex-1 resize-none bg-white py-2 px-3 outline-none whitespace-pre overflow-auto placeholder:text-gray-300"
        />
        {!value && (
          <span className="pointer-events-none absolute bottom-3 right-4 text-xs text-gray-300">
            Pegá texto o arrastrá un archivo
          </span>
        )}
      </div>
    </div>
  );
};

const IconButton = ({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={cn(
      "p-1.5 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-30 disabled:pointer-events-none",
      className,
    )}
    {...props}
  />
);

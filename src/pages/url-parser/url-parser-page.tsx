import { AppFooter, AppHeader } from "@/components/patio/app-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Braces, Copy, Eraser } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { paramsToObject, parseUrl, urlToJson, type ParsedUrl, type UrlParam } from "./lib/parse-url";

const EXAMPLE =
  "https://app.patioapps.com:8443/equipos/fronteam/issues?estado=abierta&tag=ui&tag=bug&q=dise%C3%B1o+nuevo#comentarios";

const copy = async (text: string, message = "Copiado") => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("No se pudo copiar");
  }
};

export const UrlParserPage = () => {
  // No se persiste: las URLs suelen traer tokens o credenciales
  const [input, setInput] = useState("");
  const isEmpty = !input.trim();
  const result = useMemo(() => (isEmpty ? null : parseUrl(input)), [input, isEmpty]);
  const url = result?.ok ? result.url : null;
  const error = result && !result.ok ? result.error : null;

  return (
    <div className="flex min-h-screen flex-col bg-crema text-tinta">
      <AppHeader active="url" />

      <section className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 px-[clamp(16px,2.2vw,32px)] pb-6 pt-10">
        <div className="meta flex flex-wrap gap-4 text-gris-oscuro">
          <span>[ Herramienta · Sin sala ]</span>
          <span className="text-bosque">● Se procesa en tu navegador</span>
        </div>
        <h1 className="m-0 font-display text-[clamp(44px,6vw,88px)] font-black uppercase leading-[0.88] tracking-[-0.02em]">
          URL Parser
        </h1>
      </section>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 px-[clamp(16px,2.2vw,32px)] pb-16">
        <div className="border border-tinta bg-papel">
          <label
            htmlFor="url-input"
            className="block border-b border-tinta/15 px-3.5 py-3 font-display text-base font-extrabold uppercase"
          >
            URL
          </label>
          <textarea
            id="url-input"
            autoFocus
            rows={3}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="https://..."
            aria-invalid={Boolean(error)}
            aria-describedby="url-status"
            className="block w-full resize-y break-all bg-papel px-3.5 py-3 font-mono text-[15px] font-normal leading-6 text-tinta outline-none placeholder:text-gris focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-neon"
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-tinta bg-kraft px-3.5 py-2.5">
            <Button
              size="sm"
              className="font-mono font-normal"
              disabled={!url}
              onClick={() => url && copy(urlToJson(url), "JSON copiado")}
            >
              <Braces /> Copiar como JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="bg-crema font-mono font-normal"
              onClick={() => setInput(EXAMPLE)}
            >
              Probar un ejemplo
            </Button>
            <p id="url-status" role="status" className="m-0 font-mono text-xs font-normal">
              {error && <span className="text-naranja-texto">{error}</span>}
              {url?.assumedProtocol && (
                <span className="text-gris-oscuro">No tenía protocolo: usamos {url.assumedProtocol}://</span>
              )}
            </p>
            <div className="flex-1" />
            <Button
              variant="ghost"
              size="sm"
              disabled={!input}
              onClick={() => setInput("")}
              className="font-mono font-normal text-naranja-texto hover:bg-naranja/15"
            >
              <Eraser /> Vaciar
            </Button>
          </div>
        </div>

        {url ? (
          <UrlBreakdown url={url} />
        ) : (
          <div className="border border-dashed border-tinta/40 px-6 py-14 text-center font-mono text-sm font-normal text-gris-oscuro">
            {error ? "Corregí la URL para ver sus partes." : "Pegá una URL y la desarmamos en partes."}
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
};

const UrlBreakdown = ({ url }: { url: ParsedUrl }) => {
  const parts: { label: string; value: string; note?: string }[] = [
    { label: "Protocolo", value: url.protocol.replace(/:$/, "") },
    { label: "Usuario", value: url.username },
    { label: "Contraseña", value: url.password },
    { label: "Host", value: url.hostname },
    {
      label: "Puerto",
      value: url.port || (url.defaultPort ?? ""),
      note: url.defaultPort ? "por defecto" : undefined,
    },
    { label: "Origen", value: url.origin ?? "" },
    { label: "Ruta", value: url.pathname },
    { label: "Query", value: url.search },
    { label: "Hash", value: url.hash },
  ];

  return (
    <>
      <Panel title="Partes" onCopy={() => copy(url.href, "URL copiada")} copyLabel="Copiar URL">
        <dl className="m-0">
          {parts
            .filter((p) => p.value)
            .map((p) => (
              <Row
                key={p.label}
                label={p.label}
                value={p.value}
                note={p.note}
                copyLabel={`Copiar ${p.label.toLowerCase()}`}
              />
            ))}
        </dl>
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ParamsPanel title="Parámetros" params={url.params} empty="Esta URL no tiene parámetros." />
        <Panel title="Segmentos de la ruta" count={url.segments.length}>
          {url.segments.length ? (
            <dl className="m-0">
              {url.segments.map((segment, i) => (
                <Row key={i} label={String(i).padStart(2, "0")} value={segment} copyLabel={`Copiar segmento ${i}`} />
              ))}
            </dl>
          ) : (
            <EmptyRow>Esta URL no tiene segmentos.</EmptyRow>
          )}
        </Panel>
        {url.hashParams.length > 0 && <ParamsPanel title="Parámetros del hash" params={url.hashParams} />}
      </div>
    </>
  );
};

const ParamsPanel = ({ title, params, empty }: { title: string; params: UrlParam[]; empty?: string }) => (
  <Panel
    title={title}
    count={params.length}
    copyLabel="Copiar JSON"
    onCopy={
      params.length ? () => copy(JSON.stringify(paramsToObject(params), null, 2), "Parámetros copiados") : undefined
    }
  >
    {params.length ? (
      <dl className="m-0">
        {params.map((p, i) => (
          <Row key={i} label={p.key || "(sin nombre)"} value={p.value} copyLabel={`Copiar valor de ${p.key}`} keepCase />
        ))}
      </dl>
    ) : (
      <EmptyRow>{empty}</EmptyRow>
    )}
  </Panel>
);

type PanelProps = {
  title: string;
  count?: number;
  copyLabel?: string;
  onCopy?: () => void;
  children: ReactNode;
};

const Panel = ({ title, count, copyLabel, onCopy, children }: PanelProps) => (
  <section className="min-w-0 border border-tinta bg-papel">
    <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-tinta px-3.5 py-2">
      <h2 className="m-0 flex items-baseline gap-2.5 font-display text-base font-extrabold uppercase">
        {title}
        {count !== undefined && (
          <span className="font-mono text-[11px] font-normal text-gris-oscuro">{String(count).padStart(2, "0")}</span>
        )}
      </h2>
      {onCopy && (
        <Button variant="outline" size="sm" className="font-mono font-normal" onClick={onCopy}>
          <Copy /> {copyLabel}
        </Button>
      )}
    </div>
    {children}
  </section>
);

type RowProps = {
  label: ReactNode;
  value: string;
  note?: string;
  copyLabel: string;
  /** Las claves de la query distinguen mayúsculas: se muestran tal cual. */
  keepCase?: boolean;
};

const Row = ({ label, value, note, copyLabel, keepCase }: RowProps) => (
  <div className="grid grid-cols-[88px_minmax(0,1fr)_36px] items-start gap-3 border-b border-tinta/15 px-3.5 py-1.5 font-mono text-[13px] font-normal leading-5 last:border-b-0 sm:grid-cols-[180px_minmax(0,1fr)_36px]">
    <dt
      className={cn("flex min-w-0 items-center gap-2 break-all py-2 text-gris-oscuro", !keepCase && "text-xs uppercase leading-5")}
    >
      {label}
    </dt>
    <dd className="m-0 whitespace-pre-wrap break-all py-2">
      {value || <span className="text-gris-oscuro">(vacío)</span>}
      {note && <span className="text-gris-oscuro"> ({note})</span>}
    </dd>
    <button
      type="button"
      title={copyLabel}
      aria-label={copyLabel}
      disabled={!value}
      onClick={() => copy(value)}
      className="flex size-9 items-center justify-center rounded-full text-gris-oscuro hover:bg-tinta hover:text-crema disabled:pointer-events-none disabled:opacity-30"
    >
      <Copy className="size-4" />
    </button>
  </div>
);

const EmptyRow = ({ children }: { children: ReactNode }) => (
  <p className="m-0 px-3.5 py-5 font-mono text-[13px] font-normal text-gris-oscuro">{children}</p>
);

import { AppShell } from "@/components/shell/app-shell";
import { copyText } from "@/lib/copy";
import { Badge, Button, Empty, Field, IconButton } from "@/patio-ui/react";
import { Braces, Copy, Eraser, Link2, Unlink } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { paramsToObject, parseUrl, urlToJson, type ParsedUrl, type UrlParam } from "./lib/parse-url";

const EXAMPLE =
  "https://app.patioapps.com:8443/equipos/fronteam/issues?estado=abierta&tag=ui&tag=bug&q=dise%C3%B1o+nuevo#comentarios";

export const UrlParserPage = () => {
  // No se persiste: las URLs suelen traer tokens o credenciales
  const [input, setInput] = useState("");
  const isEmpty = !input.trim();
  const result = useMemo(() => (isEmpty ? null : parseUrl(input)), [input, isEmpty]);
  const url = result?.ok ? result.url : null;
  const error = result && !result.ok ? result.error : null;

  return (
    <AppShell active="url">
      <header className="pui-pagehead">
        <div className="pui-pagehead__body">
          <h1 className="pui-title pui-title--screen">URL Parser</h1>
          <p className="pui-pagehead__sub">Pegá una URL y la desarmamos en partes, listas para copiar.</p>
        </div>
        <Badge tone="ok" dot>
          Se procesa en tu navegador
        </Badge>
      </header>

      <div className="pui-stack">
        <div className="grid gap-4">
          <Field
            label="URL"
            error={error}
            hint={url?.assumedProtocol && `No tenía protocolo: usamos ${url.assumedProtocol}://`}
          >
            {(field) => (
              <textarea
                {...field}
                autoFocus
                rows={3}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="https://…"
                className="pui-input tm-mono break-all"
              />
            )}
          </Field>
          <div className="pui-actions">
            <Button variant="primary" disabled={!url} onClick={() => url && copyText(urlToJson(url), "JSON copiado")}>
              <Braces aria-hidden /> Copiar como JSON
            </Button>
            <Button variant="outline" onClick={() => setInput(EXAMPLE)}>
              Probar un ejemplo
            </Button>
            <Button variant="danger-soft" disabled={!input} onClick={() => setInput("")}>
              <Eraser aria-hidden /> Vaciar
            </Button>
          </div>
        </div>

        {url ? (
          <UrlBreakdown url={url} />
        ) : (
          <div className="pui-card pui-card--dashed">
            <Empty
              small
              icon={error ? <Unlink /> : <Link2 />}
              title={error ? "No pudimos leer esa URL" : "Acá vas a ver sus partes"}
            >
              {error ? "Corregila para ver sus partes." : "Protocolo, host, ruta, parámetros y hash, cada uno por separado."}
            </Empty>
          </div>
        )}
      </div>
    </AppShell>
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
      <Panel title="Partes" onCopy={() => copyText(url.href, "URL copiada")} copyLabel="Copiar URL">
        <dl className="m-0 divide-y divide-pui-line">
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
            <dl className="m-0 divide-y divide-pui-line">
              {url.segments.map((segment, i) => (
                <Row key={i} label={String(i)} value={segment} copyLabel={`Copiar segmento ${i}`} mono />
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
      params.length
        ? () => copyText(JSON.stringify(paramsToObject(params), null, 2), "Parámetros copiados")
        : undefined
    }
  >
    {params.length ? (
      <dl className="m-0 divide-y divide-pui-line">
        {params.map((p, i) => (
          <Row key={i} label={p.key || "(sin nombre)"} value={p.value} copyLabel={`Copiar valor de ${p.key}`} mono />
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
  <section className="pui-card pui-card--flush">
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-pui-line bg-pui-bg-soft py-2 ps-4 pe-2">
      <h2 className="pui-title pui-title--xs flex items-center gap-2">
        {title}
        {count !== undefined && <span className="pui-count">{count}</span>}
      </h2>
      {onCopy && (
        <Button variant="ghost" size="sm" onClick={onCopy}>
          <Copy aria-hidden /> {copyLabel}
        </Button>
      )}
    </div>
    {children}
  </section>
);

type RowProps = {
  label: string;
  value: string;
  note?: string;
  copyLabel: string;
  /** El rótulo es parte de la URL y no un nombre nuestro. */
  mono?: boolean;
};

const Row = ({ label, value, note, copyLabel, mono }: RowProps) => (
  <div className="grid grid-cols-[6rem_minmax(0,1fr)_2.5rem] items-start gap-3 py-1 ps-4 pe-2 sm:grid-cols-[9rem_minmax(0,1fr)_2.5rem]">
    <dt className={mono ? "tm-mono py-2.5 text-pui-sm break-all text-pui-fg-2" : "py-2 text-pui-fg-2"}>{label}</dt>
    <dd className="tm-mono m-0 py-2.5 text-pui-sm break-all whitespace-pre-wrap">
      {value || <span className="text-pui-fg-3">(vacío)</span>}
      {note && <span className="text-pui-fg-3"> ({note})</span>}
    </dd>
    <IconButton label={copyLabel} disabled={!value} onClick={() => copyText(value)}>
      <Copy />
    </IconButton>
  </div>
);

const EmptyRow = ({ children }: { children: ReactNode }) => (
  <p className="pui-text pui-muted m-0 px-4 py-4">{children}</p>
);

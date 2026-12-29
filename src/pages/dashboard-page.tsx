import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogIn, Plus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { AppShell, type Section } from "@/components/shell/app-shell";
import { RoomDialog, type RoomKind, type RoomMode } from "@/components/room-dialog";
import { Badge, Button, btn, cx } from "@/patio-ui/react";

const fibonacciPreview = ["1", "2", "3", "5", "8", "13"];

export const DashboardPage = () => {
  const { user } = useAuth();
  const { hash, key } = useLocation();
  const [dialog, setDialog] = useState<{ kind: RoomKind; mode: RoomMode } | null>(null);
  const target = hash.slice(1);
  const active: Section = target === "poker" || target === "diff" ? target : "inicio";

  useEffect(() => {
    if (active === "inicio") window.scrollTo({ top: 0 });
    else document.getElementById(active)?.scrollIntoView({ block: "center", behavior: "smooth" });
    // key cambia en cada clic, aunque se repita el mismo destino
  }, [active, key]);

  if (!user) {
    return null;
  }

  const firstName = user.name.split(" ")[0];

  return (
    <AppShell active={active}>
      <header className="pui-pagehead">
        <div className="pui-pagehead__body">
          <h1 className="pui-title pui-title--screen">Hola, {firstName}</h1>
          <p className="pui-pagehead__sub">Estimá issues y compará textos con tu equipo, en salas en vivo.</p>
        </div>
        <Badge tone="ok" dot>
          Conectado a GitLab
        </Badge>
      </header>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <section
          id="poker"
          aria-labelledby="poker-titulo"
          className="pui-card pui-card--lg pui-card--forest @container grid items-center gap-8 lg:col-span-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        >
          <div className="grid gap-6">
            <ToolText id="poker-titulo" title="Planning Poker" large>
              Traé las issues de una iteración de GitLab, votá con Fibonacci y guardá el peso directo en la issue.
            </ToolText>
            <div className="pui-actions">
              <Button variant="primary" size="lg" className="max-sm:w-full" onClick={() => setDialog({ kind: "poker", mode: "create" })}>
                <Plus aria-hidden />
                Crear sala
              </Button>
              <Button variant="outline" size="lg" className="max-sm:w-full" onClick={() => setDialog({ kind: "poker", mode: "join" })}>
                <LogIn aria-hidden />
                Unirme con ID
              </Button>
            </div>
          </div>
          <div className="tm-fan -order-1 py-6 lg:order-none" aria-hidden="true">
            {fibonacciPreview.map((n, i) => (
              <span key={n} data-on={n === "5" ? "" : undefined} style={{ "--d": i - 2.5, zIndex: 6 - Math.abs(i - 3) } as CSSProperties}>
                {n}
              </span>
            ))}
          </div>
        </section>

        <ToolCard
          id="diff"
          active={active === "diff"}
          title="Diff"
          text="Pegá dos versiones de un texto y ves cada cambio por línea, palabra o carácter, con todos editando a la vez."
          preview={
            <>
              <PreviewLine className="bg-(--tm-del)" lead={<span className="text-(--tm-del-fg)">−</span>}>
                Probá gratis por <mark className="rounded-[3px] bg-(--tm-del-strong) text-inherit">14</mark> días
              </PreviewLine>
              <PreviewLine className="bg-(--tm-add)" lead={<span className="text-(--tm-add-fg)">+</span>}>
                Probá gratis por <mark className="rounded-[3px] bg-(--tm-add-strong) text-inherit">30</mark> días
              </PreviewLine>
              <PreviewLine lead="">Sin tarjeta de crédito</PreviewLine>
            </>
          }
        >
          <Button variant="secondary" onClick={() => setDialog({ kind: "diff", mode: "create" })}>
            <Plus aria-hidden />
            Crear diff
          </Button>
          <Button variant="ghost" onClick={() => setDialog({ kind: "diff", mode: "join" })}>
            <LogIn aria-hidden />
            Unirme con ID
          </Button>
        </ToolCard>

        <ToolCard
          id="url"
          title="URL Parser"
          text="Pegá una URL y ves el host, la ruta y cada parámetro decodificado, listos para copiar."
          preview={
            <>
              <PreviewLine lead="Host">patioapps.com</PreviewLine>
              <PreviewLine lead="Ruta">/notas</PreviewLine>
              <PreviewLine lead="tag">diseño</PreviewLine>
            </>
          }
          wideLead
        >
          <Link to="/url" className={btn("secondary")}>
            Abrir URL Parser
          </Link>
        </ToolCard>
      </div>

      <footer className="pui-text pui-text--sm pui-subtle mt-10">
        Hecho en Mendoza por{" "}
        <a className="pui-link" href="https://patioapps.com">
          Patio Apps
        </a>
      </footer>

      <RoomDialog target={dialog} onClose={() => setDialog(null)} />
    </AppShell>
  );
};

const ToolText = ({ id, title, large, children }: { id: string; title: string; large?: boolean; children: ReactNode }) => (
  <div className="grid gap-2">
    <h2 id={id} className={cx("pui-title", large && "pui-title--screen")}>
      {title}
    </h2>
    <p className={cx("pui-text pui-muted max-w-[34rem]", large && "pui-text--lg")}>{children}</p>
  </div>
);

type ToolCardProps = {
  id: string;
  title: string;
  text: string;
  preview: ReactNode;
  active?: boolean;
  wideLead?: boolean;
  children: ReactNode;
};

const ToolCard = ({ id, title, text, preview, active, wideLead, children }: ToolCardProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-titulo`}
    className={cx("pui-card pui-card--lg flex flex-col gap-6 transition-colors", active && "border-pui-ink")}
  >
    <div
      aria-hidden="true"
      className={cx(
        "tm-diff overflow-hidden rounded-pui-sm border border-pui-line [&_i]:not-italic",
        wideLead ? "[--lead:3.5rem] divide-y divide-pui-line" : "[--lead:1.25rem]",
      )}
    >
      {preview}
    </div>
    <ToolText id={`${id}-titulo`} title={title}>
      {text}
    </ToolText>
    <div className="pui-actions mt-auto">{children}</div>
  </section>
);

const PreviewLine = ({ lead, className, children }: { lead: ReactNode; className?: string; children: ReactNode }) => (
  <div className={cx("flex truncate px-3 py-1", className)}>
    <span className="w-(--lead) shrink-0 text-pui-fg-3">{lead}</span>
    <span className="truncate">{children}</span>
  </div>
);

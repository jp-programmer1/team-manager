import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { AppFooter, AppHeader } from "@/components/patio/app-header";
import { PokerForm } from "./poker-planning/poker-form";
import { DiffForm } from "./diff/diff-form";

const today = new Date().toLocaleDateString("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

const fibonacciPreview = ["1", "2", "3", "5", "8", "13"];

export const DashboardPage = () => {
  const { user } = useAuth();
  const [planningPokerMode, setPlanningPokerMode] = useState<string>("");
  const [diffMode, setDiffMode] = useState<string>("");

  if (!user) {
    return null;
  }

  const firstName = user.name.split(" ")[0];

  return (
    <div className="min-h-screen bg-tinta text-crema">
      <AppHeader active="inicio" />

      {/* Hero */}
      <section className="mx-auto flex max-w-[1440px] flex-wrap items-end gap-12 px-[clamp(16px,2.2vw,32px)] pb-20 pt-16">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <div className="meta flex flex-wrap gap-4 text-gris">
            <span>[ Patio Apps · Equipos ]</span>
            <span className="text-neon">● En vivo</span>
          </div>
          <h1 className="m-0 font-display text-[clamp(64px,10vw,152px)] font-black uppercase leading-[0.86] tracking-[-0.03em]">
            Team
            <br />
            <span className="text-neon">Manager</span>
          </h1>
          <p className="m-0 max-w-[560px] text-[22px] font-semibold leading-[1.3] text-[#e0e0d8]">
            Estimá issues con tu equipo y compará textos en salas en vivo. Entrás con GitLab, compartís el ID y
            listo.
          </p>
        </div>

        <div className="relative min-w-0 flex-[1_1_360px]">
          <span className="absolute -top-3.5 right-[18px] z-10 rotate-[4deg] bg-neon px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-tinta">
            Conectado a GitLab
          </span>
          <div className="bg-kraft font-mono text-[13px] uppercase text-tinta">
            <div className="flex justify-between border-b border-dashed border-tinta/25 px-[18px] py-3.5">
              <span>[ Ficha ]</span>
              <span>{today}</span>
            </div>
            <div className="truncate p-[18px] font-display text-[30px] font-black leading-none">Hola, {firstName}</div>
            <div className="grid grid-cols-2 border-t border-tinta/15">
              <div className="min-w-0 border-r border-tinta/15 px-[18px] py-3.5">
                <div className="text-[11px] text-gris-oscuro">Usuario</div>
                <div className="mt-1 truncate normal-case">@{user.username}</div>
              </div>
              <div className="px-[18px] py-3.5">
                <div className="text-[11px] text-gris-oscuro">Cuenta</div>
                <div className="mt-1">GitLab</div>
              </div>
            </div>
            <div aria-hidden="true" className="mx-[18px] mb-4 mt-1 h-3.5 bg-barras opacity-80" />
          </div>
        </div>
      </section>

      {/* Herramientas */}
      <section className="bg-crema text-tinta">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-[clamp(16px,2.2vw,32px)] py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="m-0 font-display text-[clamp(40px,6vw,80px)] font-black uppercase leading-[0.9] tracking-[-0.02em]">
              Elegí
              <br />
              herramienta.
            </h2>
            <span className="meta text-gris-oscuro">[ 02 — Herramientas ]</span>
          </div>

          <div className="grid gap-px md:grid-cols-2 xl:grid-cols-3 border border-tinta bg-tinta">
            {/* Planning Poker */}
            <div id="poker" className="flex flex-col gap-7 bg-crema p-8">
              <div className="meta flex justify-between">
                <span className="text-gris-oscuro">01</span>
                <span className="text-bosque">● Votación en vivo</span>
              </div>
              <div aria-hidden="true" className="flex flex-wrap gap-2">
                {fibonacciPreview.map((n) => (
                  <span
                    key={n}
                    className={`flex h-[60px] w-11 items-center justify-center border border-tinta font-display text-[22px] font-black ${
                      n === "5" ? "-translate-y-2 bg-neon" : ""
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
              <div>
                <h3 className="m-0 mb-2.5 font-display text-[40px] font-black uppercase leading-none">
                  Planning Poker
                </h3>
                <p className="m-0 max-w-[460px] text-lg font-semibold leading-[1.35] text-gris-texto">
                  Traé las issues de una iteración de GitLab, votá con Fibonacci y guardá el peso directo en la issue.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button size="lg" className="h-12" onClick={() => setPlanningPokerMode("create")}>
                  <span className="size-2 rounded-full bg-neon" />
                  Crear sala
                </Button>
                <Button variant="outline" size="lg" className="h-12" onClick={() => setPlanningPokerMode("join")}>
                  Unirme con ID
                </Button>
              </div>
            </div>

            {/* Diff */}
            <div id="diff" className="flex flex-col gap-7 bg-crema p-8">
              <div className="meta flex justify-between">
                <span className="text-gris-oscuro">02</span>
                <span className="text-bosque">● Edición compartida</span>
              </div>
              <div aria-hidden="true" className="h-[60px] overflow-hidden border border-tinta font-mono text-[13px] leading-5">
                <div className="bg-diff-quitado px-2.5">
                  <span className="text-naranja-texto">−</span> Probá gratis por 14 días
                </div>
                <div className="bg-diff-agregado px-2.5">
                  <span className="text-bosque">+</span> Probá gratis por 30 días
                </div>
                <div className="px-2.5 text-gris-oscuro">&nbsp; Sin tarjeta de crédito</div>
              </div>
              <div>
                <h3 className="m-0 mb-2.5 font-display text-[40px] font-black uppercase leading-none">Diff</h3>
                <p className="m-0 max-w-[460px] text-lg font-semibold leading-[1.35] text-gris-texto">
                  Pegá dos versiones de un texto y ves cada cambio por línea, palabra o carácter, con todos editando a
                  la vez.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button size="lg" className="h-12" onClick={() => setDiffMode("create")}>
                  <span className="size-2 rounded-full bg-neon" />
                  Crear diff
                </Button>
                <Button variant="outline" size="lg" className="h-12" onClick={() => setDiffMode("join")}>
                  Unirme con ID
                </Button>
              </div>
            </div>

            {/* URL Parser */}
            <div id="url" className="flex flex-col gap-7 bg-crema p-8 md:col-span-2 xl:col-span-1">
              <div className="meta flex justify-between">
                <span className="text-gris-oscuro">03</span>
                <span className="text-bosque">● Sin sala</span>
              </div>
              <div aria-hidden="true" className="h-[60px] overflow-hidden border border-tinta font-mono text-[13px] leading-5">
                <div className="px-2.5">
                  <span className="text-gris-oscuro">host</span> patioapps.com
                </div>
                <div className="bg-kraft px-2.5">
                  <span className="text-gris-oscuro">ruta</span> /notas
                </div>
                <div className="px-2.5">
                  <span className="text-gris-oscuro">tag&nbsp;</span> diseño
                </div>
              </div>
              <div>
                <h3 className="m-0 mb-2.5 font-display text-[40px] font-black uppercase leading-none">URL Parser</h3>
                <p className="m-0 max-w-[460px] text-lg font-semibold leading-[1.35] text-gris-texto">
                  Pegá una URL y ves el host, la ruta y cada parámetro decodificado, listos para copiar.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button size="lg" className="h-12" asChild>
                  <Link to="/url">
                    <span className="size-2 rounded-full bg-neon" />
                    Abrir
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AppFooter />

      <PokerForm
        isOpen={planningPokerMode !== ""}
        onClose={() => setPlanningPokerMode("")}
        mode={planningPokerMode}
      />

      <DiffForm isOpen={diffMode !== ""} onClose={() => setDiffMode("")} mode={diffMode} />
    </div>
  );
};

import { Link, NavLink } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { PatioMark, getInitials } from "./patio-mark";

type Section = "inicio" | "poker" | "diff" | "url";

const sections: { id: Section; number: string; label: string; to: string }[] = [
  { id: "inicio", number: "01", label: "Inicio", to: "/dashboard" },
  { id: "poker", number: "02", label: "Planning Poker", to: "/dashboard#poker" },
  { id: "diff", number: "03", label: "Diff", to: "/dashboard#diff" },
  { id: "url", number: "04", label: "URL Parser", to: "/url" },
];

/** Barra superior en bloques, como la de patioapps.com. */
export const AppHeader = ({ active }: { active: Section }) => {
  const { user, logout } = useAuth();

  return (
    <header className="flex flex-wrap items-stretch border-b border-panel bg-tinta text-crema">
      <Link
        to="/dashboard"
        className="flex h-[72px] flex-[0_1_260px] items-center justify-between gap-6 bg-crema px-6 text-tinta"
      >
        <span className="flex items-center gap-3">
          <PatioMark />
          <span className="font-display text-sm font-extrabold uppercase leading-[14px]">
            Team
            <br />
            Manager
          </span>
        </span>
        <span className="hidden text-right font-mono text-[11px] uppercase leading-[14px] sm:block">
          Patio
          <br />
          Apps
        </span>
      </Link>
      <div className="min-h-[72px] flex-[1_1_72px] bg-neon" aria-hidden="true" />
      <nav aria-label="Secciones" className="flex flex-[3_1_520px] flex-wrap">
        {sections.map((s) => {
          const isActive = s.id === active;
          return (
            <NavLink
              key={s.id}
              to={s.to}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[72px] flex-[1_1_120px] flex-col justify-between border-l border-panel px-5 py-3.5 hover:text-neon",
                isActive && "bg-panel shadow-[inset_0_-4px_0_#68F12B]",
              )}
            >
              <span className={cn("font-mono text-[11px]", isActive ? "text-neon" : "text-gris")}>
                {s.number}
              </span>
              <span className="font-display text-sm font-extrabold uppercase">{s.label}</span>
            </NavLink>
          );
        })}
        {user && (
          <div className="flex min-h-[72px] flex-[1_1_240px] items-center gap-3 border-l border-panel px-5">
            <Avatar className="size-9">
              <AvatarImage src={user.avatar_url} alt="" />
              <AvatarFallback className="bg-lima font-extrabold text-tinta">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-display text-sm font-extrabold uppercase">{user.name}</span>
              <span className="truncate font-mono text-[11px] text-gris">@{user.username}</span>
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-linea px-3 py-2 font-mono text-[11px] uppercase text-gris hover:border-crema hover:text-crema"
            >
              Salir
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};

export const AppFooter = () => (
  <footer className="border-t border-bosque bg-bosque-oscuro font-mono text-xs uppercase text-gris">
    <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-4 px-[clamp(16px,2.2vw,32px)] py-7">
      <span>[ Patio Apps ©26 ]</span>
      <span>Team Manager · Hecho en Mendoza</span>
      <a href="https://patioapps.com" className="hover:text-neon">
        ← Volver a patioapps.com
      </a>
    </div>
  </footer>
);

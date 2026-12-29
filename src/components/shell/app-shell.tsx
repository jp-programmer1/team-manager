import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronsUpDown, ExternalLink, FileDiff, House, Link2, LogOut, Moon, Spade, Sun } from "lucide-react";
import { useAuth, type User } from "@/context/auth-context";
import { getInitials } from "@/lib/people";
import { useTheme } from "@/lib/use-theme";
import { Menu, type MenuItem } from "@/patio-ui/react";
import { TeamMark } from "./team-mark";

export type Section = "inicio" | "poker" | "diff" | "url";

const sections = [
  { id: "inicio", label: "Inicio", short: "Inicio", to: "/dashboard", icon: House },
  { id: "poker", label: "Planning Poker", short: "Poker", to: "/dashboard#poker", icon: Spade },
  { id: "diff", label: "Diff", short: "Diff", to: "/dashboard#diff", icon: FileDiff },
  { id: "url", label: "URL Parser", short: "URL", to: "/url", icon: Link2 },
] as const;

type AppShellProps = {
  active: Section;
  /** Ancho máximo del contenido. Diff usa todo el lugar que haya. */
  width?: string;
  children: ReactNode;
};

/** Barra lateral en escritorio; barra superior e inferior en celular y tablet. */
export const AppShell = ({ active, width, children }: AppShellProps) => {
  const { user } = useAuth();
  const theme = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const current = sections.find((s) => s.id === active)!;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pui-app" style={width ? ({ "--pui-page-w": width } as CSSProperties) : undefined}>
      <a className="pui-skip" href="#contenido">
        Ir al contenido
      </a>
      <aside className="pui-side">
        <Link to="/dashboard" className="pui-brand">
          <TeamMark />
          <span className="pui-brand__name">Team Manager</span>
        </Link>
        <nav aria-label="Secciones" className="pui-side__scroll">
          <ul className="pui-nav">
            {sections.map(({ id, label, to, icon: Icon }) => (
              <li key={id}>
                <Link to={to} className="pui-navitem" aria-current={id === active ? "page" : undefined}>
                  <Icon aria-hidden />
                  <span className="pui-navitem__label">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {user && (
          <div className="pui-side__foot [&>.pui-combo]:w-full!">
            <AccountMenu user={user} theme={theme} wide />
          </div>
        )}
      </aside>

      <header className="pui-topbar" data-scrolled={scrolled}>
        <Link to="/dashboard" aria-label="Team Manager, ir al inicio" className="ms-2 inline-flex">
          <TeamMark size="sm" />
        </Link>
        <p className="pui-topbar__title">{current.id === "inicio" ? "Team Manager" : current.label}</p>
        {user && (
          <div className="pui-topbar__end">
            <AccountMenu user={user} theme={theme} />
          </div>
        )}
      </header>

      <main className="pui-main" id="contenido">
        <div className="pui-page">{children}</div>
      </main>

      <nav className="pui-tabbar" aria-label="Secciones">
        {sections.map(({ id, short, to, icon: Icon }) => (
          <Link key={id} to={to} className="pui-tab" aria-current={id === active ? "page" : undefined}>
            <span className="pui-tab__icon">
              <Icon aria-hidden />
            </span>
            <span className="pui-tab__label">{short}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};

type AccountMenuProps = { user: User; theme: ReturnType<typeof useTheme>; wide?: boolean };

const AccountMenu = ({ user, theme: { theme, toggleTheme }, wide }: AccountMenuProps) => {
  const { logout } = useAuth();

  const items: MenuItem[] = [
    {
      label: theme === "dark" ? "Pasar a modo claro" : "Pasar a modo oscuro",
      icon: theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />,
      onSelect: toggleTheme,
    },
    {
      label: "Ir a patioapps.com",
      icon: <ExternalLink aria-hidden />,
      onSelect: () => window.location.assign("https://patioapps.com"),
    },
    "sep",
    { label: "Salir", icon: <LogOut aria-hidden />, onSelect: logout },
  ];

  return (
    <Menu
      items={items}
      up={wide}
      align={wide ? "start" : "end"}
      trigger={(props) =>
        wide ? (
          <button type="button" className="pui-account" aria-label={`Tu cuenta: ${user.name}`} {...props}>
            <UserAvatar name={user.name} src={user.avatar_url} />
            <span className="pui-account__body">
              <span className="pui-account__name">{user.name}</span>
              <span className="pui-account__sub">@{user.username}</span>
            </span>
            <ChevronsUpDown aria-hidden />
          </button>
        ) : (
          <button type="button" className="pui-iconbtn" aria-label={`Tu cuenta: ${user.name}`} {...props}>
            <UserAvatar name={user.name} src={user.avatar_url} />
          </button>
        )
      }
    />
  );
};

/** Foto de GitLab; si no hay o no carga, las iniciales. */
const UserAvatar = ({ name, src }: { name: string; src?: string }) => {
  const [failed, setFailed] = useState(false);
  return (
    <span className="pui-avatar pui-avatar--sm" aria-hidden="true">
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : getInitials(name)}
    </span>
  );
};

import { Check, FileDiff, Gitlab, Link2, Spade } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { LoadingScreen } from "@/components/shell/full-screen";
import { TeamMark } from "@/components/shell/team-mark";
import { Button } from "@/patio-ui/react";

const herramientas = [
  { icon: Spade, text: "Planning Poker con las issues de tu iteración" },
  { icon: FileDiff, text: "Diff de textos que se edita entre todos" },
  { icon: Link2, text: "URL Parser para ver cada parte de un enlace" },
];

const permisos = ["Leer tu perfil", "Leer iteraciones e issues", "Editar el peso de las issues"];

export const LoginPage = () => {
  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Si el usuario ya está autenticado, redirigir al dashboard
    if (user && !isLoading) {
      navigate("/dashboard");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="pui-auth">
      <aside className="pui-auth__brand">
        <span className="pui-brand p-0">
          <TeamMark lime />
          Team Manager
        </span>
        <p className="pui-display">Estimá y compará en equipo</p>
        <ul className="m-0 grid list-none gap-4 p-0">
          {herramientas.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-pui-fg-2">
              <Icon className="size-5 shrink-0 text-pui-accent" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </aside>

      <main className="pui-auth__main">
        <div className="pui-auth__form">
          <TeamMark size="lg" />
          <div className="grid gap-2">
            <h1 className="pui-title pui-title--screen">Entrá con GitLab</h1>
            <p className="pui-text pui-muted">
              Usamos tu cuenta para traer las iteraciones y las issues, y para guardar el peso que vote el equipo.
            </p>
          </div>
          <Button variant="primary" size="lg" block onClick={login}>
            <Gitlab aria-hidden />
            Iniciar sesión con GitLab
          </Button>
          <section className="pui-card pui-card--fog" aria-labelledby="permisos">
            <h2 id="permisos" className="pui-label-group mb-3">
              Permisos que pide
            </h2>
            <ul className="m-0 grid list-none gap-2.5 p-0">
              {permisos.map((permiso) => (
                <li key={permiso} className="flex items-center gap-2.5">
                  <Check className="size-5 shrink-0 text-pui-ink" aria-hidden />
                  {permiso}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <p className="pui-text pui-text--sm pui-subtle text-center">
          Hecho en Mendoza por{" "}
          <a className="pui-link" href="https://patioapps.com">
            Patio Apps
          </a>
        </p>
      </main>
    </div>
  );
};

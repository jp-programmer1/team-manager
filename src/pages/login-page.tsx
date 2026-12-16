import { Button } from "@/components/ui/button";
import { Gitlab } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { PatioMark } from "@/components/patio/patio-mark";
import { LoadingScreen } from "@/components/patio/loading-screen";

const permisos = ["Leer perfil", "Leer iteraciones e issues", "Editar el peso de issues"];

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
    <div className="flex min-h-screen flex-wrap bg-tinta text-crema">
      <div className="flex min-w-0 flex-[999_1_600px] flex-col justify-between gap-12 bg-grano px-[clamp(16px,3vw,56px)] py-10">
        <a href="https://patioapps.com" className="inline-flex items-center gap-3 self-start">
          <PatioMark color="#68F12B" />
          <span className="font-display text-[15px] font-extrabold uppercase leading-[15px]">
            Patio
            <br />
            Apps
          </span>
        </a>
        <div className="flex flex-col gap-6">
          <span className="meta text-gris">[ Plataforma de apps · Equipos ]</span>
          <h1 className="m-0 font-display text-[clamp(72px,11vw,168px)] font-black uppercase leading-[0.84] tracking-[-0.03em]">
            Team
            <br />
            Mana<span className="text-neon">ger</span>
          </h1>
          <p className="m-0 max-w-[520px] text-[22px] font-semibold leading-[1.3] text-[#e0e0d8]">
            Planning Poker y Diff para tu equipo, en salas que se actualizan en vivo.
          </p>
        </div>
        <div className="meta flex flex-wrap gap-6 text-gris">
          <span>
            <span className="text-neon">01</span> Planning Poker
          </span>
          <span>
            <span className="text-neon">02</span> Diff
          </span>
          <span>
            <span className="text-neon">03</span> URL Parser
          </span>
          <span>Mendoza · GMT-3</span>
        </div>
      </div>

      <div className="relative flex min-w-0 flex-[1_1_440px] flex-col justify-center gap-8 bg-crema px-[clamp(16px,3vw,56px)] py-10 text-tinta">
        <span
          aria-hidden="true"
          className="absolute right-10 top-10 flex size-[104px] -rotate-[10deg] items-center justify-center rounded-full border-2 border-dashed border-bosque text-center font-mono text-[11px] uppercase leading-[14px] text-bosque"
        >
          Hecho
          <br />
          en
          <br />
          Mendoza
        </span>
        <span className="meta text-gris-oscuro">[ 00 — Entrar ]</span>
        <h2 className="m-0 font-display text-[64px] font-black uppercase leading-[0.9]">
          Entrá
          <br />
          con <span className="text-bosque">GitLab.</span>
        </h2>
        <p className="m-0 max-w-[400px] text-lg font-semibold leading-[1.4] text-gris-texto">
          Usamos tu cuenta para traer las iteraciones y las issues, y para guardar el peso que vote el equipo.
        </p>
        <Button variant="neon" size="lg" onClick={login} className="h-[60px] w-full max-w-[420px] text-base">
          <Gitlab className="size-5" />
          Iniciar sesión con GitLab
        </Button>
        <div className="max-w-[420px] bg-kraft font-mono text-xs uppercase">
          <div className="flex justify-between border-b border-dashed border-tinta/25 px-3.5 py-2.5">
            <span>Permisos</span>
            <span>OAuth</span>
          </div>
          {permisos.map((p, i) => (
            <div
              key={p}
              className={`flex justify-between px-3.5 py-2.5 ${i < permisos.length - 1 ? "border-b border-tinta/10" : ""}`}
            >
              <span>{p}</span>
              <span className="text-bosque">✓</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

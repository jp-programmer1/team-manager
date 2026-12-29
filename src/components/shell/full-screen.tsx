import type { ReactNode } from "react";
import { TeamMark } from "./team-mark";

/** Espera a pantalla completa, antes de que haya una sesión. */
export const LoadingScreen = ({ message = "Cargando…" }: { message?: string }) => (
  <div className="grid min-h-dvh place-content-center justify-items-center gap-5 bg-pui-bg p-6 text-center" role="status">
    <TeamMark size="lg" />
    <span className="flex items-center gap-3 text-pui-fg-2">
      <span className="pui-spinner" aria-hidden="true" />
      {message}
    </span>
  </div>
);

/** Encabezado de una sala mientras llegan sus datos, con la forma del real. */
export const RoomSkeleton = ({ children }: { children?: ReactNode }) => (
  <div role="status" aria-label="Cargando la sala">
    <div className="mb-8 grid gap-3" aria-hidden="true">
      <span className="pui-skel h-9 w-full max-w-80" />
      <span className="pui-skel h-5 w-full max-w-56" />
    </div>
    {children}
  </div>
);

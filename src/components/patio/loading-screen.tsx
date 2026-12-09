import { PatioMark } from "./patio-mark";

/** Pantalla de carga / error a pantalla completa, en tinta. */
export const LoadingScreen = ({ message = "Cargando…" }: { message?: string }) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-tinta bg-grano text-crema">
    <PatioMark color="#68F12B" className="size-10 animate-pulse" />
    <p className="meta text-gris">[ {message} ]</p>
  </div>
);

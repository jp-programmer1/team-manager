import React, { useCallback, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import type { GitlabIssues, GitlabIteration } from "@/types/gitlab.type";

interface ModalGitlabIterationsProps {
  isOpen: boolean;
  onClose: () => void;
  onFinished: (iteration: GitlabIteration, issues: GitlabIssues[]) => void;
}

const shortDate = (value: string) =>
  value
    ? new Date(value).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" })
    : "--/--";

export const ModalGitlabIterations: React.FC<ModalGitlabIterationsProps> = ({
  isOpen,
  onClose,
  onFinished,
}) => {
  const { user } = useAuth();
  const [groupId, setGroupId] = useState<string | null>(localStorage.getItem("groupId"));
  const [selectedIterationId, setSelectedIterationId] = useState<string | null>(null);
  const [iterations, setIterations] = useState<GitlabIteration[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getIterations = useCallback(async () => {
    if (!groupId) {
      setError("Ingresá el ID del grupo");
      return;
    }

    if (!user?.accessToken) {
      setError("No encontramos tu sesión de GitLab. Volvé a entrar.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await api.getIterations(user.accessToken, groupId);
      setIterations(response);
    } catch (error) {
      console.error("Error al obtener iteraciones:", error);
      setError("No pudimos cargar las iteraciones. Revisá el ID del grupo y tus permisos.");
    } finally {
      setIsLoading(false);
    }
  }, [user?.accessToken, groupId]);

  const onAccept = useCallback(async () => {
    if (!selectedIterationId || !groupId) {
      return;
    }
    if (!user?.accessToken) {
      setError("No encontramos tu sesión de GitLab. Volvé a entrar.");
      return;
    }
    setIsLoading(true);
    const issues = await api.getIssues(user.accessToken, groupId, selectedIterationId);
    setIsLoading(false);
    const selectedIteration = iterations.find((iteration) => iteration.id === selectedIterationId);

    if (!selectedIteration) {
      setError("No encontramos la iteración elegida");
      return;
    }
    localStorage.setItem("groupId", groupId);
    onFinished(selectedIteration, issues);
    onClose();
  }, [selectedIterationId, user?.accessToken, groupId, iterations, onClose, onFinished]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent eyebrow="03 · GitLab" className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Elegí la
            <br />
            <span className="text-bosque">iteración</span>
          </DialogTitle>
        </DialogHeader>

        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            getIterations();
          }}
        >
          <label htmlFor="groupId" className="meta text-gris-oscuro">
            ID del grupo de GitLab
          </label>
          <div className="flex gap-2">
            <Input
              id="groupId"
              placeholder="Ej: 12345678"
              value={groupId || ""}
              onChange={(e) => setGroupId(e.target.value)}
              required
              className="font-mono text-base"
            />
            <Button type="submit" variant="outline" className="h-12 shrink-0" disabled={isLoading || !groupId}>
              {isLoading && !iterations.length ? "Cargando…" : "Cargar"}
            </Button>
          </div>
        </form>

        {iterations.length > 0 && (
          <fieldset className="m-0 flex max-h-64 flex-col overflow-y-auto border-0 border-t-2 border-tinta p-0">
            <legend className="meta mb-2 text-gris-oscuro">Iteraciones</legend>
            {iterations.map((iteration) => {
              const isSelected = selectedIterationId === iteration.id;
              return (
                <label
                  key={iteration.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 border-b border-tinta/15 px-2.5 py-3",
                    isSelected ? "bg-lima" : "hover:bg-kraft",
                  )}
                >
                  <input
                    type="radio"
                    name="iteration"
                    checked={isSelected}
                    onChange={() => setSelectedIterationId(iteration.id)}
                    className="size-[18px] accent-bosque"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[17px] font-extrabold uppercase">
                      {iteration.title || `Iteración #${iteration.iid}`}
                    </span>
                    {iteration.description && (
                      <span className="block truncate text-sm font-semibold text-gris-texto">
                        {iteration.description}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs text-gris-oscuro">
                    {shortDate(iteration.start_date)} → {shortDate(iteration.due_date)}
                  </span>
                  <span className="font-mono text-xs">#{iteration.iid}</span>
                </label>
              );
            })}
          </fieldset>
        )}

        {error && (
          <p role="alert" className="meta m-0 text-naranja-texto">
            {error}
          </p>
        )}

        {iterations.length > 0 && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" size="lg" className="h-[52px]" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="neon"
              size="lg"
              className="h-[52px] flex-1"
              onClick={onAccept}
              disabled={isLoading || !selectedIterationId}
            >
              {isLoading ? "Cargando…" : "Traer issues"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

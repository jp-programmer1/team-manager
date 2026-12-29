import React, { useCallback, useState } from "react";
import { Alert, Badge, Button, Field, Sheet } from "@/patio-ui/react";
import { api } from "@/services/api";
import { useAuth } from "@/context/auth-context";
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
  const [searched, setSearched] = useState(false);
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
      setSearched(true);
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
    setError(null);
    let issues: GitlabIssues[];
    try {
      issues = await api.getIssues(user.accessToken, groupId, selectedIterationId);
    } catch {
      setError("No pudimos traer las issues. Probá de nuevo.");
      return;
    } finally {
      setIsLoading(false);
    }
    const selectedIteration = iterations.find((iteration) => iteration.id === selectedIterationId);

    if (!selectedIteration) {
      setError("No encontramos la iteración elegida");
      return;
    }
    localStorage.setItem("groupId", groupId);
    onFinished(selectedIteration, issues);
    onClose();
  }, [selectedIterationId, user?.accessToken, groupId, iterations, onClose, onFinished]);

  const hasIterations = iterations.length > 0;

  return (
    <Sheet
      open={isOpen}
      onClose={onClose}
      title="Elegí la iteración"
      footer={
        hasIterations && (
          <>
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={onAccept} disabled={!selectedIterationId} busy={isLoading}>
              Traer issues
            </Button>
          </>
        )
      }
    >
      <div className="pui-form">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            getIterations();
          }}
        >
          <Field label="ID del grupo de GitLab">
            {(field) => (
              <div className="flex gap-3">
                <input
                  {...field}
                  className="pui-input pui-input--num"
                  placeholder="12345678"
                  value={groupId || ""}
                  onChange={(e) => setGroupId(e.target.value)}
                  autoComplete="off"
                  required
                  data-autofocus
                />
                <Button
                  type="submit"
                  variant={hasIterations ? "outline" : "primary"}
                  size="lg"
                  busy={isLoading && !hasIterations}
                  disabled={isLoading || !groupId}
                >
                  Cargar
                </Button>
              </div>
            )}
          </Field>
        </form>

        {hasIterations && (
          <fieldset className="pui-field">
            <legend className="pui-field__label mb-2">Iteraciones abiertas</legend>
            <div className="grid gap-2.5">
              {iterations.map((iteration) => (
                <label key={iteration.id} className="pui-choice pui-choice--card">
                  <input
                    type="radio"
                    name="iteration"
                    className="pui-radio"
                    checked={selectedIterationId === iteration.id}
                    onChange={() => setSelectedIterationId(iteration.id)}
                  />
                  <span className="pui-choice__body">
                    <span className="block font-semibold wrap-anywhere">
                      {iteration.title || `Iteración #${iteration.iid}`}
                    </span>
                    <span className="pui-choice__hint">
                      {shortDate(iteration.start_date)} al {shortDate(iteration.due_date)}
                      {iteration.description && ` · ${iteration.description}`}
                    </span>
                  </span>
                  <Badge className="pui-num">#{iteration.iid}</Badge>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {searched && !hasIterations && !isLoading && !error && (
          <Alert tone="neutral" title="Sin iteraciones abiertas">
            Este grupo no tiene iteraciones abiertas en GitLab.
          </Alert>
        )}
        {error && <Alert tone="danger">{error}</Alert>}
      </div>
    </Sheet>
  );
};

import { RoomError } from "@/components/room-error";
import { RoomHeader } from "@/components/room-header";
import { AppShell } from "@/components/shell/app-shell";
import { RoomSkeleton } from "@/components/shell/full-screen";
import { Button, Choice, toast } from "@/patio-ui/react";
import { useAuth } from "@/context/auth-context";
import { api, socketDiff } from "@/services/api";
import {
  ArrowLeftRight,
  Braces,
  Eraser,
  ListOrdered,
  RemoveFormatting,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DiffEditor } from "./components/diff-editor";
import { DiffResult } from "./components/diff-result";
import { applyHunk, type Hunk } from "./lib/compute-diff";
import { formatJson, isJson, sortLines, trimTrailing } from "./lib/text-tools";
import { usePersistentState } from "./lib/use-persistent-state";

type RoomUser = {
  id: number;
  username: string;
};

type RoomDiff = {
  id: string;
  nanoId: string;
  name: string;
  users: RoomUser[];
  textOriginal: string;
  textModified: string;
  ownerId: number;
  createdAt: string;
};

type Side = "original" | "modified";

export const DiffPage = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomDiff | undefined>();
  const [error, setError] = useState<"missing" | "network">();
  const [attempt, setAttempt] = useState(0);

  const [isOwner, setIsOwner] = useState(false);
  const [textOriginal, setTextOriginal] = useState("");
  const [textModified, setTextModified] = useState("");
  const [jsonPrefs, setJsonPrefs] = usePersistentState("team-manager:diff-json", {
    sortKeys: true,
  });

  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!roomId) return;
    api.getRoom(roomId, true).then((res) => {
      if (res.statusCode === 500) {
        setError("missing");
        return;
      }
      setIsOwner(res.ownerId === userId);
      setRoom(res);
      setTextOriginal(res.textOriginal ?? "");
      setTextModified(res.textModified ?? "");
    }).catch((err) => {
      console.error("Error al cargar la sala:", err);
      setError("network");
    });
    socketDiff.emit("joinDiffRoom", {
      roomId,
      username: user?.username,
      userId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, attempt]);

  useEffect(() => {
    socketDiff.on("diffUsers", (userList) => {
      setRoom((current) => (current ? { ...current, users: userList } : current));
    });
    socketDiff.on("textUpdated", (textUpdated) => {
      if (textUpdated.type === "original") setTextOriginal(textUpdated.textOriginal);
      if (textUpdated.type === "modified") setTextModified(textUpdated.textModified);
    });
    socketDiff.on("roomDeleted", () => {
      toast("Cerraron la sala. Volvés al inicio.");
      setTimeout(() => navigate("/"), 2000);
    });

    return () => {
      socketDiff.off("diffUsers");
      socketDiff.off("textUpdated");
      socketDiff.off("roomDeleted");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Un timer por lado: si se edita original y modificado dentro de los 300ms no se pierde ninguno
  const debounceTimers = useRef<Partial<Record<Side, ReturnType<typeof setTimeout>>>>({});

  const emitText = useCallback(
    (text: string, type: Side) => {
      clearTimeout(debounceTimers.current[type]);
      debounceTimers.current[type] = setTimeout(() => {
        socketDiff.emit("setText", { roomId, type, text });
      }, 300);
    },
    [roomId],
  );

  const updateOriginal = useCallback(
    (text: string) => {
      setTextOriginal(text);
      emitText(text, "original");
    },
    [emitText],
  );

  const updateModified = useCallback(
    (text: string) => {
      setTextModified(text);
      emitText(text, "modified");
    },
    [emitText],
  );

  /* ---------- Herramientas ---------- */

  const swap = () => {
    const o = textOriginal;
    updateOriginal(textModified);
    updateModified(o);
  };

  const transformBoth = (fn: (t: string) => string) => {
    const o = fn(textOriginal);
    const m = fn(textModified);
    if (o !== textOriginal) updateOriginal(o);
    if (m !== textModified) updateModified(m);
  };

  const formatBothJson = () => {
    const o = formatJson(textOriginal, jsonPrefs.sortKeys);
    const m = formatJson(textModified, jsonPrefs.sortKeys);
    if (o === null && m === null) {
      toast("Ninguno de los dos lados es JSON válido", { tone: "danger" });
      return;
    }
    if (o !== null && o !== textOriginal) updateOriginal(o);
    if (m !== null && m !== textModified) updateModified(m);
    if (o === null) toast("Original no es JSON válido. Solo se formateó Modificado.");
    else if (m === null) toast("Modificado no es JSON válido. Solo se formateó Original.");
  };

  const clearAll = () => {
    const previous = { original: textOriginal, modified: textModified };
    updateOriginal("");
    updateModified("");
    toast("Vaciaste los dos textos", {
      action: "Deshacer",
      onAction: () => {
        updateOriginal(previous.original);
        updateModified(previous.modified);
      },
    });
  };

  const onApplyHunk = useCallback(
    (hunk: Hunk, direction: "toModified" | "toOriginal") => {
      if (direction === "toModified") updateModified(applyHunk(textModified, hunk, direction));
      else updateOriginal(applyHunk(textOriginal, hunk, direction));
    },
    [textOriginal, textModified, updateOriginal, updateModified],
  );

  if (error) {
    return (
      <AppShell active="diff">
        {error === "missing" ? (
          <RoomError title="No encontramos esa sala">Puede que la hayan cerrado o que el ID tenga un error.</RoomError>
        ) : (
          <RoomError
            title="No pudimos cargar la sala"
            onRetry={() => {
              setError(undefined);
              setAttempt((n) => n + 1);
            }}
          >
            Revisá tu conexión y probá de nuevo.
          </RoomError>
        )}
      </AppShell>
    );
  }

  if (!room) {
    return (
      <AppShell active="diff" width="100rem">
        <RoomSkeleton>
          <span className="pui-skel h-96 rounded-pui-md" aria-hidden="true" />
        </RoomSkeleton>
      </AppShell>
    );
  }

  const anyJson = isJson(textOriginal) || isJson(textModified);

  return (
    <AppShell active="diff" width="100rem">
      <RoomHeader
        title={room.name || "Diff"}
        roomId={roomId ?? ""}
        users={room.users ?? []}
        isOwner={isOwner}
        onCloseRoom={() => socketDiff.emit("removeRoom", { roomId })}
      />

      <div className="pui-stack">
        <section aria-label="Textos" className="pui-card pui-card--flush">
          <div className="grid grid-cols-1 divide-y divide-pui-line md:grid-cols-2 md:divide-x md:divide-y-0">
            <DiffEditor
              label="Original"
              tone="original"
              value={textOriginal}
              onChange={updateOriginal}
              placeholder="Pegá el texto original"
            />
            <DiffEditor
              label="Modificado"
              tone="modified"
              value={textModified}
              onChange={updateModified}
              placeholder="Pegá el texto modificado"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-pui-line bg-pui-bg-soft px-3 py-2.5">
            <Button size="sm" onClick={swap} title="Intercambiar original y modificado">
              <ArrowLeftRight aria-hidden /> Intercambiar
            </Button>
            <Button size="sm" onClick={() => transformBoth(sortLines)} title="Ordenar líneas alfabéticamente en ambos lados">
              <ListOrdered aria-hidden /> Ordenar líneas
            </Button>
            <Button size="sm" onClick={() => transformBoth(trimTrailing)} title="Quitar espacios al final de cada línea">
              <RemoveFormatting aria-hidden /> Quitar espacios finales
            </Button>
            <Button
              variant={anyJson ? "secondary" : "neutral"}
              size="sm"
              onClick={formatBothJson}
              title="Formatear ambos lados como JSON"
            >
              <Braces aria-hidden /> Formatear JSON
            </Button>
            <Choice
              className="tm-choice-sm"
              checked={jsonPrefs.sortKeys}
              onChange={(e) => setJsonPrefs({ sortKeys: e.target.checked })}
            >
              Ordenar claves
            </Choice>
            <Button
              variant="danger-soft"
              size="sm"
              className="ms-auto"
              onClick={clearAll}
              disabled={!textOriginal && !textModified}
            >
              <Eraser aria-hidden /> Vaciar todo
            </Button>
          </div>
        </section>

        <DiffResult original={textOriginal} modified={textModified} onApplyHunk={onApplyHunk} />
      </div>
    </AppShell>
  );
};

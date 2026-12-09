import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/patio/app-header";
import { LoadingScreen } from "@/components/patio/loading-screen";
import { getInitials } from "@/components/patio/patio-mark";
import { useAuth } from "@/context/auth-context";
import { api, socketDiff } from "@/services/api";
import {
  ArrowLeftRight,
  Braces,
  Copy,
  Eraser,
  ListOrdered,
  RemoveFormatting,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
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
  const [error, setError] = useState<string>();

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
        setError("Sala no encontrada");
        return;
      }
      setIsOwner(res.ownerId === userId);
      setRoom(res);
      setTextOriginal(res.textOriginal ?? "");
      setTextModified(res.textModified ?? "");
    });
    socketDiff.emit("joinDiffRoom", {
      roomId,
      username: user?.username,
      userId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    socketDiff.on("diffUsers", (userList) => {
      setRoom((current) => (current ? { ...current, users: userList } : current));
    });
    socketDiff.on("textUpdated", (textUpdated) => {
      if (textUpdated.type === "original") setTextOriginal(textUpdated.textOriginal);
      if (textUpdated.type === "modified") setTextModified(textUpdated.textModified);
    });
    socketDiff.on("roomDeleted", () => {
      toast.info("Sala eliminada, redirigiendo...");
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
      toast.error("Ninguno de los dos lados es JSON válido");
      return;
    }
    if (o !== null && o !== textOriginal) updateOriginal(o);
    if (m !== null && m !== textModified) updateModified(m);
    if (o === null) toast.warning("Original no es JSON válido, sólo se formateó Modificado");
    else if (m === null) toast.warning("Modificado no es JSON válido, sólo se formateó Original");
  };

  const clearAll = () => {
    updateOriginal("");
    updateModified("");
  };

  const onApplyHunk = useCallback(
    (hunk: Hunk, direction: "toModified" | "toOriginal") => {
      if (direction === "toModified") updateModified(applyHunk(textModified, hunk, direction));
      else updateOriginal(applyHunk(textOriginal, hunk, direction));
    },
    [textOriginal, textModified, updateOriginal, updateModified],
  );

  const copyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId ?? "");
      toast.success("ID de la sala copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  const roomLogout = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      socketDiff.emit("removeRoom", { roomId });
    },
    [roomId],
  );

  if (!room || error) {
    return <LoadingScreen message={error ?? "Cargando la sala…"} />;
  }

  const anyJson = isJson(textOriginal) || isJson(textModified);
  const users = room.users ?? [];

  return (
    <div className="min-h-screen bg-crema text-tinta">
      <AppHeader active="diff" />

      {/* Encabezado de la sala */}
      <section className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-6 px-[clamp(16px,2.2vw,32px)] pb-6 pt-10">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="meta flex flex-wrap gap-4 text-gris-oscuro">
            <span>[ Sala · {roomId} ]</span>
            <span className="text-bosque">● {String(users.length).padStart(2, "0")} en la sala</span>
          </div>
          <h1 className="m-0 break-words font-display text-[clamp(44px,6vw,88px)] font-black uppercase leading-[0.88] tracking-[-0.02em]">
            {room.name || "Herramienta Diff"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex" title={users.map((u) => u.username).join(", ")}>
            {users.slice(0, 5).map((u, i) => (
              <span
                key={u.id}
                aria-hidden="true"
                className={`flex size-9 items-center justify-center rounded-full border-2 border-crema text-xs font-extrabold ${
                  i % 2 === 0 ? "bg-lima" : "bg-ambar"
                } ${i > 0 ? "-ml-2.5" : ""}`}
              >
                {getInitials(u.username)}
              </span>
            ))}
            <span className="sr-only">{users.map((u) => u.username).join(", ")}</span>
          </span>
          <Button variant="outline" className="font-mono text-xs font-normal" onClick={copyRoomId}>
            <Copy className="size-3.5" />
            Copiar ID
          </Button>
          {isOwner && (
            <Button variant="destructive" className="font-mono text-xs font-normal" onClick={roomLogout}>
              Cerrar sala
            </Button>
          )}
        </div>
      </section>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-6 px-[clamp(16px,2.2vw,32px)] pb-16">
        {/* Editores */}
        <div className="border border-tinta bg-papel">
          <div className="grid grid-cols-1 gap-px bg-tinta md:grid-cols-2">
            <DiffEditor
              label="Original"
              tone="original"
              value={textOriginal}
              onChange={updateOriginal}
              placeholder="Texto original..."
            />
            <DiffEditor
              label="Modificado"
              tone="modified"
              value={textModified}
              onChange={updateModified}
              placeholder="Texto modificado..."
            />
          </div>

          {/* Herramientas */}
          <div className="flex flex-wrap items-center gap-2 border-t border-tinta bg-kraft px-3.5 py-2.5">
            <Button variant="outline" size="sm" className="bg-crema font-mono font-normal" onClick={swap} title="Intercambiar original y modificado">
              <ArrowLeftRight /> Intercambiar
            </Button>
            <Button
              variant={anyJson ? "default" : "outline"}
              size="sm"
              className={`font-mono font-normal ${anyJson ? "" : "bg-crema"}`}
              onClick={formatBothJson}
              title="Formatear ambos lados como JSON"
            >
              <Braces /> Formatear JSON
            </Button>
            <label className="meta inline-flex cursor-pointer select-none items-center gap-1.5 text-[11px]">
              <input
                type="checkbox"
                className="size-4 accent-bosque"
                checked={jsonPrefs.sortKeys}
                onChange={(e) => setJsonPrefs({ sortKeys: e.target.checked })}
              />
              Ordenar claves
            </label>
            <Button variant="outline" size="sm" className="bg-crema font-mono font-normal" onClick={() => transformBoth(sortLines)} title="Ordenar líneas alfabéticamente en ambos lados">
              <ListOrdered /> Ordenar líneas
            </Button>
            <Button variant="outline" size="sm" className="bg-crema font-mono font-normal" onClick={() => transformBoth(trimTrailing)} title="Quitar espacios al final de cada línea">
              <RemoveFormatting /> Quitar espacios finales
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              disabled={!textOriginal && !textModified}
              className="font-mono font-normal text-naranja-texto hover:bg-naranja/15"
            >
              <Eraser /> Vaciar todo
            </Button>
          </div>
        </div>

        {/* Resultado */}
        <div className="overflow-hidden border border-tinta bg-papel">
          <DiffResult original={textOriginal} modified={textModified} onApplyHunk={onApplyHunk} />
        </div>
      </main>
    </div>
  );
};

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/auth-context";
import { api, socketDiff } from "@/services/api";
import {
  ArrowLeftRight,
  Braces,
  Copy,
  Eraser,
  ListOrdered,
  LogOut,
  RemoveFormatting,
  Users,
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
    return (
      <div className="h-screen bg-gradient-to-br justify-center items-center flex from-blue-50 to-indigo-100 p-4">
        <p>{error ?? "Cargando..."}</p>
      </div>
    );
  }

  const anyJson = isJson(textOriginal) || isJson(textModified);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{room.name || "Herramienta Diff"}</h1>
            <button
              type="button"
              onClick={copyRoomId}
              className="mt-1 inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800"
              title="Copiar ID para compartir la sala"
            >
              Sala <span className="font-mono">{roomId}</span>
              <Copy className="w-3 h-3" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant="secondary"
              className="flex items-center gap-2"
              title={room.users?.map((u) => u.username).join(", ")}
            >
              <Users className="w-4 h-4" />
              {room.users?.length ?? 0} participantes
            </Badge>
            {isOwner && (
              <Button title="Cerrar sala" variant="ghost" onClick={roomLogout}>
                <LogOut className="w-4 h-4 text-red-700" />
              </Button>
            )}
          </div>
        </div>

        {/* Editores */}
        <Card className="mb-4 overflow-hidden py-0 gap-0">
          <CardContent className="p-0">
            <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-gray-200">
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
            <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-t border-gray-200 bg-gray-50/60">
              <Button variant="outline" size="sm" onClick={swap} title="Intercambiar original y modificado">
                <ArrowLeftRight /> Intercambiar
              </Button>
              <div className="inline-flex items-center gap-2">
                <Button
                  variant={anyJson ? "default" : "outline"}
                  size="sm"
                  onClick={formatBothJson}
                  title="Formatear ambos lados como JSON"
                >
                  <Braces /> Formatear JSON
                </Button>
                <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 accent-indigo-600"
                    checked={jsonPrefs.sortKeys}
                    onChange={(e) => setJsonPrefs({ sortKeys: e.target.checked })}
                  />
                  ordenar claves
                </label>
              </div>
              <Button variant="outline" size="sm" onClick={() => transformBoth(sortLines)} title="Ordenar líneas alfabéticamente en ambos lados">
                <ListOrdered /> Ordenar líneas
              </Button>
              <Button variant="outline" size="sm" onClick={() => transformBoth(trimTrailing)} title="Quitar espacios al final de cada línea">
                <RemoveFormatting /> Quitar espacios finales
              </Button>
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAll}
                disabled={!textOriginal && !textModified}
                className="text-red-700 hover:text-red-800 hover:bg-red-50"
              >
                <Eraser /> Limpiar todo
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Resultado */}
        <Card className="overflow-hidden py-0 gap-0">
          <CardContent className="p-0">
            <DiffResult original={textOriginal} modified={textModified} onApplyHunk={onApplyHunk} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

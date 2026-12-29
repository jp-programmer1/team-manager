import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/auth-context";
import { Button, Field, Sheet, toast } from "@/patio-ui/react";
import { api } from "@/services/api";

export type RoomKind = "poker" | "diff";
export type RoomMode = "create" | "join";

const copy = {
  poker: {
    create: "Crear sala",
    join: "Unirme a una sala",
    placeholder: "Sprint 48 · Frontend",
    hint: "Después elegís la iteración de GitLab y compartís el ID con el equipo.",
    path: "/room",
  },
  diff: {
    create: "Crear diff",
    join: "Unirme a un diff",
    placeholder: "Textos landing v2",
    hint: "Compartí el ID y todos editan el original y el modificado a la vez.",
    path: "/diff",
  },
} as const;

type RoomDialogProps = {
  /** Qué sala y para qué. null: cerrado. */
  target: { kind: RoomKind; mode: RoomMode } | null;
  onClose: () => void;
};

/** Crear una sala o entrar con el ID, para Planning Poker y para Diff. */
export const RoomDialog = ({ target, onClose }: RoomDialogProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const formId = useId();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  // Conserva el contenido mientras la hoja se cierra.
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);

  const kind = shown?.kind ?? "poker";
  const isCreate = shown?.mode !== "join";
  const isDiff = kind === "diff";
  const text = copy[kind];

  const close = () => {
    setValue("");
    onClose();
  };

  const submit = async () => {
    const failed = isCreate
      ? "No pudimos crear la sala"
      : "No encontramos esa sala. Revisá el ID y probá de nuevo.";
    if (!user) {
      toast(isCreate ? failed : "No pudimos unirte a la sala", { tone: "danger" });
      return;
    }
    setBusy(true);
    try {
      const res = isCreate
        ? await api.createRoom(value, { name: user.name, id: user.id }, isDiff)
        : await api.joinRoom(value.trim(), user.name, user.id, isDiff);
      if (!res.id) {
        toast(failed, { tone: "danger" });
        return;
      }
      navigate(`${text.path}/${res.id}`, {
        state: { roomName: isCreate ? value : "", userId: user.id, userName: user.name },
      });
    } catch (error) {
      console.error("Error al entrar a la sala:", error);
      toast("No pudimos conectarnos. Probá de nuevo en un momento.", { tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={target !== null}
      onClose={close}
      title={isCreate ? text.create : text.join}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} variant="primary" busy={busy}>
            {isCreate ? "Crear y entrar" : "Entrar"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) submit();
        }}
      >
        <Field
          label={isCreate ? "Nombre de la sala" : "ID de la sala"}
          hint={isCreate ? text.hint : "Te lo pasa quien creó la sala."}
        >
          {(field) => (
            <input
              {...field}
              className={isCreate ? "pui-input" : "pui-input tm-mono"}
              placeholder={isCreate ? text.placeholder : "Pegá el ID"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
              autoCapitalize={isCreate ? undefined : "off"}
              spellCheck={isCreate ? undefined : false}
              required
              data-autofocus
            />
          )}
        </Field>
      </form>
    </Sheet>
  );
};

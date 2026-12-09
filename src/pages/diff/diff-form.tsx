import React, { useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useAuth } from "@/context/auth-context";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
type DiffFormProps = {
  isOpen: boolean;
  onClose: () => void;
  mode: string;
};

export const DiffForm = ({ isOpen, onClose, mode }: DiffFormProps) => {
  const { user } = useAuth();

  const [roomName, setRoomName] = React.useState("");
  const [roomId, setRoomId] = React.useState("");
  const isCreate = mode === "create";

  const navigate = useNavigate();

  const onJoinRoom = useCallback(async () => {
    if (!user) {
      toast.error("No pudimos unirte a la sala");
      return;
    }
    const res = await api.joinRoom(roomId, user?.name, user?.id, true);
    if (!res.id) {
      toast.error("No encontramos esa sala. Revisá el ID y probá de nuevo.");
      return;
    }

    navigate(`/diff/${res.id}`, {
      state: {
        roomName,
        userId: user?.id,
        userName: user?.name,
      },
    });
  }, [roomId, user, roomName, navigate]);

  const onCreateRoom = useCallback(async () => {
    if (!user) {
      toast.error("No pudimos crear la sala");
      return;
    }

    const res = await api.createRoom(
      roomName,
      {
        name: user?.name,
        id: user?.id,
      },
      true,
    );
    if (!res.id) {
      toast.error("No pudimos crear la sala");
      return;
    }

    navigate(`/diff/${res.id}`, {
      state: {
        roomName,
        userId: user?.id,
        userName: user?.name,
      },
    });
  }, [roomName, user, navigate]);

  const onCloseForm = useCallback(() => {
    setRoomName("");
    setRoomId("");
    onClose();
  }, [onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onCloseForm}>
      <DialogContent eyebrow={isCreate ? "01 · Diff" : "02 · Unirse a Diff"}>
        <DialogHeader>
          <DialogTitle>
            {isCreate ? (
              <>
                Crear
                <br />
                diff
              </>
            ) : (
              <>
                Unirme
                <br />a un diff
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (isCreate) {
              onCreateRoom();
            } else {
              onJoinRoom();
            }
          }}
        >
          <div className="grid gap-2">
            <label htmlFor="diff-room-field" className="meta text-gris-oscuro">
              {isCreate ? "Nombre de la sala" : "ID de la sala"}
            </label>
            {isCreate ? (
              <Input
                id="diff-room-field"
                type="text"
                placeholder="Textos landing v2"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
            ) : (
              <Input
                id="diff-room-field"
                placeholder="[ xxxx-xx ]"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                required
                className="font-mono tracking-wider"
              />
            )}
          </div>

          {isCreate && (
            <DialogDescription className="bg-kraft px-3.5 py-3 font-mono text-xs uppercase leading-normal text-tinta">
              Compartí el ID y todos editan el original y el modificado a la vez.
            </DialogDescription>
          )}

          <Button type="submit" variant={isCreate ? "neon" : "default"} size="lg" className="h-[52px] w-full">
            {isCreate ? "Crear y entrar" : "Entrar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

import React, { useCallback } from "react";
import { Input } from "@/components/ui/input";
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
type PokerFormProps = {
  isOpen: boolean;
  onClose: () => void;
  mode: string;
};

export const PokerForm = ({ isOpen, onClose, mode }: PokerFormProps) => {
  const { user } = useAuth();

  const [roomName, setRoomName] = React.useState("");
  const [roomId, setRoomId] = React.useState("");
  const navigate = useNavigate();
  const isCreate = mode === "create";

  const onJoinRoom = useCallback(async () => {
    if (!user) {
      toast.error("No pudimos unirte a la sala");
      return;
    }
    const res = await api.joinRoom(roomId, user?.name, user?.id);
    if (!res.id) {
      toast.error("No encontramos esa sala. Revisá el ID y probá de nuevo.");
      return;
    }

    navigate(`/room/${res.id}`, {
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

    const res = await api.createRoom(roomName, {
      name: user?.name,
      id: user?.id,
    });
    if (!res.id) {
      toast.error("No pudimos crear la sala");
      return;
    }

    navigate(`/room/${res.id}`, {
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
      <DialogContent eyebrow={isCreate ? "01 · Planning Poker" : "02 · Unirse a Planning Poker"}>
        <DialogHeader>
          <DialogTitle>
            {isCreate ? (
              <>
                Crear
                <br />
                sala
              </>
            ) : (
              <>
                Unirme
                <br />a una sala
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
            <label htmlFor="poker-room-field" className="meta text-gris-oscuro">
              {isCreate ? "Nombre de la sala" : "ID de la sala"}
            </label>
            <Input
              id="poker-room-field"
              placeholder={isCreate ? "Sprint 48 · Frontend" : "[ xxxx-xx ]"}
              value={isCreate ? roomName : roomId}
              onChange={(e) => {
                if (isCreate) {
                  setRoomName(e.target.value);
                } else {
                  setRoomId(e.target.value);
                }
              }}
              required
              className={isCreate ? "" : "font-mono tracking-wider"}
            />
          </div>

          {isCreate && (
            <DialogDescription className="bg-kraft px-3.5 py-3 font-mono text-xs uppercase leading-normal text-tinta">
              Después elegís la iteración de GitLab y compartís el ID con el equipo.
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

import { useState, type ReactNode } from "react";
import { Copy, DoorClosed } from "lucide-react";
import { copyText } from "@/lib/copy";
import { getInitials, tintOf } from "@/lib/people";
import { Badge, Button, Confirm } from "@/patio-ui/react";

type RoomHeaderProps = {
  title: string;
  roomId: string;
  /** Sin esto no se muestran: en Planning Poker ya están en el panel. */
  users?: { id: number; username: string }[];
  isOwner: boolean;
  onCloseRoom: () => void;
  /** Datos propios de la herramienta, al lado del ID. */
  children?: ReactNode;
};

/** Encabezado de una sala: nombre, quiénes están, copiar el ID y cerrarla. */
export const RoomHeader = ({ title, roomId, users = [], isOwner, onCloseRoom, children }: RoomHeaderProps) => {
  const [confirming, setConfirming] = useState(false);
  const names = users.map((u) => u.username).join(", ");

  return (
    <header className="pui-pagehead">
      <div className="pui-pagehead__body">
        <h1 className="pui-title pui-title--screen wrap-anywhere">{title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone="ok" dot>
            En vivo
          </Badge>
          <Badge>
            Sala {roomId}
          </Badge>
          {children}
          {users.length > 0 && (
            <span className="flex items-center gap-2" title={names}>
              <span className="pui-avatars [&>*+*]:-ms-1!" aria-hidden="true">
                {users.slice(0, 5).map((u) => (
                  <span key={u.id} className="pui-avatar pui-avatar--sm" data-tint={tintOf(u.id)}>
                    {getInitials(u.username)}
                  </span>
                ))}
              </span>
              <span className="pui-text pui-text--sm pui-muted">
                {users.length} {users.length === 1 ? "persona" : "personas"}
                <span className="pui-sr">: {names}</span>
              </span>
            </span>
          )}
        </div>
      </div>
      <div className="pui-pagehead__actions">
        <Button variant="outline" onClick={() => copyText(roomId, "ID de la sala copiado")}>
          <Copy aria-hidden />
          Copiar ID
        </Button>
        {isOwner && (
          <Button variant="danger-soft" onClick={() => setConfirming(true)}>
            <DoorClosed aria-hidden />
            Cerrar sala
          </Button>
        )}
      </div>
      <Confirm
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          onCloseRoom();
        }}
        title="¿Cerrar la sala?"
        confirmLabel="Cerrar sala"
        danger
      >
        Se cierra para todas las personas que están adentro y no se puede volver a abrir.
      </Confirm>
    </header>
  );
};

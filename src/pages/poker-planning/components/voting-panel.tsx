import { Check, Clock, Eye, EyeOff, RotateCcw } from "lucide-react";
import { getInitials, tintOf } from "@/lib/people";
import { Badge, Button, Progress } from "@/patio-ui/react";
import type { User } from "@/types/user.type";

type VotingPanelProps = {
  users: User[];
  isOwner: boolean;
  revealed: boolean;
  onReveal: () => void;
  onReset: () => void;
};

/** Quién votó y los controles de la ronda. */
export const VotingPanel = ({ users, isOwner, revealed, onReveal, onReset }: VotingPanelProps) => {
  const voted = users.filter((u) => u.voted).length;

  return (
    <section aria-labelledby="participantes" className="pui-card grid gap-4">
      <div className="grid gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="participantes" className="pui-title pui-title--sm">
            Participantes
          </h2>
          <span className="pui-text pui-text--sm pui-muted pui-num" role="status">
            {voted} de {users.length} votaron
          </span>
        </div>
        <Progress value={users.length ? (voted / users.length) * 100 : 0} label="Votos de la ronda" thin />
      </div>

      <ul className="pui-list -mx-2 max-h-80 overflow-y-auto">
        {users.map((participant) => (
          <li key={participant.id} className="pui-row pui-row--dense px-2">
            <span className="pui-avatar pui-avatar--sm" data-tint={tintOf(participant.id)} aria-hidden="true">
              {getInitials(participant.username)}
            </span>
            <span className="pui-row__body">
              <span className="pui-truncate font-medium">{participant.username}</span>
            </span>
            {participant.voted ? (
              <Badge tone="ok">
                <Check aria-hidden />
                Votó
              </Badge>
            ) : (
              <Badge>
                <Clock aria-hidden />
                Esperando
              </Badge>
            )}
          </li>
        ))}
      </ul>

      {isOwner ? (
        <div className="grid gap-2.5">
          <Button variant={revealed ? "outline" : "primary"} size="lg" block onClick={onReveal}>
            {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {revealed ? "Ocultar votos" : "Revelar votos"}
          </Button>
          <Button variant={revealed ? "secondary" : "outline"} size="lg" block onClick={onReset}>
            <RotateCcw aria-hidden />
            Nueva ronda
          </Button>
        </div>
      ) : (
        <p className="pui-text pui-text--sm pui-subtle">Solo quien creó la sala revela los votos y cambia de ronda.</p>
      )}
    </section>
  );
};

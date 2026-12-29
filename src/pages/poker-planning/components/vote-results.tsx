import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleDashed } from "lucide-react";
import { Badge, Button, Field } from "@/patio-ui/react";

export type Votes = { data: string[]; sum: number };

type VoteResultsProps = {
  votes: Votes;
  people: number;
  mine: string | null;
  isOwner: boolean;
  issueIid?: number;
  /** Devuelve true si el peso quedó guardado. */
  onSave: (weight: number) => Promise<boolean>;
};

export const VoteResults = ({ votes, people, mine, isOwner, issueIid, onSave }: VoteResultsProps) => {
  const [weight, setWeight] = useState(String(votes.sum));
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const hasVotes = votes.data.length > 0;
  const consensus = hasVotes && votes.data.every((v) => v === votes.data[0]);
  const groups = [...new Set(votes.data)]
    .sort((a, b) => Number(a) - Number(b))
    .map((value) => ({ value, count: votes.data.filter((v) => v === value).length }));

  // En celular el botón de revelar queda más abajo que el resultado
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  return (
    <section ref={ref} aria-labelledby="resultado" className="pui-rise scroll-my-20">
      <div className="pui-section-head">
        <h2 id="resultado" className="pui-title">
          Resultado
        </h2>
        {hasVotes &&
          (consensus ? (
            <Badge tone="ok">
              <CircleCheck aria-hidden />
              Hay consenso
            </Badge>
          ) : (
            <Badge tone="warn">
              <CircleDashed aria-hidden />
              Sin consenso
            </Badge>
          ))}
      </div>
      <div className="pui-card pui-card--lg grid gap-x-10 gap-y-7 sm:grid-cols-[auto_minmax(0,1fr)] min-[48rem]:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div>
          <p className="pui-text pui-text--sm pui-muted">Promedio</p>
          <p className="m-0 text-[4rem] leading-none font-bold tracking-[-0.05em]">{votes.sum.toLocaleString("es-AR")}</p>
        </div>
        <div className="grid content-start gap-3">
          <p className="pui-text pui-text--sm pui-muted">
            {votes.data.length} {votes.data.length === 1 ? "voto" : "votos"} de {people}{" "}
            {people === 1 ? "persona" : "personas"}
          </p>
          {hasVotes ? (
            <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
              {groups.map(({ value, count }) => (
                <li key={value} className="tm-vote" data-mine={value === mine ? "" : undefined}>
                  <span className="tm-vote__card">{value}</span>
                  <span>
                    {count} {count === 1 ? "voto" : "votos"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pui-text">Todas las personas pasaron el turno.</p>
          )}
        </div>
        {isOwner && (
          <form
            className="border-t border-pui-line pt-6 sm:col-span-2 min-[48rem]:col-span-1 min-[48rem]:border-t-0 min-[48rem]:border-l min-[48rem]:pt-0 min-[48rem]:pl-8"
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving) return;
              setSaving(true);
              // Vacío o cero: se guarda el promedio
              const saved = await onSave(Number(weight) || votes.sum);
              if (!saved) setSaving(false);
            }}
          >
            <Field
              label={issueIid ? `Peso para #${issueIid}` : "Peso para la issue"}
              hint={
                issueIid
                  ? "GitLab acepta números enteros."
                  : "Elegí una issue de la lista para poder guardar el peso."
              }
            >
              {(field) => (
                <div className="flex flex-wrap gap-3">
                  <input
                    {...field}
                    type="number"
                    className="pui-input pui-input--num w-24 text-center font-semibold"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                  />
                  <Button type="submit" variant="primary" size="lg" disabled={!issueIid} busy={saving}>
                    Guardar en GitLab
                  </Button>
                </div>
              )}
            </Field>
          </form>
        )}
      </div>
    </section>
  );
};

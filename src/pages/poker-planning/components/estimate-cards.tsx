import { SkipForward } from "lucide-react";

const fibonacciCards = ["1", "2", "3", "5", "8", "13"];
/** Valor que el servidor entiende como "pasar el turno". */
export const PASS = "120";

type EstimateCardsProps = {
  selected: string | null;
  onSelect: (value: string) => void;
};

export const EstimateCards = ({ selected, onSelect }: EstimateCardsProps) => {
  const picked = !selected
    ? "Elegí una carta"
    : selected === PASS
      ? "Pasaste el turno"
      : `Elegiste ${selected}`;

  return (
    <section aria-labelledby="estimacion">
      <div className="pui-section-head">
        <h2 id="estimacion" className="pui-title">
          Tu estimación
        </h2>
        <span className="pui-text pui-text--sm pui-muted" role="status">
          {picked}
        </span>
      </div>
      <div className="tm-cards">
        {fibonacciCards.map((card) => (
          <button
            key={card}
            type="button"
            className="tm-card"
            aria-pressed={selected === card}
            aria-label={`${card} ${card === "1" ? "punto" : "puntos"}`}
            onClick={() => onSelect(card)}
          >
            <span className="tm-card__corner">{card}</span>
            <span className="tm-card__value">{card}</span>
            <span className="tm-card__corner">{card}</span>
          </button>
        ))}
        <button
          type="button"
          className="tm-card tm-card--pass"
          aria-pressed={selected === PASS}
          onClick={() => onSelect(PASS)}
        >
          <SkipForward aria-hidden />
          Pasar turno
        </button>
      </div>
    </section>
  );
};

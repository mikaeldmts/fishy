"use client";

export type BackpackFish = {
  id: number | string;
  fishName: string;
  size: number;
  color: string;
  caughtAt: string;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function when(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

export default function Backpack({
  coins,
  fish,
  caught,
  onClose,
}: {
  coins: number;
  fish: BackpackFish[];
  caught: number;
  onClose: () => void;
}) {
  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-backpack"
        role="dialog"
        aria-modal="true"
        aria-label="Mochila de pesca"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Mochila de pesca</h2>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-stats">
          <div className="hb-stat">
            <span>Moedas</span>
            <strong>🪙 {coins}</strong>
          </div>
          <div className="hb-stat">
            <span>Peixes pescados</span>
            <strong>🐟 {caught}</strong>
          </div>
          <div className="hb-stat">
            <span>No histórico</span>
            <strong>{fish.length}</strong>
          </div>
        </div>

        {fish.length === 0 ? (
          <p className="hb-empty">
            A mochila está vazia. Clique na água do lago, espere o bote e puxe a linha para guardar seu primeiro
            peixe.
          </p>
        ) : (
          <ul className="hb-fish-list">
            {fish.map((item) => (
              <li key={item.id} className="hb-fish">
                <span className="hb-fish-dot" style={{ background: item.color }} aria-hidden />
                <span className="hb-fish-name">{item.fishName}</span>
                <span className="hb-fish-size">{item.size} cm</span>
                <span className="hb-fish-date">{when(item.caughtAt)}</span>
              </li>
            ))}
          </ul>
        )}

        <footer className="hb-modal-foot">
          <span className="hb-muted">Tudo salvo no banco Neon.</span>
          <div className="hb-foot-actions">
            <button type="button" className="hb-btn hb-btn-primary" onClick={onClose}>
              Fechar
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

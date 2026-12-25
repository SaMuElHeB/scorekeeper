import { useStored } from './storage';
import { BarbuApp } from './barbu/BarbuApp';
import { TarotApp } from './tarot/TarotApp';
import { YamsApp } from './yams/YamsApp';

type Jeu = 'barbu' | 'tarot' | 'yams';

const JEUX: { id: Jeu; nom: string; emoji: string; desc: string; key: string }[] = [
  { id: 'barbu', nom: 'Barbu', emoji: '🧔', desc: '3 à 6 joueurs · 32 ou 52 cartes', key: 'barbu2.game' },
  { id: 'tarot', nom: 'Tarot', emoji: '🃏', desc: '3 à 5 joueurs · règle officielle', key: 'tarot.game' },
  { id: 'yams', nom: 'Yams', emoji: '🎲', desc: '1 à 6 joueurs · 5 dés', key: 'yams.game' },
];

/** Y a-t-il une partie en cours pour ce jeu ? (lecture directe, sans garder d'état) */
function hasGame(key: string): boolean {
  try {
    const raw = localStorage.getItem(key);
    return !!raw && raw !== 'null';
  } catch {
    return false;
  }
}

export default function App() {
  const [jeu, setJeu] = useStored<Jeu | null>('app.jeu', null);
  // Joueurs enregistrés, communs à tous les jeux (même clé qu'avant pour garder les noms).
  const [known, setKnown] = useStored<string[]>('barbu2.players', []);

  const open = (j: Jeu | null) => { setJeu(j); window.scrollTo(0, 0); };
  const props = { known, setKnown, onExit: () => open(null) };

  if (jeu === 'barbu') return <BarbuApp {...props} />;
  if (jeu === 'tarot') return <TarotApp {...props} />;
  if (jeu === 'yams') return <YamsApp {...props} />;

  return (
    <main className="page home">
      <div className="hero">
        <div className="logo" aria-hidden>♠️</div>
        <h1>Scorekeeper</h1>
        <p>Le compteur de points pour vos parties</p>
      </div>

      <div className="game-list">
        {JEUX.map((j) => (
          <button key={j.id} className="card game-card" onClick={() => open(j.id)}>
            <span className="game-emoji" aria-hidden>{j.emoji}</span>
            <span className="game-text">
              <b>{j.nom}</b>
              <small>{j.desc}</small>
            </span>
            {hasGame(j.key) && <span className="badge">En cours</span>}
            <span className="chevron" aria-hidden>›</span>
          </button>
        ))}
      </div>
    </main>
  );
}

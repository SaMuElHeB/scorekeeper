import type { ReactNode } from 'react';
import { fmt, TopBar } from './ui';

export interface ArchiveItem { id: string; createdAt: number; players: number; winner: string; score: number }

/** Accueil d'un jeu : partie en cours, nouvelle partie, dernières parties. */
export function GameHome({ title, emoji, subtitle, onBack, current, onResume, onNew, extra, archive, onClearArchive }: {
  title: string;
  emoji: string;
  subtitle: string;
  onBack: () => void;
  /** Partie en cours : une ligne d'état + les scores. */
  current: { label: string; scores: { name: string; score: number }[] } | null;
  onResume: () => void;
  onNew: () => void;
  extra?: ReactNode;
  archive: ArchiveItem[];
  onClearArchive: () => void;
}) {
  return (
    <>
      <TopBar title="" onBack={onBack} />
      <main className="page home">
        <div className="hero small">
          <div className="logo" aria-hidden>{emoji}</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        {current && (
          <button className="card current-game" onClick={onResume}>
            <span className="label">{current.label}</span>
            <span className="players">
              {current.scores.map((s, i) => <span key={i}>{s.name} <b>{fmt(s.score)}</b></span>)}
            </span>
            <span className="cta">Reprendre ›</span>
          </button>
        )}

        <button className="btn primary big" onClick={() => {
          if (current && !confirm('Une partie est en cours. En commencer une nouvelle ? (l’actuelle sera archivée)')) return;
          onNew();
        }}>Nouvelle partie</button>
        {extra}

        {archive.length > 0 && (
          <section className="card">
            <h2>Dernières parties</h2>
            <ul className="archive">
              {archive.map((g) => (
                <li key={g.id}>
                  <span>{new Date(g.createdAt).toLocaleDateString('fr-FR')} · {g.players} joueurs</span>
                  <span>🏆 {g.winner} <b>{fmt(g.score)}</b></span>
                </li>
              ))}
            </ul>
            <button className="btn ghost small" onClick={() => confirm('Effacer l’historique ?') && onClearArchive()}>Effacer</button>
          </section>
        )}
      </main>
    </>
  );
}

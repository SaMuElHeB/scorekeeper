import { useState } from 'react';
import { fmt, Segmented, Stepper, toneHigh, TopBar } from '../components/ui';
import {
  CONTRATS, POIGNEE_ATOUTS, scoreDonne, validateDonne,
  type Camp, type Chelem, type Poignee, type TarotDonne, type TarotGame,
} from './tarot';

export function TarotEntry({ game, initial, numero, onCancel, onSave, onDelete }: {
  game: TarotGame; initial: TarotDonne; numero: number;
  onCancel: () => void; onSave: (d: TarotDonne) => void; onDelete?: () => void;
}) {
  const [d, setD] = useState<TarotDonne>(initial);
  const n = game.players.length;
  const set = (patch: Partial<TarotDonne>) => setD({ ...d, ...patch });
  const res = scoreDonne(d, n);
  const error = validateDonne(d, n);
  const atouts = POIGNEE_ATOUTS[n] ?? POIGNEE_ATOUTS[4];
  const defense = Math.round((91 - d.points) * 2) / 2;

  return (
    <>
      <TopBar title={`Donne n° ${numero}`} onBack={onCancel} />
      <main className="page">
        <section className="card">
          <h2>Preneur</h2>
          <div className="chips">
            {game.players.map((p, i) => (
              <button key={i} className={`chip ${d.preneur === i ? 'on' : ''}`}
                onClick={() => set({ preneur: i, appele: d.appele === d.preneur ? i : d.appele })}>{p}</button>
            ))}
          </div>
        </section>

        {n === 5 && (
          <section className="card">
            <h2>Joueur appelé</h2>
            <div className="chips">
              {game.players.map((p, i) => (
                <button key={i} className={`chip ${d.appele === i ? 'on' : ''}`} onClick={() => set({ appele: i })}>
                  {i === d.preneur ? `${p} (seul)` : p}
                </button>
              ))}
            </div>
            <p className="hint">Si le preneur a appelé un roi qu'il avait, touchez son nom : il joue seul contre 4.</p>
          </section>
        )}

        <section className="card">
          <h2>Contrat</h2>
          <div className="grid-2">
            {CONTRATS.map((c) => (
              <button key={c.value} className={`chip block ${d.contrat === c.value ? 'on' : ''}`}
                onClick={() => set({ contrat: c.value })}>
                {c.label} <small>×{c.mult}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Bouts de l'attaque</h2>
          <Segmented options={[0, 1, 2, 3].map((b) => ({ value: b, label: String(b) }))}
            value={d.bouts} onChange={(b) => set({ bouts: b as TarotDonne['bouts'] })} />
          <p className="hint">Il faut {res.aFaire} points avec {d.bouts} bout{d.bouts > 1 ? 's' : ''}.</p>
        </section>

        <section className="card">
          <h2>Points de l'attaque</h2>
          <div className="row between">
            <span className="hint flat">Défense : {String(defense).replace('.', ',')}</span>
            <Stepper value={d.points} max={91} onChange={(v) => set({ points: v })} />
          </div>
          <div className="row quick">
            {[-10, -5, -0.5, 0.5, 5, 10].map((s) => (
              <button key={s} className="chip"
                onClick={() => set({ points: Math.min(91, Math.max(0, d.points + s)) })}>
                {s > 0 ? '+' : '−'}{String(Math.abs(s)).replace('.', ',')}
              </button>
            ))}
          </div>
          {d.preneur >= 0 && (
            <p className={`verdict ${res.reussi ? 'pos' : 'neg'}`}>
              {res.reussi ? `Fait de ${res.ecart}` : `Chuté de ${res.ecart}`}
            </p>
          )}
        </section>

        <section className="card">
          <h2>Petit au bout</h2>
          <Segmented<Camp> value={d.petitAuBout} onChange={(v) => set({ petitAuBout: v })}
            options={[{ value: 'aucun', label: 'Non' }, { value: 'attaque', label: 'Attaque' }, { value: 'defense', label: 'Défense' }]} />
        </section>

        <section className="card">
          <h2>Poignée</h2>
          <Segmented<Poignee> value={d.poignee} onChange={(v) => set({ poignee: v })}
            options={[
              { value: 'aucune', label: 'Aucune' },
              { value: 'simple', label: `Simple` },
              { value: 'double', label: `Double` },
              { value: 'triple', label: `Triple` },
            ]} />
          <p className="hint">
            Simple {atouts[0]} atouts (20) · double {atouts[1]} (30) · triple {atouts[2]} (40).
            La prime va au camp qui gagne la donne.
          </p>
        </section>

        <section className="card">
          <h2>Chelem</h2>
          <div className="grid-2">
            {([
              ['aucun', 'Aucun'],
              ['annonceReussi', 'Annoncé, réussi (+400)'],
              ['nonAnnonceReussi', 'Non annoncé, réussi (+200)'],
              ['annonceChute', 'Annoncé, chuté (−200)'],
            ] as [Chelem, string][]).map(([v, l]) => (
              <button key={v} className={`chip block ${d.chelem === v ? 'on' : ''}`} onClick={() => set({ chelem: v })}>{l}</button>
            ))}
          </div>
        </section>

        <section className="card preview">
          <h2>Points de la donne</h2>
          <div className="preview-grid">
            {game.players.map((p, i) => (
              <div key={i}><span>{p}</span><b className={toneHigh(res.scores[i])}>{fmt(res.scores[i])}</b></div>
            ))}
          </div>
        </section>

        {error && <ul className="errors"><li>{error}</li></ul>}
        <button className="btn primary big" disabled={!!error} onClick={() => onSave(d)}>Valider</button>
        {onDelete && <button className="btn danger" onClick={onDelete}>Supprimer cette donne</button>}
      </main>
    </>
  );
}

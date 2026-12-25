import { useState } from 'react';
import { uid } from '../utils';
import { useStored } from '../storage';
import { GameHome } from '../components/GameHome';
import { Setup, type SetupResult } from '../components/Setup';
import { fmt, placeLabel, placesHigh, toneHigh, TopBar } from '../components/ui';
import { contratLabel, emptyDonne, scoreDonne, tarotTotals, type TarotDonne, type TarotGame } from './tarot';
import { TarotEntry } from './TarotEntry';

type Screen = { name: 'home' } | { name: 'setup' } | { name: 'sheet' } | { name: 'donne'; id: string | null };

export function TarotApp({ known, setKnown, onExit }: {
  known: string[]; setKnown: (k: string[]) => void; onExit: () => void;
}) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [game, setGame] = useStored<TarotGame | null>('tarot.game', null);
  const [archive, setArchive] = useStored<TarotGame[]>('tarot.archive', []);
  const [last, setLast] = useStored<SetupResult>('tarot.last', { players: [], deck: 32 });

  const go = (s: Screen) => { setScreen(s); window.scrollTo(0, 0); };
  const archiveCurrent = () => {
    if (game && game.donnes.length) setArchive((a) => [game, ...a].slice(0, 30));
  };

  if (screen.name === 'setup') {
    return <Setup known={known} setKnown={setKnown} last={last} minPlayers={3} maxPlayers={5}
      hint={(n) => (n === 5 ? 'À 5 joueurs, le preneur appelle un roi.' : null)}
      onBack={() => go({ name: 'home' })}
      onStart={(s) => {
        archiveCurrent();
        setLast(s);
        setGame({ id: uid(), createdAt: Date.now(), players: s.players, donnes: [] });
        go({ name: 'sheet' });
      }} />;
  }

  if (screen.name === 'donne' && game) {
    const existing = screen.id ? game.donnes.find((d) => d.id === screen.id) : undefined;
    const index = existing ? game.donnes.indexOf(existing) : game.donnes.length;
    return <TarotEntry key={screen.id ?? 'new'} game={game} numero={index + 1}
      initial={existing ?? emptyDonne(uid())}
      onCancel={() => go({ name: 'sheet' })}
      onSave={(d) => {
        setGame({ ...game, donnes: existing ? game.donnes.map((x) => (x.id === d.id ? d : x)) : [...game.donnes, d] });
        go({ name: 'sheet' });
      }}
      onDelete={existing ? () => {
        if (!confirm('Supprimer cette donne ?')) return;
        setGame({ ...game, donnes: game.donnes.filter((x) => x.id !== existing.id) });
        go({ name: 'sheet' });
      } : undefined} />;
  }

  if (screen.name === 'sheet' && game) {
    return <TarotSheet game={game} onBack={() => go({ name: 'home' })}
      onNew={() => go({ name: 'donne', id: null })}
      onEdit={(d) => go({ name: 'donne', id: d.id })}
      onFinish={() => { archiveCurrent(); setGame(null); go({ name: 'home' }); }} />;
  }

  const t = game ? tarotTotals(game) : [];
  return (
    <GameHome title="Tarot" emoji="🃏" subtitle="De 3 à 5 joueurs · règle officielle" onBack={onExit}
      current={game ? {
        label: `Partie en cours · ${game.donnes.length} donne${game.donnes.length > 1 ? 's' : ''}`,
        scores: game.players.map((name, i) => ({ name, score: t[i] })),
      } : null}
      onResume={() => go({ name: 'sheet' })}
      onNew={() => go({ name: 'setup' })}
      archive={archive.map((g) => {
        const tt = tarotTotals(g);
        const best = tt.indexOf(Math.max(...tt));
        return { id: g.id, createdAt: g.createdAt, players: g.players.length, winner: g.players[best], score: tt[best] };
      })}
      onClearArchive={() => setArchive([])} />
  );
}

function TarotSheet({ game, onBack, onNew, onEdit, onFinish }: {
  game: TarotGame; onBack: () => void; onNew: () => void; onEdit: (d: TarotDonne) => void; onFinish: () => void;
}) {
  const n = game.players.length;
  const t = tarotTotals(game);
  const place = placesHigh(t);
  const best = Math.max(...t);
  const played = game.donnes.length;
  const donneur = game.players[played % n];

  return (
    <>
      <TopBar title={`Tarot · ${n} joueurs`} onBack={onBack} />
      <main className="page">
        <section className="card totals">
          <div className="totals-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
            {game.players.map((p, i) => (
              <div key={i} className={played > 0 && t[i] === best ? 'lead' : ''}>
                {played > 0 && <span className="place-badge">{placeLabel(place[i])}</span>}
                <span className="who">{p}</span>
                <b className={toneHigh(t[i])}>{fmt(t[i])}</b>
              </div>
            ))}
          </div>
          <p className="hint center">{played} donne{played > 1 ? 's' : ''} · le plus de points gagne</p>
        </section>

        <button className="btn primary big" onClick={onNew}>
          Saisir une donne <small>· {donneur} donne</small>
        </button>

        {played > 0 && (
          <section className="card sheet-card">
            <table className="sheet">
              <thead>
                <tr>
                  <th />
                  {game.players.map((p, i) => <th key={i}><span>{p}</span></th>)}
                </tr>
              </thead>
              <tbody>
                {[...game.donnes].reverse().map((d, k) => {
                  const r = scoreDonne(d, n);
                  return (
                    <tr key={d.id} onClick={() => onEdit(d)}>
                      <th>
                        <span className="emoji num">{played - k}</span>
                        <span className="label">
                          {game.players[d.preneur]}
                          <small className={`sub ${r.reussi ? 'pos' : 'neg'}`}>
                            {contratLabel(d.contrat)} · {r.reussi ? 'faite' : 'chutée'}
                          </small>
                        </span>
                      </th>
                      {r.scores.map((v, i) => <td key={i} className={toneHigh(v)}>{fmt(v)}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {played > 0 && (
          <button className="btn ghost big" onClick={() => confirm('Terminer la partie ?') && onFinish()}>
            Terminer la partie
          </button>
        )}
      </main>
    </>
  );
}

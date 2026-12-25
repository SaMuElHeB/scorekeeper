import { useState } from 'react';
import { uid } from '../utils';
import { useStored } from '../storage';
import { GameHome } from '../components/GameHome';
import { Setup, type SetupResult } from '../components/Setup';
import { fmt, placeLabel, placesHigh, TopBar } from '../components/ui';
import {
  BONUS_POINTS, BONUS_SEUIL, cell, choices, filledCount, isYamsOver, LINES, LOWER, playerTotals, setCell, UPPER,
  yamsTotals, type YamsGame, type YamsLine,
} from './yams';

type Screen = { name: 'home' } | { name: 'setup' } | { name: 'sheet' };

export function YamsApp({ known, setKnown, onExit }: {
  known: string[]; setKnown: (k: string[]) => void; onExit: () => void;
}) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [game, setGame] = useStored<YamsGame | null>('yams.game', null);
  const [archive, setArchive] = useStored<YamsGame[]>('yams.archive', []);
  const [last, setLast] = useStored<SetupResult>('yams.last', { players: [], deck: 32 });

  const go = (s: Screen) => { setScreen(s); window.scrollTo(0, 0); };
  const archiveCurrent = () => {
    if (game && filledCount(game) > 0) setArchive((a) => [game, ...a].slice(0, 30));
  };

  if (screen.name === 'setup') {
    return <Setup known={known} setKnown={setKnown} last={last} minPlayers={1} maxPlayers={6}
      onBack={() => go({ name: 'home' })}
      onStart={(s) => {
        archiveCurrent();
        setLast(s);
        setGame({ id: uid(), createdAt: Date.now(), players: s.players, cells: {} });
        go({ name: 'sheet' });
      }} />;
  }

  if (screen.name === 'sheet' && game) {
    return <YamsSheet game={game} onChange={setGame} onBack={() => go({ name: 'home' })}
      onFinish={() => { archiveCurrent(); setGame(null); go({ name: 'home' }); }} />;
  }

  const t = game ? yamsTotals(game) : [];
  const total = game ? LINES.length * game.players.length : 0;
  return (
    <GameHome title="Yams" emoji="🎲" subtitle="Le plus de points gagne" onBack={onExit}
      current={game ? {
        label: `Partie en cours · ${filledCount(game)}/${total} cases`,
        scores: game.players.map((name, i) => ({ name, score: t[i] })),
      } : null}
      onResume={() => go({ name: 'sheet' })}
      onNew={() => go({ name: 'setup' })}
      archive={archive.map((g) => {
        const tt = yamsTotals(g);
        const best = tt.indexOf(Math.max(...tt));
        return { id: g.id, createdAt: g.createdAt, players: g.players.length, winner: g.players[best], score: tt[best] };
      })}
      onClearArchive={() => setArchive([])} />
  );
}

function YamsSheet({ game, onChange, onBack, onFinish }: {
  game: YamsGame; onChange: (g: YamsGame) => void; onBack: () => void; onFinish: () => void;
}) {
  const [picking, setPicking] = useState<{ line: YamsLine; player: number } | null>(null);
  const n = game.players.length;
  const totals = game.players.map((_, p) => playerTotals(game, p));
  const t = totals.map((x) => x.total);
  const place = placesHigh(t);
  const best = Math.max(...t);
  const over = isYamsOver(game);
  const started = filledCount(game) > 0;
  const winners = game.players.filter((_, i) => t[i] === best);

  const row = (l: YamsLine) => (
    <tr key={l.id}>
      <th><span className="label">{l.label}</span></th>
      {game.players.map((_, p) => {
        const v = cell(game, l.id, p);
        return (
          <td key={p} className={`yams-cell ${v === null ? 'empty' : v === 0 ? 'crossed' : ''}`}
            onClick={() => setPicking({ line: l, player: p })}>
            {v === null ? '' : v === 0 ? '✕' : v}
          </td>
        );
      })}
    </tr>
  );

  return (
    <>
      <TopBar title={n === 1 ? 'Yams' : `Yams · ${n} joueurs`} onBack={onBack} />
      <main className="page">
        <section className="card totals">
          {over && n > 1 && <p className="winner">🏆 {winners.join(' et ')} {winners.length > 1 ? 'gagnent' : 'gagne'} !</p>}
          <div className="totals-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
            {game.players.map((p, i) => (
              <div key={i} className={started && n > 1 && t[i] === best ? 'lead' : ''}>
                {started && n > 1 && <span className="place-badge">{placeLabel(place[i])}</span>}
                <span className="who">{p}</span>
                <b>{fmt(t[i])}</b>
              </div>
            ))}
          </div>
          <p className="hint center">{filledCount(game)} / {LINES.length * n} cases · touchez une case pour la remplir</p>
        </section>

        <section className="card sheet-card">
          <table className="sheet yams">
            <thead>
              <tr><th />{game.players.map((p, i) => <th key={i}><span>{p}</span></th>)}</tr>
            </thead>
            <tbody>
              {UPPER.map(row)}
              <tr className="subtotal">
                <th><span className="label">Total haut</span></th>
                {totals.map((x, p) => <td key={p}>{x.haut}</td>)}
              </tr>
              <tr className="subtotal">
                <th><span className="label">Bonus <small className="sub">≥ {BONUS_SEUIL} : +{BONUS_POINTS}</small></span></th>
                {totals.map((x, p) => (
                  <td key={p} className={x.bonus ? 'pos' : ''}>
                    {x.bonus ? `+${x.bonus}` : <small className="sub">{x.haut - BONUS_SEUIL}</small>}
                  </td>
                ))}
              </tr>
              {LOWER.map(row)}
              <tr className="grandtotal">
                <th><span className="label">Total</span></th>
                {t.map((v, p) => <td key={p}>{v}</td>)}
              </tr>
            </tbody>
          </table>
        </section>

        <button className={`btn big ${over ? 'primary' : 'ghost'}`}
          onClick={() => (over || confirm('Terminer la partie maintenant ?')) && onFinish()}>
          Terminer la partie
        </button>
      </main>

      {picking && (
        <CellPicker line={picking.line} player={game.players[picking.player]}
          value={cell(game, picking.line.id, picking.player)}
          onClose={() => setPicking(null)}
          onPick={(v) => { onChange(setCell(game, picking.line.id, picking.player, v)); setPicking(null); }} />
      )}
    </>
  );
}

function CellPicker({ line, player, value, onPick, onClose }: {
  line: YamsLine; player: string; value: number | null; onPick: (v: number | null) => void; onClose: () => void;
}) {
  const options = choices(line).filter((v) => v > 0);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={line.label}>
        <div className="panel-head">
          <div>
            <h2>{line.label} · {player}</h2>
            {line.hint && <p className="hint flat">{line.hint}</p>}
          </div>
          <button className="icon-btn subtle" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        {line.kind === 'fixed' ? (
          <button className={`btn primary big full ${value === line.points ? 'chosen' : ''}`}
            onClick={() => onPick(line.points!)}>Réussi · {line.points} points</button>
        ) : (
          <div className={`pick-grid ${line.kind === 'sum' ? 'dense' : ''}`}>
            {options.map((v) => (
              <button key={v} className={`chip block ${value === v ? 'on' : ''}`} onClick={() => onPick(v)}>
                {line.kind === 'face' ? <>{v}<small> · {v / line.face!} dé{v / line.face! > 1 ? 's' : ''}</small></> : v}
              </button>
            ))}
          </div>
        )}
        <div className="row panel-actions">
          <button className={`btn ghost grow ${value === 0 ? 'chosen' : ''}`} onClick={() => onPick(0)}>Barrer (0)</button>
          {value !== null && <button className="btn ghost grow" onClick={() => onPick(null)}>Vider la case</button>}
        </div>
      </div>
    </div>
  );
}

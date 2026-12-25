import { useState } from 'react';
import type { Game, RuleSet } from './types';
import { DEFAULT_RULES } from './rules';
import { uid } from '../utils';
import { findContract, isOver, totals } from './scoring';
import { useStored } from '../storage';
import { Setup, type SetupResult } from '../components/Setup';
import { Sheet } from './Sheet';
import { LineEntry } from './LineEntry';
import { Settings } from './Settings';
import { GameHome } from '../components/GameHome';

type Screen =
  | { name: 'home' }
  | { name: 'setup' }
  | { name: 'sheet' }
  | { name: 'line'; id: string }
  | { name: 'settings'; from: 'home' | 'sheet' };

/** Le Barbu (mêmes clés de stockage qu'avant : les parties en cours sont conservées). */
export function BarbuApp({ known, setKnown, onExit }: {
  known: string[]; setKnown: (k: string[]) => void; onExit: () => void;
}) {
  const [screen, setScreen] = useState<Screen>(() => ({ name: 'home' }));
  const [game, setGame] = useStored<Game | null>('barbu2.game', null);
  const [archive, setArchive] = useStored<Game[]>('barbu2.archive', []);
  const [rules, setRules] = useStored<RuleSet>('barbu3.rules', DEFAULT_RULES);
  const [last, setLast] = useStored<SetupResult>('barbu2.last', { players: [], deck: 32 });

  const go = (s: Screen) => { setScreen(s); window.scrollTo(0, 0); };

  const archiveCurrent = () => {
    if (game && Object.keys(game.results).length) setArchive((a) => [game, ...a].slice(0, 30));
  };

  if (screen.name === 'setup') {
    return <Setup known={known} setKnown={setKnown} last={last} withDeck minPlayers={3} maxPlayers={6}
      onBack={() => go({ name: 'home' })}
      onStart={(s) => {
        archiveCurrent();
        setLast(s);
        setGame({ id: uid(), createdAt: Date.now(), players: s.players, deck: s.deck,
          rules: structuredClone(rules), results: {} });
        go({ name: 'sheet' });
      }} />;
  }

  if (screen.name === 'sheet' && game) {
    return <Sheet game={game} onBack={() => go({ name: 'home' })} onOpenLine={(id) => go({ name: 'line', id })}
      onOpenRules={() => go({ name: 'settings', from: 'sheet' })}
      onFinish={() => { archiveCurrent(); setGame(null); go({ name: 'home' }); }} />;
  }

  if (screen.name === 'line' && game) {
    const contract = findContract(game.rules, screen.id);
    if (contract) {
      const { [contract.id]: _, ...rest } = game.results;
      return <LineEntry key={contract.id} game={game} contract={contract} onCancel={() => go({ name: 'sheet' })}
        onSave={(r) => { setGame({ ...game, results: { ...game.results, [contract.id]: r } }); go({ name: 'sheet' }); }}
        onClear={game.results[contract.id] ? () => {
          if (!confirm('Effacer les points de cette manche ?')) return;
          setGame({ ...game, results: rest });
          go({ name: 'sheet' });
        } : undefined} />;
    }
  }

  if (screen.name === 'settings') {
    const inGame = screen.from === 'sheet' && !!game;
    const back = () => go(inGame ? { name: 'sheet' } : { name: 'home' });
    return <Settings rules={inGame ? game.rules : rules} inGame={inGame} onBack={back}
      onSave={(r, keepForNext) => {
        if (inGame) setGame({ ...game, rules: r });
        if (keepForNext) setRules(r);
        back();
      }} />;
  }

  const t = game ? totals(game) : [];
  const played = game ? Object.keys(game.results).length : 0;
  return (
    <GameHome title="Barbu" emoji="🧔" subtitle="Le moins de points gagne" onBack={onExit}
      current={game ? {
        label: `Partie en cours · ${isOver(game) ? 'terminée' : `${played}/${game.rules.contracts.length} manches`}`,
        scores: game.players.map((name, i) => ({ name, score: t[i] })),
      } : null}
      onResume={() => go({ name: 'sheet' })}
      onNew={() => go({ name: 'setup' })}
      extra={<button className="btn ghost big" onClick={() => go({ name: 'settings', from: 'home' })}>Barème des points</button>}
      archive={archive.map((g) => {
        const tt = totals(g);
        const best = tt.indexOf(Math.min(...tt));
        return { id: g.id, createdAt: g.createdAt, players: g.players.length, winner: g.players[best], score: tt[best] };
      })}
      onClearArchive={() => setArchive([])} />
  );
}

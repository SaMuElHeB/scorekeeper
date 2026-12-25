import { describe, expect, it } from 'vitest';
import { choices, isYamsOver, LINES, playerTotals, setCell, UPPER, type YamsGame } from './yams';

const game = (): YamsGame => ({ id: 'g', createdAt: 0, players: ['A', 'B'], cells: {} });

describe('yams', () => {
  it('valeurs possibles', () => {
    expect(choices(UPPER[2])).toEqual([0, 3, 6, 9, 12, 15]);
    expect(choices(LINES.find((l) => l.id === 'full')!)).toEqual([0, 25]);
  });
  it('bonus de 35 à partir de 63 en haut', () => {
    let g = game();
    [3, 6, 9, 12, 15, 18].forEach((v, k) => { g = setCell(g, UPPER[k].id, 0, v); }); // 63
    expect(playerTotals(g, 0)).toEqual({ haut: 63, bonus: 35, bas: 0, total: 98 });
    g = setCell(g, 'f6', 0, 12); // 57
    expect(playerTotals(g, 0).bonus).toBe(0);
  });
  it('plus, moins et figures', () => {
    let g = game();
    g = setCell(g, 'plus', 1, 27);
    g = setCell(g, 'moins', 1, 8);
    g = setCell(g, 'yams', 1, 50);
    expect(playerTotals(g, 1).total).toBe(85);
  });
  it('fin de partie quand toutes les cases sont remplies', () => {
    let g = game();
    for (const l of LINES) for (const p of [0, 1]) g = setCell(g, l.id, p, 0);
    expect(isYamsOver(g)).toBe(true);
  });
});

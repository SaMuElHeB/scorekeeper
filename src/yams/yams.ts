/** Yams : chaque joueur remplit une grille, le plus de points gagne. */

export type YamsKind = 'face' | 'sum' | 'fixed';

export interface YamsLine {
  id: string;
  label: string;
  kind: YamsKind;
  /** face : la valeur du dé (1 à 6). */
  face?: number;
  /** fixed : les points d'une figure réussie. */
  points?: number;
  hint?: string;
}

export const UPPER: YamsLine[] = [1, 2, 3, 4, 5, 6].map((f) => ({
  id: `f${f}`, label: f === 1 ? 'As' : String(f), kind: 'face', face: f, hint: `Total des ${f}`,
}));

export const LOWER: YamsLine[] = [
  { id: 'plus', label: 'Plus', kind: 'sum', hint: 'Total des 5 dés, le plus haut possible' },
  { id: 'moins', label: 'Moins', kind: 'sum', hint: 'Total des 5 dés, le plus bas possible' },
  { id: 'petite', label: 'Petite suite', kind: 'fixed', points: 30, hint: '4 dés qui se suivent' },
  { id: 'grande', label: 'Grande suite', kind: 'fixed', points: 40, hint: '5 dés qui se suivent' },
  { id: 'full', label: 'Full', kind: 'fixed', points: 25, hint: '3 dés identiques + 2 dés identiques' },
  { id: 'carre', label: 'Carré', kind: 'sum', hint: '4 dés identiques : total des 5 dés' },
  { id: 'yams', label: 'Yams', kind: 'fixed', points: 50, hint: '5 dés identiques' },
];

export const LINES = [...UPPER, ...LOWER];
export const BONUS_SEUIL = 63;
export const BONUS_POINTS = 35;

export interface YamsGame {
  id: string;
  createdAt: number;
  players: string[];
  /** clé = id de la ligne, une valeur par joueur (null = case vide, 0 = barrée). */
  cells: Record<string, (number | null)[]>;
}

/** Valeurs possibles d'une case (0 = barrée). */
export function choices(line: YamsLine): number[] {
  if (line.kind === 'face') return [0, 1, 2, 3, 4, 5].map((k) => k * line.face!);
  if (line.kind === 'sum') return [0, ...Array.from({ length: 26 }, (_, k) => k + 5)];
  return [0, line.points!];
}

export const cell = (g: YamsGame, lineId: string, p: number) => g.cells[lineId]?.[p] ?? null;

export interface PlayerTotals { haut: number; bonus: number; bas: number; total: number }

export function playerTotals(g: YamsGame, p: number): PlayerTotals {
  const haut = UPPER.reduce((s, l) => s + (cell(g, l.id, p) ?? 0), 0);
  const bas = LOWER.reduce((s, l) => s + (cell(g, l.id, p) ?? 0), 0);
  const bonus = haut >= BONUS_SEUIL ? BONUS_POINTS : 0;
  return { haut, bonus, bas, total: haut + bonus + bas };
}

export const yamsTotals = (g: YamsGame) => g.players.map((_, p) => playerTotals(g, p).total);

export const filledCount = (g: YamsGame) =>
  LINES.reduce((s, l) => s + g.players.filter((_, p) => cell(g, l.id, p) !== null).length, 0);

export const isYamsOver = (g: YamsGame) => filledCount(g) === LINES.length * g.players.length;

export function setCell(g: YamsGame, lineId: string, p: number, v: number | null): YamsGame {
  const row = [...(g.cells[lineId] ?? g.players.map(() => null))];
  row[p] = v;
  return { ...g, cells: { ...g.cells, [lineId]: row } };
}

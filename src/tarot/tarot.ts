/** Tarot, règle officielle (FFT), de 3 à 5 joueurs. Le plus de points gagne. */

export type Contrat = 'petite' | 'garde' | 'gardeSans' | 'gardeContre';
export type Camp = 'aucun' | 'attaque' | 'defense';
export type Poignee = 'aucune' | 'simple' | 'double' | 'triple';
export type Chelem = 'aucun' | 'annonceReussi' | 'nonAnnonceReussi' | 'annonceChute';

export interface TarotDonne {
  id: string;
  /** Index du joueur qui prend. */
  preneur: number;
  /** À 5 joueurs : le partenaire appelé (= preneur s'il s'est appelé lui-même). */
  appele: number | null;
  contrat: Contrat;
  bouts: 0 | 1 | 2 | 3;
  /** Points réalisés par l'attaque (0 à 91, par demi-points). */
  points: number;
  petitAuBout: Camp;
  /** La prime de poignée revient toujours au camp gagnant, quel que soit celui qui l'a montrée. */
  poignee: Poignee;
  chelem: Chelem;
}

export interface TarotGame {
  id: string;
  createdAt: number;
  players: string[];
  donnes: TarotDonne[];
}

export const CONTRATS: { value: Contrat; label: string; mult: number }[] = [
  { value: 'petite', label: 'Petite', mult: 1 },
  { value: 'garde', label: 'Garde', mult: 2 },
  { value: 'gardeSans', label: 'Garde sans', mult: 4 },
  { value: 'gardeContre', label: 'Garde contre', mult: 6 },
];

/** Points à faire selon le nombre de bouts. */
export const POINTS_A_FAIRE = [56, 51, 41, 36] as const;

export const POIGNEE_POINTS: Record<Poignee, number> = { aucune: 0, simple: 20, double: 30, triple: 40 };

/** Nombre d'atouts pour chaque poignée, selon le nombre de joueurs. */
export const POIGNEE_ATOUTS: Record<number, [number, number, number]> = {
  3: [13, 15, 18],
  4: [10, 13, 15],
  5: [8, 10, 13],
};

export const CHELEM_POINTS: Record<Chelem, number> = {
  aucun: 0, annonceReussi: 400, nonAnnonceReussi: 200, annonceChute: -200,
};

export const contratLabel = (c: Contrat) => CONTRATS.find((x) => x.value === c)!.label;

export function emptyDonne(id: string): TarotDonne {
  return {
    id, preneur: -1, appele: null, contrat: 'garde', bouts: 0, points: 0,
    petitAuBout: 'aucun', poignee: 'aucune', chelem: 'aucun',
  };
}

export interface DonneResult {
  aFaire: number;
  /** Écart (arrondi au point supérieur). */
  ecart: number;
  reussi: boolean;
  /** Points marqués par l'attaque face à chaque défenseur. */
  parDefenseur: number;
  scores: number[];
}

export function scoreDonne(d: TarotDonne, nbJoueurs: number): DonneResult {
  const aFaire = POINTS_A_FAIRE[d.bouts];
  const diff = d.points - aFaire;
  const reussi = diff >= 0;
  const ecart = Math.ceil(Math.abs(diff));
  const signe = reussi ? 1 : -1;
  const mult = CONTRATS.find((c) => c.value === d.contrat)!.mult;
  const petit = d.petitAuBout === 'attaque' ? 10 : d.petitAuBout === 'defense' ? -10 : 0;

  const parDefenseur = (signe * (25 + ecart) + petit) * mult
    + signe * POIGNEE_POINTS[d.poignee]
    + CHELEM_POINTS[d.chelem];

  const scores = Array(nbJoueurs).fill(-parDefenseur);
  if (d.preneur < 0) return { aFaire, ecart, reussi, parDefenseur, scores: Array(nbJoueurs).fill(0) };

  const partenaire = nbJoueurs === 5 && d.appele !== null && d.appele !== d.preneur ? d.appele : null;
  if (partenaire !== null) {
    scores[d.preneur] = 2 * parDefenseur;
    scores[partenaire] = parDefenseur;
  } else {
    scores[d.preneur] = (nbJoueurs - 1) * parDefenseur;
  }
  return { aFaire, ecart, reussi, parDefenseur, scores };
}

export function validateDonne(d: TarotDonne, nbJoueurs: number): string | null {
  if (d.preneur < 0) return 'Qui a pris ?';
  if (nbJoueurs === 5 && d.appele === null) return 'Quel joueur a été appelé ?';
  if (d.points < 0 || d.points > 91) return 'Les points de l’attaque doivent être entre 0 et 91';
  return null;
}

export function tarotTotals(g: TarotGame): number[] {
  const t = Array(g.players.length).fill(0);
  for (const d of g.donnes) scoreDonne(d, g.players.length).scores.forEach((v, i) => { t[i] += v; });
  return t;
}

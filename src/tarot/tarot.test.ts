import { describe, expect, it } from 'vitest';
import { emptyDonne, scoreDonne, type TarotDonne } from './tarot';

const donne = (o: Partial<TarotDonne>): TarotDonne => ({ ...emptyDonne('d'), preneur: 0, ...o });

describe('tarot', () => {
  it('garde réussie à 4 : 2 bouts, 49 points', () => {
    const r = scoreDonne(donne({ contrat: 'garde', bouts: 2, points: 49 }), 4);
    // (25 + 8) × 2 = 66 par défenseur
    expect(r.scores).toEqual([198, -66, -66, -66]);
  });
  it('petite chutée à 3 : 1 bout, 47 points', () => {
    const r = scoreDonne(donne({ contrat: 'petite', bouts: 1, points: 47 }), 3);
    // il fallait 51 : chutée de 4 → −29
    expect(r.scores).toEqual([-58, 29, 29]);
  });
  it('demi-point arrondi au supérieur', () => {
    expect(scoreDonne(donne({ contrat: 'petite', bouts: 3, points: 40.5 }), 4).ecart).toBe(5);
  });
  it('petit au bout multiplié, poignée non multipliée', () => {
    const r = scoreDonne(donne({ contrat: 'garde', bouts: 3, points: 36, petitAuBout: 'attaque', poignee: 'simple' }), 4);
    // (25 + 0 + 10) × 2 + 20 = 90
    expect(r.parDefenseur).toBe(90);
  });
  it('à 5 joueurs avec un partenaire', () => {
    const r = scoreDonne(donne({ contrat: 'garde', bouts: 2, points: 49, appele: 3 }), 5);
    expect(r.scores).toEqual([132, -66, -66, 66, -66]);
  });
  it('à 5 joueurs, le preneur s’est appelé lui-même', () => {
    const r = scoreDonne(donne({ contrat: 'garde', bouts: 2, points: 49, appele: 0 }), 5);
    expect(r.scores).toEqual([264, -66, -66, -66, -66]);
  });
  it('la somme des scores est toujours nulle', () => {
    const r = scoreDonne(donne({ contrat: 'gardeContre', bouts: 0, points: 30, chelem: 'annonceChute', poignee: 'double' }), 4);
    expect(r.scores.reduce((a, b) => a + b, 0)).toBe(0);
  });
});

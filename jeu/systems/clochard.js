// LE CLOCHARD DE BRÜTÀL — un mendiant assis contre le mur ouest de la place.
//
// Ce n'est pas un marchand : c'est un PARI SUR LA PATIENCE. Il mendie trois
// fois, de plus en plus cher, et chaque demande n'arrive qu'après des JOURS DE
// JEU. Le joueur ne peut donc pas « faire le clochard » d'une traite : il
// repasse le voir entre deux descentes, et à chaque fois il se demande si ce
// vieux va rendre quelque chose un jour.
//
//   1er palier :      10 pièces, tout de suite
//   2e  (3 jours après le 1er don) :   100 pièces
//   3e  (5 jours après le 2e don) : 1 000 pièces — et là il rend enfin quelque
//       chose : un PARCHEMIN DE RECETTE RARE.
//
// Refuser ne ferme rien : il ronchonne, et la demande reste posée. On peut
// revenir payer plus tard. Payer est le SEUL moyen d'avancer d'un palier.
//
// POURQUOI CE N'EST PAS UNE ARNAQUE (contrairement au Fou du roi, qui est faite
// pour ça) : au total le joueur donne 1 110 pièces et repart avec une recette
// rare, qui en vaut largement plus une fois forgée. Le Fou punit la crédulité ;
// le clochard récompense la constance. Les deux racontent une histoire opposée
// avec la même mécanique — c'est voulu.
//
// Ce module ne contient que l'ÉTAT et les RÈGLES. Les dialogues vivent dans
// principal.js, les textes dans data/textes.js, le bonhomme dans data/pnj.js.

// Les trois demandes, dans l'ordre. `attente` = jours de jeu à laisser passer
// depuis le don précédent avant qu'il n'ose redemander.
export const PALIERS = [
  { prix: 10,   attente: 0 },
  { prix: 100,  attente: 3 },
  { prix: 1000, attente: 5, parchemin: "parchemin-hache-de-guerre" },
];

export function creerClochard() {
  return {
    dons: 0,            // paliers déjà payés (0 → il demande 10 pièces)
    jourDernierDon: 0,  // jour de jeu du dernier don, pour le compte à rebours
  };
}

export function etatClochard(c) {
  return { dons: c.dons, jourDernierDon: c.jourDernierDon };
}

export function chargerClochard(c, d) {
  if (!d) return;
  if (Number.isFinite(d.dons)) c.dons = Math.max(0, Math.min(PALIERS.length, Math.floor(d.dons)));
  if (Number.isFinite(d.jourDernierDon)) c.jourDernierDon = Math.max(0, Math.floor(d.jourDernierDon));
}

// Ce qu'il réclame AUJOURD'HUI, ou null s'il n'a rien à demander (tout donné,
// ou le délai du palier suivant n'est pas écoulé). Dans ce cas il bavarde.
export function demandeDuJour(clochard, jour) {
  const p = PALIERS[clochard.dons];
  if (!p) return null;                                      // les trois paliers sont passés
  if (clochard.dons > 0 && jour < clochard.jourDernierDon + p.attente) return null;
  return p;
}

// Combien de jours encore avant la prochaine demande (0 = c'est bon). Sert à
// expliquer la situation si l'on veut l'afficher un jour ; rien ne l'utilise
// pour l'instant, mais c'est la question qu'on se posera en premier.
export function joursAvantDemande(clochard, jour) {
  const p = PALIERS[clochard.dons];
  if (!p || clochard.dons === 0) return 0;
  return Math.max(0, clochard.jourDernierDon + p.attente - jour);
}

export function enregistrerDon(clochard, jour) {
  clochard.dons = Math.min(PALIERS.length, clochard.dons + 1);
  clochard.jourDernierDon = jour;
}

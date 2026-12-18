// Catalogue des MINES — les souterrains qu'on ouvre depuis une entrée `M`.
//
// À QUOI ÇA SERT. Jusqu'au 18/12/2026, une entrée de mine n'ouvrait rien de
// nommé : marcher sur un `M` fabriquait « une » mine avec les monstres de la
// zone d'où l'on venait, et deux entrées posées dans deux quartiers donnaient
// exactement la même chose. Pour que la cité ait des mines DIFFÉRENTES — plus
// riches, plus dangereuses, plus profondes —, il faut d'abord qu'elles aient
// un nom. C'est ce fichier.
//
// COMMENT ON EN AJOUTE UNE :
//   1. une entrée ici, avec son `profil` ;
//   2. son nom français dans `data/textes_donnees.js`, clé `mine.<id>` ;
//   3. dans l'éditeur, outil « Porte » → « entrée de mine », et on tape l'id.
// Rien d'autre : l'éditeur lit ce catalogue pour proposer les mines connues,
// et le jeu lit le `profil` au moment où le héros met le pied sur l'entrée.
//
// ⚠ LE `profil` EST UNE SURCHARGE, PAS UNE FICHE COMPLÈTE. Il est fusionné
// par-dessus `PROFIL_DEFAUT` (jeu/world/mine.js) : on n'écrit QUE ce qui
// change. Un profil vide donne donc la mine d'avant, à l'identique — c'est
// voulu, pour que l'arrivée de ce catalogue ne change rien au jeu tant qu'on
// n'a pas décidé en quoi les mines diffèrent.
//
// CE QU'ON PEUT Y RÉGLER (les champs de `PROFIL_DEFAUT`, voir ce fichier) :
//   · `niveau`        la PROFONDEUR de départ — c'est elle qui pilote la
//                     rareté des minerais et les biomes débloqués ;
//   · `materiaux`     la table de drop, si une mine doit sortir autre chose ;
//   · `nbVeines`      combien de filons par étage ;
//   · `monstres` / `monstresProfonds`, `tauxRencontre` ;
//   · `largeur`, `hauteur`, `nbSalles`, `tailleSalleMin/Max` — la forme.
// ⚠ Ne PAS y mettre `retour`, `assetZone` ni `musique` : ils viennent de la
// zone d'où l'on descend, et les écrire ici ramènerait le héros au mauvais
// endroit.
//
// Le nom en français est dans `data/textes_donnees.js` (clé `mine.<id>`), et
// l'anglais reste ici — même convention que les monstres et les objets.

// ⚠ CHAQUE MINE A UN NUMÉRO À DEUX CHIFFRES, et il sert À L'ŒIL. Sur une
// carte, une entrée de mine ressemble à toutes les autres : rien ne dit
// laquelle ouvre quoi, et on ne peut pas écrire « Mine des Profondeurs
// Oubliées » dans une case de 32 px. L'éditeur pose donc le NUMÉRO sur la
// case — deux chiffres se lisent d'un coup d'œil — et donne le nom complet
// quand on s'arrête dessus. Le numéro est écrit ici, pas déduit de l'ordre du
// tableau : réordonner le catalogue ne doit pas renuméroter les mines déjà
// posées sur les cartes.
export const MINES = {
  // LA MINE D'ORIGINE, celle que le jeu ouvrait déjà. Profil vide : elle est
  // exactement ce qu'elle était. C'est le repli quand une entrée ne nomme
  // aucune mine (toutes les entrées posées avant ce catalogue).
  "mine-test": {
    numero: "01",
    nom: "Test Mine",
    profil: {},
  },
};

/** Le numéro à afficher pour une mine — « ?? » si le nom n'existe pas encore
 *  au catalogue (on pose souvent l'entrée avant d'écrire le donjon). */
export function numeroMine(id) {
  return MINES[id]?.numero ?? "??";
}

/** La mine d'un id, ou la mine par défaut si l'id est inconnu ou absent. */
export function mineDef(id) {
  return MINES[id] ?? MINES[MINE_DEFAUT];
}

/** Celle qu'on ouvre quand une entrée ne dit rien. */
export const MINE_DEFAUT = "mine-test";

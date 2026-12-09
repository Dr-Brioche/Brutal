// STATS DE BASE DU HÉROS (sans aucun bonus d'équipement ni talent).
//
// ⚠ ÉDITABLES DANS L'EXCEL — docs/BRUTAL-items-et-cartes.xlsx, onglet « Héros ».
// ⚠ AUCUN IMPORTEUR ne régénère ce bloc (le commentaire d'avant citait
// outils/importer_heros.py, qui ne fait que monter la PLANCHE du héros) : on
// reporte donc l'Excel À LA MAIN ici, puis on lance outils/auditer_excel.py, qui
// compare les deux et refuse de laisser passer un écart.
// Ces chiffres sont la SOURCE des constantes de base utilisées par
// systems/talents.js, systems/combat.js et entities/heros.js.
//
// Clés :
//   pv             : vie de base
//   vitesseMarche  : vitesse de déplacement en exploration (pixels/seconde).
//                    Le héros COURT : ce chiffre et IMAGES_PAR_SECONDE
//                    (entities/heros.js) vont ENSEMBLE — la foulée vaut
//                    vitesse/3 et doit rester de l'ordre de la taille du nain.
//   vitesseCombat  : vitesse d'initiative (ATB) en combat
//   chaleurDepart  : Chaleur de forge au début d'un combat
//   chaleurRecharge: Chaleur regagnée à chaque tour
//   chaleurSeuil   : seuil de surchauffe
//   chaleurMax     : Chaleur maximale
//   mainMax        : nombre maximum de cartes en main
// <<HEROS-AUTO>>
export const STATS_HEROS_BASE = {
  pv: 50,
  vitesseMarche: 180,
  vitesseCombat: 100,
  chaleurDepart: 1,
  chaleurRecharge: 1,
  chaleurSeuil: 3,
  chaleurMax: 8,
  mainMax: 8,
};
// <<FIN-HEROS-AUTO>>

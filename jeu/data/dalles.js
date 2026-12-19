// LES DALLES ORNÉES — entrelacs, rosaces, blasons au marteau.
//
// Des dalles de sol gravées qu'on pose À L'UNITÉ pour marquer un seuil, le
// centre d'une place, le sol d'une guilde. Dessins de Brioche (16/12/2026),
// découpés par `outils/importer_dalles.py` ; chacune fait exactement UNE case
// de 32 px, et c'est ce qui permet tout ce qui suit.
//
// ⚠ CE SONT DES CALQUES DE SOL, PAS DES DÉCORS (19/12/2026, demande de
// Brioche : « les dalles ornées tu les as mises dans bâtiment en couche -2…
// tu peux les mettre dans les trucs de sol ? »).
//
// Elles étaient rangées parmi les bâtiments, avec `coucheDefaut: -2` pour
// passer derrière le héros. Ça marchait, mais c'était faux de deux façons :
//   · on les cherchait dans la palette des DÉCORS alors qu'une dalle de sol
//     est du sol — on la pose en même temps qu'on peint une place ;
//   · surtout, un bâtiment se dessine APRÈS la carte, donc une dalle
//     recouvrait la bordure de pierre. Impossible d'ourler une dalle, alors
//     que c'est exactement ce qu'on veut faire d'un seuil.
//
// Elles vivent donc dans la couche des calques, entre les sols et les
// bordures (cf. `dessinerCalques`, jeu/world/carte.js) : le pavage passe
// dessous, la bordure passe dessus.
//
// Une zone les porte comme les bordures, en liste :
//   dalles: [[12, 7, "dalle-03"], [13, 7, "dalle-03"]],
//
// Elles n'arrêtent personne : une dalle est faite pour qu'on marche dessus.
// Le blocage, s'il en faut un, se peint à la main comme partout ailleurs.

export const DALLES = Object.fromEntries(
  Array.from({ length: 16 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return [`dalle-${n}`, { fichier: `images/dalles/dalle-${n}.png` }];
  }),
);

export const DALLE_IDS = Object.keys(DALLES);

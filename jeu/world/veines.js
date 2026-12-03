// DESSIN DES VEINES DE MINERAI (les filons qu'on mine dans la mine).
//
// Sorti de principal.js pour une raison concrète : une page de test peut
// maintenant afficher les 17 minerais côte à côte (outils/test-lueurs.html) au
// lieu de descendre à l'étage 10 en jeu pour voir briller un onyx.
//
// Une veine, c'est { col, lig, type, coups, mega? } — fabriquée par world/mine.js.

import { TUILE } from "./carte.js";
import { itemDef } from "../data/items.js";
import { couleurLueur, dessinerLueur, pulsation } from "../core/lueur.js";

// LUEURS DE MINERAI (lisibilité en mine) : plus un minerai est RARE, plus il
// brille. Les minerais COMMUNS ne brillent pas du tout — c'est volontaire : une
// lumière dans le noir doit VOULOIR DIRE « il y a quelque chose là ». Si la
// pierre taillée brillait aussi, la mine ne serait qu'un sapin de Noël et le
// joueur n'apprendrait rien en regardant au loin.
//
// La couleur vient du minerai LUI-MÊME (son `icone` dans data/items.js) : l'or
// brille doré, le rubis rouge, l'émeraude vert — on reconnaît le filon AVANT de
// l'atteindre. Les couleurs trop sombres (onyx) sont remontées en clarté par
// core/lueur.js, qui garde leur teinte.
//
// Le brouillard (dessiné PAR-DESSUS) assombrit de moitié ce qui est loin : une
// lueur repérée au bout du tunnel reste visible, mais en sourdine. Et rien ne
// traverse l'inexploré, puisqu'une veine n'est dessinée que si sa case est vue.
export const LUEUR_RARETE = {
  commun:   null,                                                      // pas de lueur
  uncommon: { rayon: 26, force: 0.30, battement: 0.09, periode: 3.0, coeur: 0.10 },
  rare:     { rayon: 34, force: 0.44, battement: 0.13, periode: 2.4, coeur: 0.26 },
  epique:   { rayon: 44, force: 0.60, battement: 0.18, periode: 1.9, coeur: 0.42 },
};

// `proche` = la veine est à portée de pioche → liseré doré.
export function dessinerVeine(ctx, v, proche = false) {
  const x = v.col * TUILE, y = v.lig * TUILE;
  const def = itemDef(v.type);
  const col = def?.icone ?? "#aaa";
  // La lueur d'abord : c'est de la lumière SOUS les pépites, pas un voile
  // par-dessus (sinon les pixels du minerai seraient délavés).
  const lu = LUEUR_RARETE[def?.rarete] ?? null;
  if (lu) {
    // Chaque veine bat avec un petit décalage tiré de sa POSITION (stable) :
    // sans ça, tout un filon clignote à l'unisson, comme une guirlande.
    const dec = ((v.col * 7 + v.lig * 13) % 10) / 10;
    const bat = lu.force * (1 - lu.battement + lu.battement * pulsation(lu.periode, dec));
    const gros = v.mega ? 1.45 : 1;   // un méga-gisement éclaire plus loin
    dessinerLueur(ctx, x + TUILE / 2, y + TUILE / 2, lu.rayon * gros,
                  couleurLueur(col), bat * (v.mega ? 1.2 : 1), lu.coeur * gros);
  }
  if (v.mega) {
    // Méga-gisement : déborde la case, plus de pépites + éclats brillants.
    ctx.fillStyle = "#1c1813"; // gangue large
    ctx.fillRect(x - 3, y - 2, TUILE + 6, TUILE + 3);
    ctx.fillStyle = col;       // gros amas de minerai
    ctx.fillRect(x + 3, y + 5, 9, 9);
    ctx.fillRect(x + 17, y + 4, 10, 10);
    ctx.fillRect(x + 8, y + 17, 8, 8);
    ctx.fillRect(x + 20, y + 18, 8, 8);
    ctx.fillStyle = "#fff6d8"; // reflets
    ctx.fillRect(x + 6, y + 8, 2, 2);
    ctx.fillRect(x + 20, y + 7, 2, 2);
  } else {
    ctx.fillStyle = "#241f1a"; // gangue (roche sombre)
    ctx.fillRect(x + 5, y + 7, TUILE - 10, TUILE - 11);
    ctx.fillStyle = col;       // pépites de minerai
    ctx.fillRect(x + 9, y + 11, 5, 5);
    ctx.fillRect(x + 18, y + 13, 6, 6);
    ctx.fillRect(x + 13, y + 19, 4, 4);
  }
  if (proche) {              // à portée de minage → liseré doré
    ctx.strokeStyle = "#ffcf57"; ctx.lineWidth = 2;
    const m = v.mega ? 3 : 0;
    ctx.strokeRect(x + 4 - m, y + 6 - m, TUILE - 8 + 2 * m, TUILE - 10 + 2 * m);
    // (la bulle flottante est un élément DOM — voir majVeineLabel dans principal.js)
  }
}

// AUTOTUILAGE — dessiner un décor dont les BORDURES se raccordent toutes seules,
// à partir d'une planche d'images minuscule.
//
// ── LE PROBLÈME ─────────────────────────────────────────────────────────────
// Une tuile dessinée comme UN seul carré ne sait pas qu'elle est au bord d'un
// chemin. Ou bien tout est plat, ou bien il faut dessiner à la main les 47 cas
// possibles (bord haut, bord haut+gauche, coin, bout de couloir, îlot…).
//
// ── LA SOLUTION : on découpe en QUARTS ──────────────────────────────────────
// Chaque case est peinte en 4 QUARTS (NO, NE, SO, SE). Un quart ne regarde que
// TROIS voisins : celui d'à côté, celui du dessus (ou du dessous), et celui en
// diagonale. Ça ne laisse que CINQ aspects possibles par quart :
//
//     remplissage · bord horizontal · bord vertical · coin sortant · coin rentrant
//
// Ces 5 aspects, dans leurs 4 orientations, tiennent dans SIX carrés dessinés.
// Le code recompose les 47 cas tout seul. C'est le format « autotuile » qu'on
// retrouve dans RPG Maker, Godot, Tiled… — la même planche partout.
//
// ── LA PLANCHE (ce qu'il y a à dessiner) ────────────────────────────────────
// Une image de 2 tuiles de large × 3 de haut. Avec des tuiles de 64 px, ça fait
// 128 × 192 px. (Toute taille marche : le code déduit tout de la largeur, qui
// doit valoir 4 quarts — et la hauteur 6.)
//
//     ┌─────────────┬─────────────┐
//     │ LES 4 COINS │ REMPLISSAGE │   ← rangée 1
//     │  RENTRANTS  │  VARIANTE   │
//     ├─────────────┴─────────────┤
//     │                           │   ← rangées 2-3 : L'ÎLOT
//     │   la matière ENTOURÉE de  │     (2 tuiles × 2 tuiles)
//     │   sa bordure sur ses 4    │
//     │   côtés (un bloc isolé)   │
//     └───────────────────────────┘
//
// L'ÎLOT fournit à lui seul presque tout : ses 4 angles = les coins SORTANTS,
// ses milieux de côté = les 4 bords, son centre = le remplissage. Le seul cas
// qu'il ne contient pas, c'est le coin RENTRANT — l'angle en creux qu'on voit
// quand deux bords se rejoignent dans un recoin ; d'où la case du haut à gauche,
// qui range les 4 coins rentrants comme les 4 quarts d'une tuile.
// La case REMPLISSAGE VARIANTE (haut à droite) est facultative : une seconde
// version du remplissage, tirée au hasard environ une case sur cinq, pour qu'un
// grand sol ne se répète pas. Elle ne sert que si la tuile déclare `variantes: true`
// (jeu/data/tuiles.js) — sinon on ne la lit jamais, elle peut rester vide.
//
// Le fichier `images/tuiles/LISEZMOI.md` redit tout ça côté dessin.

// ---- Les 8 voisins, en bits ------------------------------------------------
// Un « masque » est un nombre qui répond en une fois à : lequel de mes 8 voisins
// est de la MÊME matière que moi ? (cf. masqueVoisins dans world/carte.js)
export const V_N = 1, V_E = 2, V_S = 4, V_O = 8;
export const V_NE = 16, V_SE = 32, V_SO = 64, V_NO = 128;

// Les 4 quadrants d'une case. Pour chacun : quels voisins il regarde, et où
// piocher dans la planche (en QUARTS, repère de la planche : 4 colonnes × 6
// rangées) selon l'aspect à donner.
//
//   h / v / d  : les bits du voisin d'à côté, du dessus-dessous, et de la diagonale
//   plein      : les deux voisins ET la diagonale sont de la même matière
//   bordH      : le voisin d'à côté est pareil, mais pas celui du dessus/dessous
//                → la bordure court à l'horizontale (bord haut ou bas)
//   bordV      : l'inverse → la bordure court à la verticale (bord gauche ou droit)
//   sortant    : aucun des deux → angle saillant
//   rentrant   : les deux, mais pas la diagonale → angle en creux
//   variante   : le même quart, pris dans la case « remplissage variante »
const QUADRANTS = [
  { // NORD-OUEST
    dx: 0, dy: 0, h: V_O, v: V_N, d: V_NO,
    plein: [1, 3], bordH: [1, 2], bordV: [0, 3], sortant: [0, 2],
    rentrant: [0, 0], variante: [2, 0],
  },
  { // NORD-EST
    dx: 1, dy: 0, h: V_E, v: V_N, d: V_NE,
    plein: [2, 3], bordH: [2, 2], bordV: [3, 3], sortant: [3, 2],
    rentrant: [1, 0], variante: [3, 0],
  },
  { // SUD-OUEST
    dx: 0, dy: 1, h: V_O, v: V_S, d: V_SO,
    plein: [1, 4], bordH: [1, 5], bordV: [0, 4], sortant: [0, 5],
    rentrant: [0, 1], variante: [2, 1],
  },
  { // SUD-EST
    dx: 1, dy: 1, h: V_E, v: V_S, d: V_SE,
    plein: [2, 4], bordH: [2, 5], bordV: [3, 4], sortant: [3, 5],
    rentrant: [1, 1], variante: [3, 1],
  },
];

// ---- Chargement des planches ------------------------------------------------
// Une planche n'est utilisable qu'une fois l'image arrivée. Tant qu'elle n'est
// pas là (ou si le fichier n'existe pas), plancheDe() rend `null` et le moteur
// de carte repeint la case au code, comme avant : jamais de trou à l'écran.

const planches = new Map(); // chemin → { img, pret }

// `format` dit à quoi doit ressembler l'image — deux familles seulement :
//   "autotuile" : 2 tuiles de large × 3 de haut (le découpage en quarts) ;
//   "bande"     : une rangée de cases carrées collées (les chemins).
// Le garde-fou n'est pas du zèle : une planche au mauvais format dessinerait
// de la bouillie sans rien dire, et on chercherait le bug ailleurs.
export function chargerPlanche(chemin, format = "autotuile") {
  let e = planches.get(chemin);
  if (e) return e;
  const img = new Image();
  let fini;
  // `promesse` ne sert qu'aux pages de test (attendre avant de capturer) : le
  // jeu, lui, dessine sans attendre et repeint au code tant que rien n'est prêt.
  e = { img, pret: false, promesse: new Promise((r) => { fini = r; }) };
  planches.set(chemin, e);
  img.onload = () => {
    // Garde-fou : une planche mal découpée dessinerait n'importe quoi. Mieux
    // vaut la refuser (retour au rendu peint) que d'afficher de la bouillie.
    const ok = format === "case"
      // Une seule case carrée : c'est le format des dalles ornées, qu'on pose
      // à l'unité et qu'on ne découpe pas.
      ? img.width === img.height && img.width > 0
      : format === "texture"
      ? img.width === img.height && img.width % 32 === 0
      : format === "mur"
      ? img.width % 17 === 0
      : format === "bande"
      ? img.width % img.height === 0 && img.width >= img.height * 16
      : img.width % 4 === 0 && img.height % 6 === 0 && img.width / 4 === img.height / 6;
    if (ok) {
      e.pret = true;
    } else if (format === "case") {
      console.warn(`[tuiles] ${chemin} : une dalle doit être une case carrée `
        + `(ici ${img.width}×${img.height}). Ignorée.`);
    } else if (format === "texture") {
      console.warn(`[tuiles] ${chemin} : une texture continue doit être un carré `
        + `multiple de 32 (ici ${img.width}×${img.height}). Ignorée.`);
    } else if (format === "mur") {
      console.warn(`[tuiles] ${chemin} : un mur doit être une rangée de 17 cases `
        + `(ici ${img.width}×${img.height}). Ignoré.`);
    } else if (format === "bande") {
      console.warn(`[tuiles] ${chemin} : un chemin doit être une rangée d'au moins `
        + `16 cases carrées collées (ici ${img.width}×${img.height}). Ignoré.`);
    } else {
      console.warn(`[tuiles] ${chemin} : la planche doit faire 2 tuiles de large `
        + `× 3 de haut (ici ${img.width}×${img.height}). Ignorée.`);
    }
    fini(e);
  };
  img.onerror = () => fini(e); // fichier absent : on garde le rendu peint au code
  img.src = chemin;
  return e;
}

// Attend que toutes les planches déjà demandées soient arrivées (ou aient
// échoué). Réservé aux pages de test / aux captures.
export function attendreTuiles() {
  return Promise.all([...planches.values()].map((e) => e.promesse));
}

// La planche si elle est prête à être dessinée, sinon null.
export function plancheDe(chemin) {
  const e = planches.get(chemin) ?? chargerPlanche(chemin);
  return e.pret ? e.img : null;
}

// Lance le chargement de toutes les planches déclarées dans le catalogue.
// Appelé au démarrage (principal.js) pour qu'aucune case n'apparaisse « peinte »
// puis « en image » sous les yeux du joueur.
// Les dalles ornées : une image d'une case chacune, posées en calque.
export function prechargerDalles(dalles) {
  for (const def of Object.values(dalles)) chargerPlanche(def.fichier, "case");
}

export function prechargerTuiles(tuiles) {
  for (const def of Object.values(tuiles)) {
    if (def.planche) chargerPlanche(def.planche);
    if (def.route) chargerPlanche(def.route, "bande");
    if (def.mur) chargerPlanche(def.mur, "mur");
    if (def.texture) chargerPlanche(def.texture, "texture");
  }
}

// ---- Dessin -----------------------------------------------------------------

// Peint UNE case en 4 quarts, d'après le masque de ses voisins.
//   img     : la planche (déjà prête)
//   x, y    : coin haut-gauche de la case, en pixels du monde
//   taille  : la taille d'une case dans le monde (TUILE)
//   masque  : les 8 bits de voisinage (V_N | V_E | …)
//   varier  : true si l'on doit piocher dans la case « remplissage variante »
export function dessinerAutotuile(ctx, img, x, y, taille, masque, varier = false) {
  const Q = img.width / 4;      // un quart, en pixels de la planche
  const q = taille / 2;         // un quart, en pixels du monde
  for (const z of QUADRANTS) {
    const h = (masque & z.h) !== 0, v = (masque & z.v) !== 0, d = (masque & z.d) !== 0;
    let src;
    if (h && v && d) src = varier ? z.variante : z.plein;
    else if (h && v) src = z.rentrant;
    else if (h) src = z.bordH;
    else if (v) src = z.bordV;
    else src = z.sortant;
    ctx.drawImage(
      img, src[0] * Q, src[1] * Q, Q, Q,
      x + z.dx * q, y + z.dy * q, q, q
    );
  }
}

// ---- Les TEXTURES CONTINUES (sol de mine) -----------------------------------
//
// Une planche d'autotuilage recompose une case à partir de six carrés : c'est
// parfait pour une matière qui a des BORDS (un sol qui s'arrête contre la
// roche), mais ça se répète — on reconnaît le motif au bout de dix cases.
//
// Pour un sol de caverne, ce qu'on veut est l'inverse : une étendue SANS bord
// et sans répétition visible. On prend donc une image carrée RACCORDABLE (ses
// bords gauche/droit et haut/bas se collent) et on y découpe la case à la
// position de la case DANS LE MONDE. Deux cases voisines prennent deux
// morceaux voisins de l'image : la texture continue à travers la carte, et le
// motif ne revient que tous les `image / 32` cases.
export function dessinerTextureSol(ctx, img, x, y, taille, c, l) {
  const sx = ((c * taille) % img.width + img.width) % img.width;
  const sy = ((l * taille) % img.height + img.height) % img.height;
  ctx.drawImage(img, sx, sy, taille, taille, x, y, taille, taille);
}

// ---- Les CHEMINS (routes pavées, passerelles de planches…) -------------------
//
// Un chemin ne se découpe PAS en quarts : c'est un ruban. Ce qui compte n'est
// pas « de quelle matière sont mes 8 voisins », mais « vers lesquels de mes 4
// côtés est-ce que je continue » — et le dessin change du tout au tout (un
// cul-de-sac finit en rond, un T s'évase). L'artiste dessine donc les 16 cas
// à la main, et le code n'a plus qu'à choisir le bon.
//
// La planche produite par `outils/importer_route.py` est une BANDE de 17 cases
// carrées collées, à lire comme un tableau indexé par le masque :
//
//   index 0..15 : bit 1 = nord, 2 = est, 4 = sud, 8 = ouest
//                 (0 = bout de chemin isolé, 15 = croisée)
//   index 16    : la case ENTIÈREMENT pavée, posée quand les 8 voisins sont du
//                 chemin — une croisée garde ses 4 coins de pierre, ce qui
//                 ferait un damier au milieu d'une place.
//
// Le chemin est DÉCOUPÉ (fond transparent) : il se pose PAR-DESSUS le sol, qui
// continue dessous. C'est ce qui permet de tracer une rue sur les pavés de la
// ville sans que le sol change de matière autour.
export function dessinerRoute(ctx, img, x, y, taille, masque, pleine = false) {
  const T = img.height;                  // côté d'une case dans la planche
  const n = Math.round(img.width / T);   // 17 normalement
  let index = pleine && n > 16 ? 16 : (masque & 15);
  if (index >= n) index = n - 1;
  ctx.drawImage(img, index * T, 0, T, T, x, y, taille, taille);
}

// ---- Les MURS HAUTS (bâtiments vus en 3/4) ----------------------------------
//
// Les murs du décor étaient peints à plat : une case de pierre vue de dessus.
// Un vrai bâtiment, lui, a une HAUTEUR — on voit sa façade, pas son toit. Le
// dessin d'une case de mur déborde donc largement au-dessus de sa case (et un
// peu sur les côtés, pour les contreforts d'angle).
//
// Ce que montre une case de mur dépend de ses côtés OUVERTS (ceux qui donnent
// sur le vide) : ouverte au sud → sa façade ; ouverte au nord et à l'ouest →
// un angle ; fermée des 4 côtés → elle est au cœur du bloc, rien que de la
// pierre. La bande (cf. outils/importer_mur.py) range les 16 cas dans l'ordre
// de ce masque, plus une 17ᵉ case de REMPLISSAGE posée dessous pour boucher
// les trous que les pièces d'angle laissent.
//
// Calage : la bande est recadrée pour que le BAS de l'empreinte au sol touche
// le bas de l'image. On pose donc simplement ce bas sur le bas de la case, et
// le mur monte tout seul. La case de la bande est plus large que la tuile :
// le débord est centré.
export function dessinerMurHaut(ctx, img, x, y, taille, masqueOuvert) {
  const L = img.width / 17, H = img.height;
  const px = x + (taille - L) / 2, py = y + taille - H;
  ctx.drawImage(img, 16 * L, 0, L, H, px, py, L, H);            // le remplissage
  ctx.drawImage(img, (masqueOuvert & 15) * L, 0, L, H, px, py, L, H);
}

// De combien de cases le dessin d'un mur déborde VERS LE HAUT et sur les CÔTÉS.
// Le moteur de carte s'en sert pour élargir la zone qu'il redessine : sans ça,
// un bâtiment juste sous le bas de l'écran ne peindrait pas la partie de sa
// façade qui, elle, est à l'écran.
export function debordMur(img, taille) {
  const L = img.width / 17;
  return { haut: Math.ceil((img.height - taille) / taille), cotes: Math.ceil((L - taille) / 2 / taille) };
}

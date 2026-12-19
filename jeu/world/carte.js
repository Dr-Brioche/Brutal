// Le moteur de carte : transforme un plan en caractères (jeu/data/zones.js)
// en monde jouable — collisions, points d'intérêt, dessin des tuiles.
// Ce que SIGNIFIE et à quoi RESSEMBLE chaque tuile est décrit dans le
// catalogue jeu/data/tuiles.js (ce moteur ne fait que l'appliquer).

import { TUILES, tuileDef, estSolide, estPorte, porteAvecRepere, memeGroupe } from "../data/tuiles.js";
import { DALLES } from "../data/dalles.js";
import {
  plancheDe, prechargerTuiles, prechargerDalles, dessinerAutotuile, dessinerRoute, dessinerMurHaut, debordMur, dessinerTextureSol,
  V_N, V_E, V_S, V_O, V_NE, V_SE, V_SO, V_NO,
} from "./tileset.js";
import { cheminArrondi } from "../core/style.js";
import { pulsation } from "../core/lueur.js";

// Lance le chargement des planches de tuiles dès l'import du moteur de carte.
// Tant qu'une planche n'est pas arrivée (ou n'existe pas), la case est peinte
// au code comme avant — rien ne clignote, rien ne manque.
prechargerTuiles(TUILES);
prechargerDalles(DALLES);

export const TUILE = 32; // taille d'une tuile en pixels

// Prépare une zone : dimensions, position de départ du héros en pixels…
export function creerCarte(zone) {
  const lignes = zone.plan;
  const largeur = lignes[0].length;
  const hauteur = lignes.length;
  // Brouillard de guerre : dans les MINES, on ne voit qu'autour de soi. Une grille
  // `vu` (tout caché au départ) se découvre au fil de l'exploration. Hors mine
  // (`vu` = null), tout est visible → aucun coût.
  const brouillard = Boolean(zone.estMine);
  return {
    nom: zone.nom,
    theme: zone.theme ?? null, // thème d'étage de mine (cristal/glace/lave) — recolore le rendu
    lignes,
    largeur,
    hauteur,
    largeurPx: largeur * TUILE,
    hauteurPx: hauteur * TUILE,
    // Position du sprite (64x64) pour que les PIEDS du héros
    // soient centrés sur la tuile de départ
    departX: zone.depart.colonne * TUILE - 16,
    departY: zone.depart.ligne * TUILE - 38,
    brouillard,
    vu: brouillard ? Array.from({ length: hauteur }, () => Array(largeur).fill(false)) : null,
    // LES CALQUES POSÉS SUR LE SOL (19/12/2026) : pour l'instant la bordure de
    // pierre, et elle seule. Ils ne sont PAS dans le plan — une case ne peut
    // porter qu'un caractère, et le prendre pour la bordure effaçait le sol
    // qu'elle devait border. Ils vivent donc à part, dans `zone.bordures`, et
    // se peignent après tous les sols (cf. `dessinerCalques`).
    bordures: grilleDe(zone.bordures, largeur, hauteur),
    // LES DALLES ORNÉES, posées entre le pavage et la bordure : la grille
    // garde l'ID de chacune, pas un simple oui/non.
    dalles: grilleDe(zone.dalles, largeur, hauteur, true),
  };
}

// Une liste de cases [[colonne, ligne], …] → une grille, pour qu'on puisse
// demander « y a-t-il quelque chose ici ? » sans parcourir la liste à chaque
// case dessinée (et il y en a des milliers par image). Avec `valeur`, chaque
// entrée porte en plus ce qu'elle pose — [colonne, ligne, "dalle-03"].
function grilleDe(cases, largeur, hauteur, valeur = false) {
  if (!cases?.length) return null;
  const g = Array.from({ length: hauteur }, () => Array(largeur).fill(valeur ? null : false));
  for (const [c, l, v] of cases) {
    if (c >= 0 && l >= 0 && c < largeur && l < hauteur) g[l][c] = valeur ? v : true;
  }
  return g;
}

// ══════════════════════════════════════════════════════════════════════
// CE QUI ARRÊTE LE HÉROS : DEUX BLOCAGES, DEUX MÉTIERS (19/12/2026)
//
// Décision de Brioche, après trois bugs de blocage en trois jours : « les
// carrés de base, on les enlève tous. Que par défaut il soit marchand
// partout. » Ce qui a disparu, c'est l'AUTOMATISME — l'empreinte de cases que
// l'éditeur peignait tout seul à la pose d'un décor, puis recalculait au
// moindre déplacement en écrasant le travail fait à la main. Elle n'existe
// plus, et plus rien ne recalcule quoi que ce soit.
//
// Restent deux blocages, tous les deux voulus, qui s'ADDITIONNENT :
//
//   · LES CASES DU PLAN (ici). Peintes à la main dans l'éditeur, en rouge
//     hachuré, elles appartiennent à la CARTE. Du gros œuvre : fermer une
//     ruelle, murer un fond de place. Grain de 32 px.
//
//   · LA FORME FINE D'UN BÂTIMENT (`obstaclesDesBatiments`, dans
//     `world/batiments.js`). Peinte au pinceau, en magenta, elle appartient au
//     BÂTIMENT : réglée une fois, elle vaut pour toutes ses poses dans tous
//     les quartiers. Grain du pixel. C'est elle qui permet de bloquer
//     précisément une partie d'un dessin et de laisser passer le reste.
//
// ⚠ ON NE NEUTRALISE PLUS LES CASES SOUS UN BÂTIMENT. Entre le 16 et le
// 19/12, une case `B` était ignorée là où un bâtiment portait sa forme, pour
// que la forme fine décide seule (fonction `neutraliseDe`, supprimée). C'était
// juste tant que les cases étaient peintes automatiquement, donc
// approximatives ; maintenant qu'elles sont peintes à la main, elles disent
// exactement ce que Brioche veut, et les ignorer serait défaire son travail.

// Découvre les cases dans un rayon (en cases) autour d'un point — appelé au fil
// des pas du héros. Sans brouillard (`vu` null), ne fait rien.
export function revelerAutour(carte, colonne, ligne, rayon) {
  if (!carte.vu) return;
  const r2 = rayon * rayon;
  for (let dy = -rayon; dy <= rayon; dy++) {
    for (let dx = -rayon; dx <= rayon; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const c = colonne + dx, l = ligne + dy;
      if (c >= 0 && l >= 0 && c < carte.largeur && l < carte.hauteur) carte.vu[l][c] = true;
    }
  }
}

// Une case est-elle visible ? (toujours vrai hors brouillard.)
export function estVu(carte, colonne, ligne) {
  if (!carte.vu) return true;
  return Boolean(carte.vu[ligne]?.[colonne]);
}

export function tuile(carte, colonne, ligne) {
  if (colonne < 0 || ligne < 0 || colonne >= carte.largeur || ligne >= carte.hauteur) {
    return "#"; // hors de la carte = mur
  }
  return carte.lignes[ligne][colonne];
}

// Un rectangle (en pixels) ne touche-t-il aucun mur ?
// Le rectangle fait moins d'une tuile : vérifier ses 4 coins suffit.
export function rectangleLibre(carte, x, y, largeur, hauteur) {
  const points = [
    [x, y], [x + largeur - 1, y],
    [x, y + hauteur - 1], [x + largeur - 1, y + hauteur - 1],
  ];
  return points.every(([px, py]) => !estSolide(
    tuile(carte, Math.floor(px / TUILE), Math.floor(py / TUILE))));
}

// La "boîte des pieds" du héros : on ne collisionne que le bas du sprite,
// pour que sa tête puisse passer devant les murs (rendu naturel en vue de haut).
export function piedsLibres(carte, x, y) {
  return rectangleLibre(carte, x + 16, y + 46, 32, 16);
}

// La tuile sous les pieds du héros (pour les rencontres, points d'intérêt…)
export function tuileSousLesPieds(carte, heros) {
  const colonne = Math.floor((heros.x + 32) / TUILE);
  const ligne = Math.floor((heros.y + 54) / TUILE);
  return { colonne, ligne, caractere: tuile(carte, colonne, ligne) };
}

// ---- Dessin -------------------------------------------------------------

// Ne dessine que les tuiles visibles par la caméra. Chaque tuile est peinte
// selon sa définition (jeu/data/tuiles.js) — le jour où `couleurs` devient une
// planche d'images, seul dessinerTuile() change, pas le reste.
export function dessinerCarte(ctx, carte, camera, largeurVue, hauteurVue) {
  // Les MURS HAUTS débordent de leur case : une façade monte au-dessus d'elle
  // et ses contreforts dépassent un peu sur les côtés. On élargit donc la zone
  // redessinée — sinon un bâtiment juste SOUS le bas de l'écran ne peindrait
  // pas la part de sa façade qui, elle, est à l'écran (et on verrait un mur
  // apparaître d'un coup en avançant).
  let sousLesPieds = 0, surLesCotes = 0;
  for (const def of Object.values(TUILES)) {
    const img = def.mur ? plancheDe(def.mur) : null;
    if (!img) continue;
    const d = debordMur(img, TUILE);
    sousLesPieds = Math.max(sousLesPieds, d.haut);
    surLesCotes = Math.max(surLesCotes, d.cotes);
  }
  // Une tuile « sur jonction » (la bordure de pierre) est peinte d'une
  // DEMI-CASE plus haut et plus à gauche que sa case. Celle qui se trouve
  // juste à droite ou juste en dessous de l'écran empiète donc dessus : sans
  // cette case de plus, la bordure serait tronquée au bord de la vue et on la
  // verrait apparaître d'un coup en avançant.
  const jonction = Object.values(TUILES).some((d) => d.surJonction) ? 1 : 0;
  const c0 = Math.max(0, Math.floor(camera.x / TUILE) - surLesCotes);
  const l0 = Math.max(0, Math.floor(camera.y / TUILE));
  const c1 = Math.min(carte.largeur - 1,
    Math.ceil((camera.x + largeurVue) / TUILE) + surLesCotes + jonction);
  const l1 = Math.min(carte.hauteur - 1,
    Math.ceil((camera.y + hauteurVue) / TUILE) + sousLesPieds + jonction);

  for (let l = l0; l <= l1; l++) {
    for (let c = c0; c <= c1; c++) {
      dessinerTuile(ctx, carte, c, l);
    }
  }
  // ⚠ APRÈS TOUS LES SOLS, pas pendant. C'est toute la raison d'être des
  // calques : une bordure posée entre deux pavages doit passer PAR-DESSUS les
  // deux, qui restent intacts chacun de son côté. Peinte dans la boucle, elle
  // serait recouverte par le sol de la case suivante.
  dessinerCalques(ctx, carte, c0, l0, c1, l1);
}

// LA BORDURE DE PIERRE, et tout calque de ce genre : un ruban posé sur la
// couture entre deux cases, découpé selon ses voisins comme une route.
const CALQUE = Object.values(TUILES).find((d) => d.calque) ?? null;

function dessinerCalques(ctx, carte, c0, l0, c1, l1) {
  // ⚠ LES DALLES D'ABORD, LA BORDURE ENSUITE (19/12/2026, demande de
  // Brioche : « faire en sorte que les bordures passent aussi par-dessus
  // elles »). L'ordre est tout l'intérêt de cette couche : le pavage dessous,
  // la dalle ornée par-dessus, et l'ourlet de pierre par-dessus les deux.
  if (carte.dalles) {
    for (let l = l0; l <= l1; l++) {
      for (let c = c0; c <= c1; c++) {
        const id = carte.dalles[l]?.[c];
        const def = id && DALLES[id];
        if (!def) continue;
        const img = plancheDe(def.fichier);
        if (img) ctx.drawImage(img, c * TUILE, l * TUILE, TUILE, TUILE);
      }
    }
  }
  if (!carte.bordures || !CALQUE) return;
  const img = plancheDe(CALQUE.route);
  if (!img) return;
  const demi = CALQUE.surJonction ? TUILE / 2 : 0;
  const ici = (c, l) => Boolean(carte.bordures?.[l]?.[c]);
  for (let l = l0; l <= l1; l++) {
    for (let c = c0; c <= c1; c++) {
      if (!ici(c, l)) continue;
      // Le même masque que pour une route : 1 = N, 2 = E, 4 = S, 8 = O.
      const masque = (ici(c, l - 1) ? 1 : 0) | (ici(c + 1, l) ? 2 : 0)
                   | (ici(c, l + 1) ? 4 : 0) | (ici(c - 1, l) ? 8 : 0);
      dessinerRoute(ctx, img, c * TUILE - demi, l * TUILE - demi, TUILE, masque, false);
    }
  }
}

// LE SEUIL DES PORTES — le carré qu'on voit au sol là où l'on quitte la carte,
// comme dans les vieux Pokémon.
//
// ⚠ IL SE DESSINE EN DERNIER, PAR-DESSUS TOUT, ET EN TRANSPARENCE. Deux
// raisons, et elles comptent toutes les deux :
//   · une porte est recouverte d'un grand dessin (corps de garde, arche…) :
//     un repère peint avec les tuiles passerait DESSOUS et ne se verrait pas ;
//   · une porte LATÉRALE ou vue de dessus ne montre aucune ouverture. Sans ce
//     carré, rien ne dirait au joueur qu'on sort par là.
// En transparence, il se lit comme un marquage au sol posé sur le décor, et
// non comme une dalle qui remplacerait le pavé.
//
// ⚠ ET IL NE S'ALLUME QU'EN APPROCHANT. De loin, une ville constellée de
// carrés clignotants ressemble à un tableau de bord : le repère doit se
// MÉRITER, apparaître quand on arrive à portée, comme un panneau qu'on finit
// par distinguer. Il naît à PORTEE_SEUIL cases et atteint sa pleine force à
// PORTEE_SEUIL_NET.
//
// Son liseré respire doucement (même horloge que les lueurs, cf. core/lueur.js) :
// un repère qui bouge un peu attire l'œil sans crier.
const PORTEE_SEUIL = 9;      // en cases : au-delà, on ne voit rien
const PORTEE_SEUIL_NET = 4;  // en deçà, il est à pleine force

export function dessinerSeuils(ctx, carte, camera, largeurVue, hauteurVue, regard = null) {
  const c0 = Math.max(0, Math.floor(camera.x / TUILE));
  const l0 = Math.max(0, Math.floor(camera.y / TUILE));
  const c1 = Math.min(carte.largeur - 1, Math.ceil((camera.x + largeurVue) / TUILE));
  const l1 = Math.min(carte.hauteur - 1, Math.ceil((camera.y + hauteurVue) / TUILE));
  const battement = 0.5 + 0.5 * pulsation(2.4);
  ctx.save();
  for (let l = l0; l <= l1; l++) {
    for (let c = c0; c <= c1; c++) {
      if (!porteAvecRepere(carte.lignes[l][c])) continue;
      const x = c * TUILE, y = l * TUILE, m = 3;
      // Proximité : 0 au loin, 1 à portée. Sans point de regard (page de test),
      // on montre tout.
      let proche = 1;
      if (regard) {
        const d = Math.hypot((x + TUILE / 2 - regard.x) / TUILE,
                             (y + TUILE / 2 - regard.y) / TUILE);
        proche = (PORTEE_SEUIL - d) / (PORTEE_SEUIL - PORTEE_SEUIL_NET);
        proche = Math.min(1, Math.max(0, proche));
        if (proche <= 0) continue;
        proche *= proche;          // il sort du noir doucement, puis s'affirme
      }
      cheminArrondi(ctx, x + m, y + m, TUILE - 2 * m, TUILE - 2 * m);
      ctx.fillStyle = `rgba(236, 226, 198, ${proche * (0.17 + 0.05 * battement)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 238, 196, ${proche * (0.45 + 0.25 * battement)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Brouillard de guerre LISSE. On peint un masque basse résolution (1 px = 1 case)
// dans un canvas à part — chaque case reçoit une opacité de noir : 255 = inexploré,
// 0 = en pleine lumière (près du héros), et un dégradé entre les deux pour les zones
// explorées hors de la vue proche. On étire ensuite ce masque sur la carte AVEC le
// lissage du canvas → les bords deviennent de vrais dégradés, plus de gros pixels.
//
// `ctxFog` est un contexte 2D d'un canvas de taille largeur×hauteur (cases), fourni
// et conservé par l'appelant (principal.js). `heroCol/heroLig` = case du héros.
const DIM_MEMOIRE = 0.5; // assombrissement des zones explorées hors de la lampe (0..1)
const R_CLAIR = 2.2;     // rayon (cases) en pleine lumière autour du héros
const R_FONDU = 5.2;     // rayon (cases) où l'on atteint l'assombrissement « mémoire »

export function peindreMasqueBrouillard(ctxFog, carte, heroCol, heroLig) {
  const W = carte.largeur, H = carte.hauteur;
  const img = ctxFog.createImageData(W, H);
  const data = img.data;
  for (let l = 0; l < H; l++) {
    for (let c = 0; c < W; c++) {
      const i = (l * W + c) * 4;
      let alpha;
      if (!carte.vu[l][c]) {
        alpha = 255; // inexploré : noir
      } else {
        const d = Math.hypot(c - heroCol, l - heroLig);
        let k; // 0 = pleine lumière, 1 = sombre « mémoire »
        if (d <= R_CLAIR) k = 0;
        else if (d >= R_FONDU) k = 1;
        else k = (d - R_CLAIR) / (R_FONDU - R_CLAIR);
        alpha = Math.round(k * DIM_MEMOIRE * 255);
      }
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = alpha;
    }
  }
  ctxFog.putImageData(img, 0, 0);
}

// ---- Rendu texturé « au pinceau » -------------------------------------------
//
// Pas de spritesheet : on PEINT chaque case au canvas, mais de façon riche et
// consciente des VOISINS (autotiling « procédural »). Deux principes :
//  - Roche (`#`) : texture crayeuse + bords ÉCLAIRÉS (côté sol au-dessus/à
//    gauche, lumière venant du haut-gauche) et OMBRÉS (côté sol en bas/à droite).
//  - Sol de caverne (`,`) : grain déterministe + OMBRE DOUCE (ambient occlusion)
//    le long des bords/coins qui touchent la roche → le sol paraît creusé, la
//    roche « projette » son ombre.
// TOUT est DÉTERMINISTE (le hasard dépend de la position de la case, pas du
// temps) : une case garde toujours le même aspect, aucun scintillement. Le jour
// où de vraies tuiles pixel art arrivent, on remplace ce pinceau par des images
// AVEC la même logique de voisinage — le reste du jeu ne bouge pas.

// Nombre pseudo-aléatoire STABLE dérivé de (c, l, graine) — 0..1.
function alea(c, l, graine = 0) {
  let h = (c * 374761393 + l * 668265263 + graine * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
// Le voisin (dc, dl) est-il de la roche (solide) ? Hors carte = roche.
function solideEn(carte, c, l) { return estSolide(tuile(carte, c, l)); }

// Ombre douce (ambient occlusion) sur 3 bandes dégressives depuis un bord.
// `mult` accentue/atténue : lumière venant du HAUT → un mur AU-DESSUS projette
// une ombre plus marquée vers le bas que les côtés ; le bas est presque nul.
const BANDES_AO = [[3, 0.30], [3, 0.15], [3, 0.06]];
function ombreCote(ctx, x, y, cote, mult = 1) {
  let off = 0;
  for (const [ep, a] of BANDES_AO) {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, a * mult).toFixed(3)})`;
    if (cote === "haut")   ctx.fillRect(x, y + off, TUILE, ep);
    else if (cote === "bas")    ctx.fillRect(x, y + TUILE - off - ep, TUILE, ep);
    else if (cote === "gauche") ctx.fillRect(x + off, y, ep, TUILE);
    else if (cote === "droite") ctx.fillRect(x + TUILE - off - ep, y, ep, TUILE);
    off += ep;
  }
}

function dessinerRoche(ctx, carte, c, l, x, y, k) {
  ctx.fillStyle = k.fond;
  ctx.fillRect(x, y, TUILE, TUILE);
  // Texture crayeuse : quelques taches sombres/claires posées par le hasard STABLE.
  for (let i = 0; i < 6; i++) {
    const rx = x + Math.floor(alea(c, l, i * 3 + 1) * (TUILE - 7));
    const ry = y + Math.floor(alea(c, l, i * 3 + 2) * (TUILE - 7));
    const s = 3 + Math.floor(alea(c, l, i * 3 + 3) * 5);
    ctx.fillStyle = alea(c, l, i) < 0.5 ? "rgba(0,0,0,0.16)" : "rgba(255,238,214,0.06)";
    ctx.fillRect(rx, ry, s, s);
  }
  // Crevasse : une fissure sombre sur ~1 bloc sur 6 (verticale, longueur variable).
  if (alea(c, l, 20) < 0.16) {
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    const fx = x + 6 + Math.floor(alea(c, l, 21) * 16);
    const fy = y + 4 + Math.floor(alea(c, l, 22) * 6);
    ctx.fillRect(fx, fy, 2, 8 + Math.floor(alea(c, l, 23) * 9));
  }
  // Bloc plus clair incrusté : ~1 sur 7 (un gros caillou dans la paroi).
  if (alea(c, l, 30) < 0.14) {
    const bx = x + 5 + Math.floor(alea(c, l, 31) * 12);
    const by = y + 5 + Math.floor(alea(c, l, 32) * 12);
    const bw = 7 + Math.floor(alea(c, l, 33) * 6);
    ctx.fillStyle = "rgba(255,238,214,0.07)"; ctx.fillRect(bx, by, bw, bw - 2);
    ctx.fillStyle = "rgba(255,238,214,0.10)"; ctx.fillRect(bx, by, bw, 2); // sommet éclairé
  }
  // Bords selon les voisins : lumière en haut/gauche, ombre en bas/droite.
  if (!solideEn(carte, c, l - 1)) { ctx.fillStyle = "rgba(255,240,214,0.18)"; ctx.fillRect(x, y, TUILE, 3); }
  if (!solideEn(carte, c - 1, l)) { ctx.fillStyle = "rgba(255,240,214,0.10)"; ctx.fillRect(x, y, 2, TUILE); }
  if (!solideEn(carte, c, l + 1)) { ctx.fillStyle = "rgba(0,0,0,0.40)"; ctx.fillRect(x, y + TUILE - 4, TUILE, 4); }
  if (!solideEn(carte, c + 1, l)) { ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.fillRect(x + TUILE - 2, y, 2, TUILE); }
}

// PIERRE TAILLÉE (murs de ville) — style FORTERESSE NAINE : de GROS blocs
// d'appareil en joints croisés (running bond), joints de mortier CREUSÉS, une
// légère VARIATION DE TEINTE par bloc (clair/sombre + parfois un soupçon de
// chaud/froid) et un CHANFREIN sur les bords (biseau : clair en haut-gauche,
// sombre en bas-droite) → chaque pierre paraît taillée en relief. Le motif est
// calculé en coordonnées MONDE → maçonnerie continue d'une tuile à l'autre.
const P_BW = 28, P_BH = 15; // GROS blocs (px, repère monde)
function dessinerPierreTaillee(ctx, carte, c, l, x, y, k) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, TUILE, TUILE);
  ctx.clip();
  ctx.fillStyle = k.joint; // mortier de fond (les joints = les 2 px laissés autour des blocs)
  ctx.fillRect(x, y, TUILE, TUILE);
  const r0 = Math.floor(y / P_BH) - 1, r1 = Math.floor((y + TUILE - 1) / P_BH) + 1;
  for (let r = r0; r <= r1; r++) {
    const ry = r * P_BH;
    const off = (r & 1) ? (P_BW >> 1) : 0; // rangée décalée d'un demi-bloc
    const cc0 = Math.floor((x - off) / P_BW) - 1;
    const cc1 = Math.floor((x + TUILE - off) / P_BW) + 1;
    for (let cc = cc0; cc <= cc1; cc++) {
      const bx = cc * P_BW + off;
      const fx = bx + 2, fy = ry + 2, fw = P_BW - 4, fh = P_BH - 4; // face (joint 2 px)
      // Base + variation CLAIR/SOMBRE par bloc (légère mais perceptible).
      ctx.fillStyle = k.fond;
      ctx.fillRect(fx, fy, fw, fh);
      const dv = (alea(cc, r, 5) - 0.5) * 0.18; // -0.09 .. +0.09
      ctx.fillStyle = dv >= 0 ? `rgba(255,255,255,${dv.toFixed(3)})` : `rgba(0,0,0,${(-dv).toFixed(3)})`;
      ctx.fillRect(fx, fy, fw, fh);
      // Soupçon de teinte chaude/froide sur quelques pierres (variation de couleur).
      const teinte = alea(cc, r, 9);
      if (teinte > 0.86) { ctx.fillStyle = "rgba(150,120,70,0.06)"; ctx.fillRect(fx, fy, fw, fh); }       // pierre chaude
      else if (teinte < 0.14) { ctx.fillStyle = "rgba(70,95,125,0.05)"; ctx.fillRect(fx, fy, fw, fh); }   // pierre froide
      // CHANFREIN (biseau) : 2 px dégradés — haut+gauche éclairés, bas+droite ombrés.
      ctx.fillStyle = "rgba(255,255,255,0.20)"; ctx.fillRect(fx, fy, fw, 1);
      ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(fx, fy + 1, fw, 1);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(fx, fy, 1, fh);
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(fx + 1, fy, 1, fh);
      ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(fx, fy + fh - 1, fw, 1);
      ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.fillRect(fx, fy + fh - 2, fw, 1);
      ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.fillRect(fx + fw - 1, fy, 1, fh);
      ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(fx + fw - 2, fy, 1, fh);
      // Quelques piqûres de taille discrètes.
      if (alea(cc, r, 6) < 0.4) {
        ctx.fillStyle = "rgba(0,0,0,0.10)";
        ctx.fillRect(fx + 2 + Math.floor(alea(cc, r, 7) * (fw - 4)), fy + 2 + Math.floor(alea(cc, r, 8) * (fh - 4)), 2, 2);
      }
    }
  }
  ctx.restore();
  // Bords selon les voisins (relief là où le mur borde le sol) : lumière haut/gauche.
  if (!solideEn(carte, c, l - 1)) { ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(x, y, TUILE, 2); }
  if (!solideEn(carte, c - 1, l)) { ctx.fillStyle = "rgba(255,255,255,0.09)"; ctx.fillRect(x, y, 2, TUILE); }
  if (!solideEn(carte, c, l + 1)) { ctx.fillStyle = "rgba(0,0,0,0.34)"; ctx.fillRect(x, y + TUILE - 3, TUILE, 3); }
  if (!solideEn(carte, c + 1, l)) { ctx.fillStyle = "rgba(0,0,0,0.20)"; ctx.fillRect(x + TUILE - 2, y, 2, TUILE); }
}

// Petit rocher / caillou de DÉCOR sur le sol (cavernes seulement). Purement visuel,
// non bloquant : au pied des murs (case sol avec roche au-dessus) ou isolé, rare.
function decorSol(ctx, carte, c, l, x, y) {
  if (solideEn(carte, c, l - 1) && alea(c, l, 61) < 0.22) {
    const bx = x + 6 + Math.floor(alea(c, l, 62) * (TUILE - 16));
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(bx - 1, y + 9, 9, 4); // ombre au sol
    ctx.fillStyle = "#3b352d"; ctx.fillRect(bx, y + 3, 7, 9);              // rocher
    ctx.fillStyle = "#544d42"; ctx.fillRect(bx, y + 3, 7, 3);             // sommet éclairé
  } else if (alea(c, l, 70) < 0.05) {
    const px = x + 9 + Math.floor(alea(c, l, 71) * (TUILE - 18));
    const py = y + 11 + Math.floor(alea(c, l, 72) * (TUILE - 18));
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(px, py + 3, 5, 2);
    ctx.fillStyle = "#4a443b"; ctx.fillRect(px, py, 5, 4);
    ctx.fillStyle = "#5c5449"; ctx.fillRect(px, py, 5, 1);
  }
}

function dessinerSol(ctx, carte, c, l, x, y, k) {
  ctx.fillStyle = k.damier[(c + l) % 2];
  ctx.fillRect(x, y, TUILE, TUILE);
  // Grandes plaques de teinte (basse fréquence : par blocs 2×2) → casse la
  // monotonie du damier sans bruit case-par-case.
  const patch = alea(c >> 1, l >> 1, 99);
  if (patch > 0.72) { ctx.fillStyle = "rgba(255,240,220,0.03)"; ctx.fillRect(x, y, TUILE, TUILE); }
  else if (patch < 0.28) { ctx.fillStyle = "rgba(0,0,0,0.10)"; ctx.fillRect(x, y, TUILE, TUILE); }
  // Grain / gravats déterministes (seulement si la tuile en déclare : cavernes).
  if (k.gravats) {
    for (let i = 0; i < 3; i++) {
      if (alea(c, l, i + 11) < 0.55) continue;
      const gx = x + Math.floor(alea(c, l, i + 21) * (TUILE - 4));
      const gy = y + Math.floor(alea(c, l, i + 31) * (TUILE - 4));
      ctx.fillStyle = (k.veine && alea(c, l, i + 41) > 0.72) ? k.veine : k.gravats;
      ctx.fillRect(gx, gy, 2 + Math.floor(alea(c, l, i + 51) * 2), 2);
    }
    decorSol(ctx, carte, c, l, x, y); // rochers/cailloux de décor (cavernes)
  }
  // Ombre DIRECTIONNELLE le long des bords qui touchent la roche (lumière du haut).
  if (solideEn(carte, c, l - 1)) ombreCote(ctx, x, y, "haut", 1.25);   // mur au-dessus : ombre marquée
  if (solideEn(carte, c - 1, l)) ombreCote(ctx, x, y, "gauche", 0.9);
  if (solideEn(carte, c + 1, l)) ombreCote(ctx, x, y, "droite", 0.9);
  if (solideEn(carte, c, l + 1)) ombreCote(ctx, x, y, "bas", 0.5);     // mur en dessous : ombre faible
  // Coins CONCAVES (roche en diagonale, mais les deux côtés sont du sol) :
  // petit renfort d'ombre dans le coin → les recoins de grotte respirent.
  const coin = (dc, dl, cx, cy) => {
    if (solideEn(carte, c + dc, l + dl) && !solideEn(carte, c + dc, l) && !solideEn(carte, c, l + dl)) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(cx, cy, 5, 5);
    }
  };
  coin(-1, -1, x, y);
  coin(1, -1, x + TUILE - 5, y);
  coin(-1, 1, x, y + TUILE - 5);
  coin(1, 1, x + TUILE - 5, y + TUILE - 5);
}

// ---- Thèmes d'étage de mine (cf. world/mine.js) -----------------------------
// À partir de l'étage 3, un étage peut être à THÈME : on garde le rendu de base
// (roche/sol procédural) et on POSE PAR-DESSUS une teinte + des accents (cristaux,
// givre, lave). Déterministe (alea sur c,l) → aucun scintillement.
const THEMES_MINE = {
  cristal: { teinte: "rgba(120,80,210,0.15)", accent: "#8ad6ff", eclat: "#e8c8ff" },
  glace:   { teinte: "rgba(120,175,225,0.17)", accent: "#eaf6ff", eclat: "#a9dcff" },
  lave:    { teinte: "rgba(205,55,15,0.15)",  accent: "#ff7a1a", eclat: "#ffd24a" },
  inondee: { teinte: "rgba(30,120,150,0.18)", accent: "#3fb0c8", eclat: "#bfeaf2" },
};

// Petit cristal (losange) qui pointe depuis une paroi / le sol.
function cristal(ctx, x, y, taille, coul, tip) {
  ctx.fillStyle = coul;
  ctx.beginPath();
  ctx.moveTo(x, y - taille); ctx.lineTo(x + taille * 0.45, y); ctx.lineTo(x, y + taille * 0.5);
  ctx.lineTo(x - taille * 0.45, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = tip; ctx.fillRect(x - 1, y - taille, 2, Math.max(2, taille * 0.4)); // arête éclairée
}

// Pose la teinte + les accents du thème sur une case déjà peinte.
function peindreTheme(ctx, carte, c, l, x, y, style) {
  const t = THEMES_MINE[carte.theme];
  if (!t) return;
  // 1) Teinte générale (roche un peu plus dense que le sol).
  ctx.fillStyle = t.teinte;
  ctx.fillRect(x, y, TUILE, TUILE);
  if (style === "mur") ctx.fillRect(x, y, TUILE, TUILE); // 2× sur la roche → plus saturée

  const r = alea(c, l, 71);
  if (carte.theme === "cristal") {
    // Cristaux qui poussent depuis les parois (sur le sol bordant la roche) et amas.
    if (style === "sol" && solideEn(carte, c, l - 1) && r > 0.45) {
      cristal(ctx, x + 8 + alea(c, l, 3) * 16, y + 10, 6 + r * 5, t.accent, t.eclat);
    } else if (style === "sol" && r > 0.9) {
      cristal(ctx, x + 6 + alea(c, l, 5) * 20, y + 18, 4 + r * 3, t.accent, t.eclat);
    } else if (style === "mur" && r > 0.8) {
      ctx.fillStyle = t.accent; ctx.globalAlpha = 0.5;
      ctx.fillRect(x + 6 + r * 14, y + 8 + alea(c, l, 9) * 14, 3, 3); ctx.globalAlpha = 1;
    }
  } else if (carte.theme === "glace") {
    // Givre : traits clairs sur la roche, léger vernis + micro-fissures sur le sol.
    if (style === "mur" && r > 0.5) {
      ctx.strokeStyle = t.accent; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 4, y + 6 + r * 18); ctx.lineTo(x + 4 + r * 20, y + 4);
      ctx.stroke(); ctx.globalAlpha = 1;
    } else if (style === "sol" && r > 0.7) {
      ctx.fillStyle = t.eclat; ctx.globalAlpha = 0.18;
      ctx.fillRect(x + 3, y + 3, TUILE - 6, TUILE - 6); ctx.globalAlpha = 1;
    }
  } else if (carte.theme === "lave") {
    // Rivières/fissures de lave incandescente sur le sol + roche chauffée au pied.
    if (style === "sol" && r > 0.55) {
      const gx = x + 2 + alea(c, l, 2) * 6;
      ctx.fillStyle = t.accent; ctx.globalAlpha = 0.85;
      ctx.fillRect(gx, y + 4, 3 + r * 3, TUILE - 8);                 // coulée verticale
      ctx.fillStyle = t.eclat; ctx.fillRect(gx + 1, y + 4, 1, TUILE - 8); // cœur brillant
      ctx.globalAlpha = 1;
      if (r > 0.85) { ctx.fillStyle = t.accent; ctx.fillRect(x + 12, y + 10 + r * 8, TUILE - 18, 3); } // veine horizontale
    } else if (style === "mur" && r > 0.7) {
      ctx.fillStyle = t.accent; ctx.globalAlpha = 0.16;
      ctx.fillRect(x, y + TUILE - 8, TUILE, 8); ctx.globalAlpha = 1; // lueur chaude au pied du mur
    }
  }
}

// ---- Rendu par PLANCHE D'IMAGES (autotuilage) -------------------------------
//
// Quand une tuile déclare une `planche` et que l'image est arrivée, on ne peint
// plus : on colle 4 quarts découpés dans la planche, choisis d'après les 8
// voisins. Les bordures, coins et recoins se raccordent alors tout seuls.
// Le mécanisme complet est expliqué en tête de world/tileset.js.

// Les 8 voisins d'une case, en bits : lesquels sont de la MÊME matière ?
function masqueVoisins(carte, c, l, carMoi = null) {
  const moi = carMoi ?? tuile(carte, c, l);
  const pareil = (dc, dl) => memeGroupe(moi, tuile(carte, c + dc, l + dl));
  return (pareil(0, -1) ? V_N : 0) | (pareil(1, 0) ? V_E : 0)
    | (pareil(0, 1) ? V_S : 0) | (pareil(-1, 0) ? V_O : 0)
    | (pareil(1, -1) ? V_NE : 0) | (pareil(1, 1) ? V_SE : 0)
    | (pareil(-1, 1) ? V_SO : 0) | (pareil(-1, -1) ? V_NO : 0);
}


// Un CHEMIN (route pavée, passerelle…) se raccorde à ses 4 voisins orthogonaux.
// Deux cases ne se raccordent que si elles usent de la MÊME planche : une rue
// pavée qui rencontre un passage de planches s'arrête proprement en cul-de-sac
// plutôt que de se greffer sur un dessin qui n'a rien à voir.
function routeIci(carte, c, l, chemin) {
  return tuileDef(tuile(carte, c, l)).route === chemin;
}
// Les 4 bits du raccord (1 = N, 2 = E, 4 = S, 8 = O).
function masqueRoute(carte, c, l, chemin) {
  return (routeIci(carte, c, l - 1, chemin) ? 1 : 0)
    | (routeIci(carte, c + 1, l, chemin) ? 2 : 0)
    | (routeIci(carte, c, l + 1, chemin) ? 4 : 0)
    | (routeIci(carte, c - 1, l, chemin) ? 8 : 0);
}

// LE SOL SOUS UNE CASE QUI N'EN EST PAS UNE — une porte, un chemin. Il est
// normalement écrit dans la tuile (`dessous`) : la rue pavée se pose sur le
// dallage de la ville, point.
//
// ⚠ MAIS UNE PORTE N'IMPOSE PAS SA MATIÈRE (19/12/2026, signalé par Brioche :
// « les portes changent la texture du sol ? »). Elle le faisait : son
// `dessous` valait « le dallage de ville », donc une porte posée dans une
// paroi de roche y collait une tache de dallage. Une porte occupe forcément
// une case du plan — c'est son caractère qui déclenche le passage — mais elle
// peut prendre le sol de SON VOISINAGE au lieu d'en imposer un.
//
// `dessous: "auto"` compte les huit voisins qui ne sont pas de la même espèce
// et garde la matière la plus fréquente. Huit et pas quatre : une porte au
// coin d'un bâtiment n'a que deux voisins libres de côté, et doit trancher
// comme le reste du mur. À égalité, l'ordre de lecture décide — arbitraire
// mais stable, donc deux cases voisines ne clignoteront jamais l'une contre
// l'autre.
function solDessous(carte, c, l, def) {
  if (def.dessous !== "auto") return [TUILES[def.dessous], def.dessous];
  const comptes = new Map();
  for (let dl = -1; dl <= 1; dl++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dl) continue;
      const car = tuile(carte, c + dc, l + dl);
      const d = tuileDef(car);
      if (!d || d.porte || d.route === def.route || d.solide) continue;
      comptes.set(car, (comptes.get(car) ?? 0) + 1);
    }
  }
  let meilleur = null, n = 0;
  for (const [car, k] of comptes) if (k > n) { meilleur = car; n = k; }
  const car = meilleur ?? ".";
  return [TUILES[car], car];
}

// Au MILIEU d'une place (les 8 voisins sont du chemin), la croisée garderait ses
// quatre coins de pierre : on pose la case entièrement pavée à la place.
function routeEntouree(carte, c, l, chemin) {
  for (let dl = -1; dl <= 1; dl++) {
    for (let dc = -1; dc <= 1; dc++) {
      if ((dc || dl) && !routeIci(carte, c + dc, l + dl, chemin)) return false;
    }
  }
  return true;
}

// Peint UNE tuile d'après sa définition (style + couleurs) et ses voisins.
function dessinerTuile(ctx, carte, c, l) {
  const car = tuile(carte, c, l);
  const def = tuileDef(car);
  const x = c * TUILE, y = l * TUILE;

  // CHEMIN : on peint d'abord le sol qu'il recouvre (`dessous`), puis le ruban
  // par-dessus. Le sol, lui, est autotuilé normalement — et comme la case de
  // chemin appartient à son groupe, il passe dessous sans la moindre couture.
  if (def.route) {
    const chemin = def.route;
    const [sous, carSous] = solDessous(carte, c, l, def);
    if (sous) dessinerMatiere(ctx, carte, c, l, sous, x, y, carSous);
    const img = plancheDe(chemin);
    if (img) {
      // ⚠ SUR LA JONCTION, PAS AU MILIEU DE LA CASE. Une rue pavée occupe sa
      // case : son ruban est centré dessus. Une BORDURE, non — elle marque la
      // LIMITE entre deux cases. Peinte au centre, elle coupait une case en
      // deux au lieu de border quoi que ce soit, et la couture qu'elle devait
      // souligner passait à côté. On la décale donc d'une demi-case vers le
      // haut et vers la gauche : le ruban tombe alors pile sur le coin de la
      // case, c'est-à-dire sur la jonction. Le sol, lui, n'est pas décalé.
      const demi = def.surJonction ? TUILE / 2 : 0;
      dessinerRoute(ctx, img, x - demi, y - demi, TUILE,
        masqueRoute(carte, c, l, chemin), routeEntouree(carte, c, l, chemin));
      return;
    }
    if (sous) return;   // image pas encore là : le sol seul fait illusion
  }

  // MUR HAUT : une façade vue en 3/4, qui monte au-dessus de sa case. Le sol
  // passe dessous (une façade ne remplit pas sa case : elle monte).
  if (def.mur) {
    const img = plancheDe(def.mur);
    if (img) {
      const sous = TUILES[def.dessous];
      if (sous) dessinerMatiere(ctx, carte, c, l, sous, x, y, def.dessous);
      dessinerMurHaut(ctx, img, x, y, TUILE, masqueOuvert(carte, c, l));
      return;
    }
  }
  dessinerMatiere(ctx, carte, c, l, def, x, y);
}

// Les 4 bits des côtés OUVERTS d'une case de mur (1 = N, 2 = E, 4 = S, 8 = O) :
// un côté est ouvert quand le voisin n'est pas du mur. C'est ça qui décide de
// ce qu'on voit — une façade, un angle, ou le cœur du bloc. Hors carte = mur
// (le bord du monde est plein, on ne lui dessine pas de façade vers le vide).
function masqueOuvert(carte, c, l) {
  const moi = tuileDef(tuile(carte, c, l)).mur;
  const ouvert = (dc, dl) => tuileDef(tuile(carte, c + dc, l + dl)).mur !== moi;
  return (ouvert(0, -1) ? 1 : 0) | (ouvert(1, 0) ? 2 : 0)
    | (ouvert(0, 1) ? 4 : 0) | (ouvert(-1, 0) ? 8 : 0);
}

// Le dessin d'une MATIÈRE (sol, mur, porte…) à une case donnée : planche
// d'autotuilage si elle existe, peinture au code sinon.
// `carMasque` : le caractère à prendre pour calculer le voisinage, quand la
// matière dessinée n'est pas celle de la case (un sol posé SOUS un mur ou une
// rue, par exemple : il doit se raccorder aux sols voisins, pas au mur).
function dessinerMatiere(ctx, carte, c, l, def, x, y, carMasque = null) {
  const k = def.couleurs;

  // TEXTURE CONTINUE : une étendue sans bord ni répétition (le sol des mines).
  // Elle prime sur tout le reste — c'est le cas le plus simple : on découpe la
  // case dans l'image à la position de la case dans le monde.
  const texture = def.texture ? plancheDe(def.texture) : null;
  if (texture) {
    dessinerTextureSol(ctx, texture, x, y, TUILE, c, l);
    if (def.style === "mur" || def.style === "sol") peindreTheme(ctx, carte, c, l, x, y, def.style);
    return;
  }

  // Une image existe pour cette matière ? Elle prime sur la peinture au code.
  const planche = def.planche ? plancheDe(def.planche) : null;
  if (planche) {
    // `variantes` : environ une case sur cinq prend le remplissage de rechange
    // (tirage STABLE d'après la position → la case ne change jamais d'aspect).
    // Ne pas monter beaucoup plus haut : la variante porte souvent un détail
    // (fissure, caillou) TOUJOURS LE MÊME — trop fréquent, il redevient un motif.
    const varier = def.variantes === true && alea(c, l, 88) < 0.22;
    dessinerAutotuile(ctx, planche, x, y, TUILE, masqueVoisins(carte, c, l, carMasque), varier);
    // Les thèmes d'étage (cristal/glace/lave) se posent PAR-DESSUS l'image,
    // exactement comme par-dessus la peinture.
    if (def.style === "mur" || def.style === "sol") {
      peindreTheme(ctx, carte, c, l, x, y, def.style);
    }
    return;
  }

  if (def.style === "mur") { dessinerRoche(ctx, carte, c, l, x, y, k); peindreTheme(ctx, carte, c, l, x, y, "mur"); return; }
  if (def.style === "pierre-taillee") { dessinerPierreTaillee(ctx, carte, c, l, x, y, k); return; }

  // LES PORTES ne peignent plus RIEN d'elles-mêmes : juste le sol de la zone.
  // Leur repère au sol — le SEUIL — est dessiné à part, PAR-DESSUS tout le
  // décor, par `dessinerSeuils` (plus bas). Il le faut : une porte est
  // maintenant recouverte d'un grand dessin de corps de garde, et un tapis
  // peint ici disparaîtrait dessous.
  if (def.style === "porte") {
    // Le sol de son VOISINAGE, pas un dallage imposé (cf. `solDessous`).
    const [sousDef, sous] = solDessous(carte, c, l, def);
    dessinerMatiere(ctx, carte, c, l, sousDef ?? tuileDef("."), x, y, sous);
    return;
  }

  if (def.style === "mine") {
    ctx.fillStyle = k.fond;
    ctx.fillRect(x, y, TUILE, TUILE);
    ctx.fillStyle = k.cadre;
    ctx.fillRect(x, y, TUILE, 4);
    ctx.fillRect(x, y, 4, TUILE);
    ctx.fillRect(x + TUILE - 4, y, 4, TUILE);
    return;
  }

  dessinerSol(ctx, carte, c, l, x, y, k); // style "sol"
  peindreTheme(ctx, carte, c, l, x, y, "sol");
}

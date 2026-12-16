// POSER LES BÂTIMENTS ILLUSTRÉS sur une carte, et les faire passer derrière
// (ou devant) le héros.
//
// ── LE PRINCIPE : LA LIGNE DE BASE ──────────────────────────────────────────
// Dans un jeu vu de dessus, ce qui est plus BAS à l'écran est plus PRÈS, donc
// se dessine par-dessus. Un bâtiment n'a donc qu'un seul chiffre qui compte :
// sa LIGNE DE BASE, le bas de son image, là où les murs touchent le sol. Le
// héros dont les pieds sont plus bas que cette ligne passe devant ; plus haut,
// il passe derrière. C'est le même tri que pour les PNJ (`pieds`), et il est
// déjà en place dans jeu/principal.js — on se contente de lui fournir des
// entrées de plus.
//
// ── LES BÂTIMENTS À PLUSIEURS COUCHES ───────────────────────────────────────
// Une forge avec sa cour, une porte d'arène avec son parvis : il y a un bout
// de SOL JOUABLE à l'intérieur du dessin, et un muret devant. Il faut donc
// plusieurs entrées dans le tri :
//
//   la couche de FOND  → ligne de base = le HAUT de l'image
//                        (tout ce qui marche dans la cour passe devant elle)
//   chaque couche POSÉE → ligne de base = celle qu'elle déclare (`base`), ou
//                        le BAS de l'image par défaut — le cas du muret, qui
//                        recouvre tout ce qui est plus haut que lui.
//
// Un héros dans la cour tombe ENTRE les deux : dessiné après le fond, avant le
// muret — le muret lui cache les jambes. Un héros dans la rue, plus bas, est
// dessiné après les deux : il passe devant tout.
//
// DEUX NE SUFFISENT PAS dès qu'un MEUBLE se tient au milieu du décor. Le
// pupitre de l'hôtel des ventes en est le cas d'école : le commissaire doit se
// poster DERRIÈRE lui, et le joueur venir DEVANT. Il faut donc une couche de
// plus, entre les deux personnages — d'où `couches`, une liste, et plus un
// simple drapeau.
//
// Un bâtiment d'un seul tenant n'a qu'une entrée, à sa ligne de base : on ne
// peut pas entrer dedans, il n'y a donc rien à trancher.
//
// ── CE QUI BLOQUE ───────────────────────────────────────────────────────────
// Rien ici. Les collisions sont dessinées dans le PLAN de la zone avec le
// caractère `B` (cf. jeu/data/tuiles.js) : une empreinte solide qui ne dessine
// que le sol, donc entièrement cachée par l'illustration. Le dessin et le
// blocage restent ainsi indépendants — on peut laisser marcher le joueur sous
// un auvent ou derrière un pilier sans retoucher l'image.

import { batimentDef } from "../data/batiments.js";
import { COLLISIONS } from "../data/collisions.js";
import { tempsLueurs } from "../core/lueur.js";

const TUILE = 32;

// ---- Chargement -------------------------------------------------------------
// Les images sont chargées une fois et gardées. Tant qu'une n'est pas arrivée,
// le bâtiment n'est pas dessiné : on voit le sol, rien ne clignote et rien ne
// casse (son empreinte `B` bloque déjà le passage).
const images = new Map();

function imageDe(chemin) {
  let e = images.get(chemin);
  if (e) return e;
  const img = new Image();
  let fini;
  e = { img, pret: false, promesse: new Promise((r) => { fini = r; }) };
  images.set(chemin, e);
  img.onload = () => { e.pret = true; fini(true); };
  img.onerror = () => { console.error("⛔ bâtiment introuvable :", chemin); fini(false); };
  img.src = chemin;
  return e;
}

// Le chemin de la couche de devant : `forge-cour.png` → `forge-cour-devant.png`.
function cheminDevant(fichier) {
  return fichier.replace(/\.png$/, "-devant.png");
}

// ---- LES COUCHES D'UN BÂTIMENT ----------------------------------------------
// Un bâtiment peut être découpé en PLUSIEURS calques, chacun avec SA PROPRE
// profondeur. Deux suffisaient pour une cour (le fond, puis le muret) ; il en
// faut trois dès qu'un MEUBLE se tient au milieu du décor — le pupitre de
// l'hôtel des ventes, derrière lequel le commissaire doit se poster :
//
//      le fond (le bâtiment et son estrade)      ← tout au fond
//      le COMMISSAIRE
//      le pupitre                                 ← il lui cache les jambes
//      LE HÉROS, venu lui parler
//      le garde-corps de l'estrade                ← il cache les jambes du héros
//
// `couches` liste les calques POSÉS PAR-DESSUS le fond, du plus lointain au
// plus proche. Chacun donne sa `base` : la ligne, EN PIXELS DE L'IMAGE DU
// BÂTIMENT (comptés depuis son haut), à laquelle il se trie. Sans `base`, c'est
// le bas du dessin — le cas du muret, qui passe devant tout.
//
// `devant: true` reste le raccourci de l'ancien cas à deux couches.
function couchesDe(def) {
  if (def.couches) return def.couches;
  if (def.devant) return [{ fichier: cheminDevant(def.fichier) }];
  return [];
}

// ---- LES FEUX ---------------------------------------------------------------
// Les flammes, les lanternes, les fenêtres éclairées et la lave sont PEINTES
// DANS L'IMAGE : elles ne bougent pas d'un pixel. Ce qui les fait vivre, c'est
// la LUMIÈRE qu'on ajoute par-dessus, et qui, elle, respire.
//
// ── D'OÙ VIENT CETTE LUMIÈRE ────────────────────────────────────────────────
// Pas d'une liste de coordonnées écrite à la main : on les RELÈVE DANS LE
// DESSIN, une fois, au chargement. Un cœur de flamme est le seul endroit d'une
// illustration à la fois très CLAIR et franchement CHAUD — l'or des ornements
// est chaud mais jamais aussi clair, la pierre claire est claire mais pas
// chaude. On garde donc ces pixels-là, on les repeint en couleur de lumière,
// on les floute, et on obtient un calque de halo qui épouse exactement les
// feux du dessin. Un bâtiment neuf s'allume tout seul, sans rien à déclarer.
//
// ── POURQUOI ÇA A L'AIR VIVANT ──────────────────────────────────────────────
// Le calque est dessiné DEUX FOIS, en lumière ajoutée :
//   · un halo LARGE et lent, qui respire (la lueur qu'on voit sur les murs) ;
//   · un cœur SERRÉ et nerveux, qui bat vite et irrégulièrement (la flamme).
// L'irrégularité vient de trois oscillations de périodes qui ne tombent jamais
// juste ensemble : avec une seule, on voit tout de suite la machine.
const CHALEUR = { clarte: 0.78, ecart: 40 };  // ce qui compte comme « feu »
const COULEUR_FEU = [255, 186, 96];           // la lumière, pas la flamme
const FLOU = 7;                                // douceur du halo (plus = plus large)
const MARGE = 28;                              // débord du halo autour du dessin

const feux = new Map();   // chemin → { canvas, marge } | null

function calqueFeu(chemin, img) {
  if (feux.has(chemin)) return feux.get(chemin);
  let resultat = null;
  try {
    const L = img.naturalWidth, H = img.naturalHeight;
    const brut = document.createElement("canvas");
    brut.width = L; brut.height = H;
    const g = brut.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const image = g.getImageData(0, 0, L, H);
    const p = image.data;
    let trouve = 0;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], v = p[i + 1], b = p[i + 2], a = p[i + 3];
      const m = Math.max(r, v, b) / 255;
      if (a > 200 && m > CHALEUR.clarte && r >= v && v >= b && r - b > CHALEUR.ecart) {
        // Force proportionnelle à l'excès de clarté : le cœur blanc d'une
        // flamme pèse plus que le bord orangé.
        const f = Math.min(1, (m - CHALEUR.clarte) / (1 - CHALEUR.clarte));
        p[i] = COULEUR_FEU[0]; p[i + 1] = COULEUR_FEU[1]; p[i + 2] = COULEUR_FEU[2];
        p[i + 3] = Math.round(255 * f);
        trouve++;
      } else {
        p[i + 3] = 0;
      }
    }
    if (trouve) {
      g.putImageData(image, 0, 0);
      resultat = flouter(brut, FLOU, MARGE);
    }
  } catch (e) {
    // Un canvas « sali » par une image d'une autre origine refuse getImageData.
    // Ça n'arrive pas en local ni sur Pages, mais mieux vaut un bâtiment sans
    // halo qu'un bâtiment qui ne se dessine plus.
    console.error("⛔ lumière des feux impossible à relever :", chemin, e);
  }
  feux.set(chemin, resultat);
  return resultat;
}

// Flou bon marché : on réduit fort, puis on ré-agrandit en lissant. Deux passes
// valent mieux qu'une — une seule laisse des arêtes carrées sur les gros halos.
function flouter(src, facteur, marge) {
  const L = src.width + marge * 2, H = src.height + marge * 2;
  let courant = src, decalage = marge;
  for (let passe = 0; passe < 2; passe++) {
    const petit = document.createElement("canvas");
    petit.width = Math.max(1, Math.round(L / facteur));
    petit.height = Math.max(1, Math.round(H / facteur));
    const pg = petit.getContext("2d");
    pg.imageSmoothingEnabled = true;
    pg.drawImage(courant, decalage / facteur, decalage / facteur,
                 courant.width / facteur, courant.height / facteur);
    const grand = document.createElement("canvas");
    grand.width = L; grand.height = H;
    const gg = grand.getContext("2d");
    gg.imageSmoothingEnabled = true;
    gg.drawImage(petit, 0, 0, L, H);
    courant = grand; decalage = 0;
  }
  return { canvas: courant, marge };
}

// ---- LA FUMÉE ---------------------------------------------------------------
// La fumée des cheminées est peinte dans le dessin, comme les flammes. Mais
// contrairement à une flamme, une fumée IMMOBILE se remarque tout de suite :
// elle est censée monter et se dissiper.
//
// L'importeur en sort un calque à part (`<nom>-fumee.png`, cf.
// outils/importer_batiment.py). Le jeu le dessine DEUX FOIS, décalés d'une
// demi-période, chacun qui MONTE, DÉRIVE un peu de côté, GROSSIT et S'EFFACE.
// Chaque bouffée naît transparente juste au-dessus du conduit : elle ne double
// donc jamais la fumée peinte, elle en sort.
const FUMEE = {
  periode: 5.2,   // secondes pour un cycle complet
  montee: 26,     // de combien elle s'élève, en pixels
  derive: 9,      // et de combien elle part sur le côté (le vent de la cité)
  grossit: 0.18,  // elle s'étale en montant
  force: 0.5,     // opacité maximale
};

function dessinerFumee(ctx, image, x, haut, decalage) {
  const t = tempsLueurs() + decalage;
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const p = ((t / FUMEE.periode) + i * 0.5) % 1;      // 0 → 1 sur un cycle
    // Enveloppe : née de rien, pleine au tiers du trajet, éteinte en haut.
    const a = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 1.4;
    if (a <= 0.01) continue;
    const k = 1 + FUMEE.grossit * p;
    const L = image.naturalWidth * k, H = image.naturalHeight * k;
    ctx.globalAlpha = FUMEE.force * a;
    ctx.drawImage(image,
      x - (L - image.naturalWidth) / 2 + FUMEE.derive * p,
      haut - (H - image.naturalHeight) / 2 - FUMEE.montee * p,
      L, H);
  }
  ctx.restore();
}

// Trois oscillations de périodes incommensurables : jamais deux battements
// identiques, donc l'œil n'y voit pas de boucle.
function flamme(decalage) {
  const t = tempsLueurs() + decalage;
  return 0.5
    + 0.26 * Math.sin(t * 6.1)
    + 0.14 * Math.sin(t * 11.3)
    + 0.10 * Math.sin(t * 2.7);
}
function souffle(decalage) {
  const t = tempsLueurs() + decalage;
  return 0.5 + 0.35 * Math.sin(t * 1.7) + 0.15 * Math.sin(t * 0.9 + decalage);
}

// Pose la lumière d'un bâtiment, en LUMIÈRE AJOUTÉE (elle s'ajoute au décor au
// lieu de le recouvrir — sinon ce serait de la peinture orange, pas une lueur).
// `force` monte la nuit : c'est le même feu, c'est la nuit qui change.
function dessinerFeux(ctx, chemin, img, x, y, decalage, force) {
  const calque = calqueFeu(chemin, img);
  if (!calque) return;
  const { canvas, marge } = calque;
  const ax = Math.round(x) - marge, ay = Math.round(y) - marge;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // 1. le halo large et lent : la lueur posée sur les murs alentour
  ctx.globalAlpha = force * (0.19 + 0.07 * souffle(decalage));
  ctx.drawImage(canvas, ax, ay);
  // 2. le cœur serré et nerveux : la flamme elle-même. Dessiné plus petit et
  //    recentré, pour que le battement se voie SUR la flamme et pas sur tout
  //    le mur.
  //    ⚠ AMPLITUDE FAIBLE, ET C'EST VOULU. Au premier essai elle valait le
  //    double : à l'écran, ce n'était plus une flamme qui danse mais TOUT LE
  //    BÂTIMENT qui clignote, fenêtres comprises. Une flamme, de loin, ça
  //    frémit — ça ne fait pas de l'orage.
  const k = 0.55;
  const dx = canvas.width * (1 - k) / 2, dy = canvas.height * (1 - k) / 2;
  ctx.globalAlpha = force * (0.10 + 0.17 * flamme(decalage));
  ctx.drawImage(canvas, ax + dx, ay + dy, canvas.width * k, canvas.height * k);
  ctx.restore();
}

// Met en file toutes les images dont une zone a besoin. À appeler au chargement
// de la zone ; renvoie une promesse (utile aux pages de test, qui attendent
// avant de capturer — le jeu, lui, dessine sans attendre).
export function prechargerBatiments(zone) {
  const attentes = [];
  for (const pose of zone?.batiments ?? []) {
    const def = batimentDef(pose.id);
    if (!def) { console.error("⛔ bâtiment inconnu dans le plan :", pose.id); continue; }
    attentes.push(imageDe(def.fichier).promesse);
    for (const c of couchesDe(def)) attentes.push(imageDe(c.fichier).promesse);
  }
  return Promise.all(attentes);
}

// ---- Pose -------------------------------------------------------------------
// Renvoie les entrées `{ pieds, dessiner }` à verser dans le tri par profondeur
// de jeu/principal.js, exactement comme les PNJ.
//
// Dans le plan, `colonne` / `ligne` d'une pose désignent la case du COIN BAS
// GAUCHE du dessin : son bord gauche épouse le bord gauche de la colonne, et sa
// ligne de base le BAS de la rangée. Un bâtiment se place donc en montrant du
// doigt sa dernière rangée d'empreinte — celle contre laquelle on vient buter.
// ⚠ TOUT EST ROGNÉ À LA CARTE. Une porte latérale se pose À CHEVAL sur le bord
// pour avoir l'air ACCROCHÉE à la muraille plutôt que posée à côté : sa moitié
// extérieure doit donc être coupée net par le bord du monde, exactement comme
// le sont les tuiles. Sans ce rognage, on verrait un bout de corps de garde
// flotter dans le noir hors de la carte.
function bornerALaCarte(ctx, carte) {
  if (!carte) return false;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, carte.largeurPx, carte.hauteurPx);
  ctx.clip();
  return true;
}

// LA COUCHE D'UNE POSE (`couche` dans `batiments` de la zone, cf. data/zones.js).
//
// Par défaut tout se trie à la PROFONDEUR : le héros passe devant ce dont la
// ligne de base est plus haute que ses pieds, derrière le reste. C'est le bon
// réglage pour un bâtiment — mais pas pour tout. Un feuillage, une arche, une
// bannière tendue au-dessus de la rue doivent passer devant le héros OÙ QU'IL
// SOIT ; un fond de falaise doit rester derrière lui de même.
//
// D'où une couche par pose, le héros étant la couche 0 : négatif = toujours
// DERRIÈRE lui, positif = toujours DEVANT. On trie d'abord par couche, puis
// par profondeur à l'intérieur d'une couche — un décor de premier plan garde
// donc sa propre profondeur par rapport aux autres décors de premier plan.
//
// ⚠ À MANIER AVEC PARCIMONIE. Une couche ≠ 0, c'est renoncer à la profondeur :
// en +1 le décor cache le héros même quand il passe devant, en −1 le héros
// marche par-dessus même quand il passe derrière. C'est fait pour des éléments
// PLATS (feuillage, voiles, parapets, fond de paroi), pas pour des bâtiments.
// De combien décaler un dessin de `largeur` pixels pour qu'il soit centré sur
// les cases qu'il occupe. Toujours NÉGATIF ou nul : le dessin remonte vers la
// gauche de la moitié de ce qui dépasse. Exporté parce que l'éditeur de carte
// doit poser EXACTEMENT au même endroit que le jeu — sinon on dessinerait une
// ville à un pixel près de ce qu'on verrait en y jouant.
// LES OBSTACLES D'UNE ZONE, en pixels du monde (16/12/2026).
//
// Le héros se déplace AU PIXEL, mais le blocage d'un bâtiment était peint en
// cases de 32 px (le `B` du plan) : frôler une façade l'arrêtait jusqu'à une
// demi-case trop tôt, contre un mur invisible — d'autant plus voyant que le
// dessin, lui, est centré sur ses cases et ne s'aligne pas sur la grille.
//
// Chaque bâtiment porte donc sa vraie forme (data/collisions.js, calculée
// depuis son dessin par outils/calculer_collisions.py, retouchable au pinceau
// dans l'éditeur). On la pose ici à l'endroit du bâtiment, dans le même repère
// que la fontaine, le coffre et les PNJ — `obstaclesVille` les met bout à bout
// et `mettreAJourHeros` teste le tout de la même façon.
//
// ⚠ La forme est en pixels de l'IMAGE : elle suit donc l'échelle de la pose et
// son décalage, comme le dessin. Une maison posée à 50 % bloque à 50 %.
// La boîte d'un bâtiment EN CASES, ou null si son dessin n'est pas encore
// chargé (on ne connaît alors pas sa taille) ou s'il n'a pas de forme fine —
// dans ce cas le `B` du plan reste la seule vérité, comme avant.
export function boiteBatiment(pose) {
  const def = batimentDef(pose?.id);
  if (!def || !COLLISIONS[pose.id]?.length) return null;
  const img = imageDe(def.fichier);
  if (!img.pret) return null;
  const e = pose.echelle ?? 1;
  const L = img.img.naturalWidth * e, H = img.img.naturalHeight * e;
  const x0 = pose.colonne * TUILE + centrageX(L) + (pose.decalage?.x ?? 0);
  const bas = (pose.ligne + 1) * TUILE + (pose.decalage?.y ?? 0);
  return {
    c0: Math.floor(x0 / TUILE), c1: Math.ceil((x0 + L) / TUILE) - 1,
    l0: Math.floor((bas - H) / TUILE), l1: Math.ceil(bas / TUILE) - 1,
  };
}

export function obstaclesDesBatiments(zone) {
  const out = [];
  for (const pose of zone?.batiments ?? []) {
    const def = batimentDef(pose.id);
    if (!def) continue;
    const rects = COLLISIONS[pose.id];
    if (!rects?.length) continue;
    const img = imageDe(def.fichier);
    if (!img.pret) continue;          // pas encore chargée : rien à bloquer
    const e = pose.echelle ?? 1;
    const x0 = pose.colonne * TUILE + centrageX(img.img.naturalWidth * e)
             + (pose.decalage?.x ?? 0);
    const haut = (pose.ligne + 1) * TUILE + (pose.decalage?.y ?? 0)
               - img.img.naturalHeight * e;
    for (const [rx, ry, rw, rh] of rects)
      out.push({ x: x0 + rx * e, y: haut + ry * e, w: rw * e, h: rh * e });
  }
  return out;
}

export function centrageX(largeur) {
  const reste = ((largeur % TUILE) + TUILE) % TUILE;
  return reste ? -Math.round(reste / 2) : 0;
}

export function acteursBatiments(ctx, zone, nuit = false, carte = null) {
  const acteurs = [];
  const force = nuit ? 1 : 0.62;   // le même feu ; c'est la nuit qui change
  for (const pose of zone?.batiments ?? []) {
    const def = batimentDef(pose.id);
    if (!def) continue;
    const fond = imageDe(def.fichier);
    if (!fond.pret) continue;
    const e0 = pose.echelle ?? 1;
    // ── CENTRÉ SUR LES CASES QU'IL COUVRE (décision de Brioche, 16/12/2026) ──
    // Les dessins sont rognés au plus juste, et leur largeur n'est presque
    // jamais un multiple de 32 : une maison de 374 px fait 11,69 cases. Posée
    // par son bord GAUCHE sur une case, elle s'arrêtait donc à 0,69 case dans
    // la douzième — son mur droit coupait une case en deux, et le bâtiment
    // paraissait décalé sur le quadrillage. Un seul côté portait tout l'écart.
    //
    // On répartit maintenant ce reste des DEUX CÔTÉS : le dessin est centré
    // dans le nombre entier de cases qu'il occupe. Il déborde encore (on ne
    // peut pas faire tenir 11,69 cases dans 12 sans toucher au dessin), mais
    // d'une demi-moitié de chaque côté au lieu du tout d'un seul — et c'est ce
    // qui se voit.
    //
    // `decalage` (en pixels, facultatif) permet de reprendre la main dessus,
    // bâtiment par bâtiment : il se règle aux flèches du clavier dans
    // l'éditeur. Il s'ajoute au centrage, il ne le remplace pas.
    const x = pose.colonne * TUILE + centrageX(fond.img.naturalWidth * e0)
              + (pose.decalage?.x ?? 0);
    const bas = (pose.ligne + 1) * TUILE + (pose.decalage?.y ?? 0);
    // Chaque bâtiment bat à son propre rythme : deux braseros voisins qui
    // clignotent ensemble, ça fait une guirlande, pas du feu.
    const dephasage = (pose.colonne * 0.37 + pose.ligne * 0.91) % 10;
    // Toutes les couches du dessin partagent la couche de la POSE : elles
    // gardent leur ordre entre elles (par profondeur), et l'ensemble se place
    // devant ou derrière le héros d'un bloc.
    const couche = pose.couche ?? 0;

    // L'ÉCHELLE de la pose (`echelle`, 1 par défaut) : le même dessin posé
    // plus petit. Elle n'est pas appliquée image par image mais par une
    // TRANSFORMATION du contexte, ancrée au coin bas gauche du dessin — tout
    // ce qui se peint dans ce repère suit tout seul, feux et fumée compris,
    // sans qu'aucune de ces fonctions ait à connaître l'échelle.
    //
    // ⚠ CE N'EST PAS LA BONNE FAÇON DE FAIRE UN PETIT BÂTIMENT. Réduire à
    // l'affichage, c'est rééchantillonner un dessin déjà réduit une fois à
    // l'import : les pixels s'adoucissent. Pour une taille qu'on garde, le
    // propre est de réimporter depuis la source (outils/importer_batiment.py),
    // qui redescend du grand format d'un seul coup. L'échelle est là pour
    // ESSAYER vite, et pour les décors secondaires.
    const e = e0;
    const hFond = fond.img.naturalHeight * e;
    const haut = bas - hFond;
    const dansLeRepere = (f) => {
      const borne = bornerALaCarte(ctx, carte);
      ctx.save();
      ctx.translate(x, bas);
      ctx.scale(e, e);
      // Au ratio 1 on garde le rendu net du jeu ; en dessous, le lissage vaut
      // mieux que le plus-proche-voisin, qui fait des rangées de pixels
      // inégales — une marche sur deux deux fois plus haute que l'autre.
      ctx.imageSmoothingEnabled = e !== 1;
      f(0, -fond.img.naturalHeight);
      ctx.restore();
      if (borne) ctx.restore();
    };

    const couches = couchesDe(def);
    // Sans couche posée par-dessus, le bâtiment est d'un seul tenant : il se
    // trie à sa vraie ligne de base, et personne ne peut passer dedans.
    // Avec des couches, le fond part TOUT AU FOND (ligne de base = son haut) :
    // tout ce qui marche à l'intérieur du dessin passe devant lui.
    acteurs.push({ couche, pieds: couches.length ? haut : bas, dessiner: () => {
      dansLeRepere((x0, y0) => {
        ctx.drawImage(fond.img, x0, y0);
        dessinerFeux(ctx, def.fichier, fond.img, x0, y0, dephasage, force);
      });
    } });
    couches.forEach((sous, i) => {
      const image = imageDe(sous.fichier);
      if (!image.pret) return;
      const pieds = sous.base == null ? bas : haut + sous.base * e;
      acteurs.push({ couche, pieds, dessiner: () => {
        dansLeRepere((x0, y0) => {
          if (sous.fumee) dessinerFumee(ctx, image.img, x0, y0, dephasage);
          else {
            ctx.drawImage(image.img, x0, y0);
            // Les braseros du muret, la lanterne du pupitre : leur lumière est
            // sur LEUR couche, sinon elle passerait derrière ce qu'elle éclaire.
            dessinerFeux(ctx, sous.fichier, image.img, x0, y0, dephasage + 1.3 * (i + 1), force);
          }
        });
      } });
    });
  }
  return acteurs;
}

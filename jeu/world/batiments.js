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

// ---- L'EAU ------------------------------------------------------------------
// Même principe que les feux : l'eau est PEINTE DANS LE DESSIN, on ne la
// repeint pas. Ce qu'on ajoute, c'est la LUMIÈRE qui court dessus — et c'est
// elle qui donne le mouvement. Une fontaine immobile se remarque encore plus
// qu'une cheminée sans fumée : de l'eau qui tombe sans bouger, l'œil le voit
// tout de suite.
//
// ── ON RELÈVE L'EAU DANS LE DESSIN ──────────────────────────────────────────
// Pas de coordonnées écrites à la main. Un pixel d'eau est TURQUOISE : son
// vert dépasse nettement son rouge, et son bleu suit. C'est ce qui le sépare
// proprement du reste du dessin — mesuré sur la fontaine : l'eau a v−r de +30
// à +41, la pierre mauve +4, l'or −49. Aucun recouvrement.
//
// ── DEUX EAUX, QUI NE BOUGENT PAS PAREIL ────────────────────────────────────
// Un jet qui TOMBE et une nappe qui ONDULE, c'est deux mouvements opposés :
// vertical et rapide d'un côté, horizontal et lent de l'autre. Les mélanger
// donnerait un bassin qui a l'air de couler par le fond.
//
// On les sépare par la FORME, pas par la couleur (elles ont la même) : un jet
// est FIN ET HAUT — un ruban vertical de quelques pixels de large. La nappe
// est large. Chaque pixel d'eau regarde donc la longueur de la plage d'eau à
// laquelle il appartient, en largeur et en hauteur : fin en largeur et long en
// hauteur = jet, tout le reste = nappe.
// ⚠ DEUX FLUIDES, LE MÊME MÉCANISME. L'eau d'une fontaine et la lave d'une
// forge posent exactement le même problème : une coulée peinte qui ne bouge
// pas se remarque tout de suite. Elles ne diffèrent que par trois choses —
// la couleur qu'on relève dans le dessin, la couleur de lumière qu'on ajoute,
// et la vitesse. Tout le reste (la séparation jet / nappe par la forme, le
// découpage du motif à la forme du fluide, le recadrage des calques) est
// commun, et il serait absurde de l'écrire deux fois.
const FLUIDES = {
  eau: {
    // TURQUOISE : le vert dépasse nettement le rouge, le bleu suit. Mesuré sur
    // la fontaine : l'eau a v−r de +30 à +41, la pierre mauve +4, l'or −49.
    dedans: (r, v, b) => v - r > 18 && b >= v - 8,
    // La lumière ajoutée est turquoise, pas blanche : du blanc sur de l'eau
    // verte la décolore, et le reflet se met à ressembler à de la vapeur.
    couleur: [150, 214, 255],
    jetPas: 13, jetVitesse: 54, jetForce: 0.34,
    nappePas: 29, nappeVitesse: 9, nappeForce: 0.17,
  },
  lave: {
    // INCANDESCENTE. Trois mesures, et c'est la DEUXIÈME qui fait tout le
    // travail — les deux autres seules ne suffisent pas :
    //   · très claire, mais une fenêtre éclairée l'est aussi ;
    //   · très rouge face au bleu, mais la tuile du toit l'est aussi — au
    //     premier essai, TOUT LE TOIT se mettait à couler ;
    //   · **vert bien au-dessus du bleu** : c'est ça, une orange saturée.
    //     Mesuré sur la forge — la lave est à r225 v122 b10, soit v−b de
    //     +112 ; la tuile rouge à r139 v65 b58, soit +7 ; l'or à +26.
    // Le dernier écart (r−v) écarte le jaune pâle d'une vitre éclairée.
    dedans: (r, v, b) => Math.max(r, v, b) > 200 && v - b > 80 && r - v > 55,
    couleur: [255, 186, 96],
    // Plus lente que l'eau, et plus marquée : la lave est épaisse, elle
    // avance. Une lave qui file comme un jet d'eau fait du sirop pressé.
    jetPas: 20, jetVitesse: 22, jetForce: 0.30,
    nappePas: 26, nappeVitesse: 20, nappeForce: 0.26,
  },
};
const EAU = {
  trouMax: 3,        // trous refermés dans une rangée (cf. plus bas)
  jetLarge: 0.10,    // au-delà de ce ratio de la largeur du dessin, plus un jet
  jetHaut: 15,       // ... et il doit faire au moins ça de haut
  // ⚠ UNE COULÉE EST UNE GRANDE PLAGE, PAS UN CONFETTI. Sur la forge, le
  // relevé de la lave attrapait aussi les SIX FENÊTRES ÉCLAIRÉES de la maison
  // (une centaine de pixels chacune) et 129 miettes de dorure — un tiers du
  // relevé. Une fenêtre de 13 px de large traversée par un motif de 26 px, ça
  // ne coule pas : ça clignote. Aucune couleur ne les sépare de la lave (c'est
  // la même orange), mais la TAILLE, oui : l'aqueduc fait 1428 px, le four
  // 672, les fenêtres 119 au mieux. On jette donc les taches trop petites.
  // La fontaine n'y perd rien : son eau est une seule tache de 7416 px.
  tacheMin: 200,
  // ⚠ LA HOULE DOIT SE DÉPLACER, PAS RESPIRER. Au premier essai la bande d'eau
  // faisait 44 px pour un bassin de 192 : à peine quatre crêtes sur toute la
  // largeur, donc un dégradé si large que c'était TOUT LE BASSIN qui
  // s'éclaircissait et s'assombrissait ensemble. On voyait une lampe qu'on
  // monte et qu'on baisse, pas de l'eau. Les pas de `FLUIDES` viennent de là.
};

const eaux = new Map();   // "chemin/fluide" → { jet, nappe } | null

// Les longueurs de plage, dans un sens ou dans l'autre : pour chaque pixel
// marqué, la longueur de la suite ininterrompue à laquelle il appartient.
function plages(masque, L, H, vertical) {
  const out = new Int32Array(L * H);
  const lignes = vertical ? L : H, pas = vertical ? L : 1, saut = vertical ? 1 : L;
  const long = vertical ? H : L;
  for (let i = 0; i < lignes; i++) {
    let k = 0;
    while (k < long) {
      const d = i * saut + k * pas;
      if (!masque[d]) { k++; continue; }
      let n = 0;
      while (k + n < long && masque[i * saut + (k + n) * pas]) n++;
      for (let j = 0; j < n; j++) out[i * saut + (k + j) * pas] = n;
      k += n;
    }
  }
  return out;
}

function calqueEau(chemin, img, nom) {
  const f = FLUIDES[nom];
  const cle = `${chemin}/${nom}`;
  if (eaux.has(cle)) return eaux.get(cle);
  let resultat = null;
  try {
    const L = img.naturalWidth, H = img.naturalHeight;
    const brut = document.createElement("canvas");
    brut.width = L; brut.height = H;
    const g = brut.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const p = g.getImageData(0, 0, L, H).data;

    // 1. QUI EST DE L'EAU, et avec quelle force. Les crêtes claires peintes
    //    dans le dessin (les rides, l'écume au pied d'un jet) brillent plus
    //    que le fond du bassin : elles doivent aussi scintiller plus.
    const eau = new Uint8Array(L * H), force = new Float32Array(L * H);
    for (let i = 0, k = 0; i < p.length; i += 4, k++) {
      const r = p[i], v = p[i + 1], b = p[i + 2];
      if (p[i + 3] > 200 && f.dedans(r, v, b)) {
        eau[k] = 1;
        force[k] = Math.min(1, 0.45 + (Math.max(r, v, b) / 255 - 0.45) * 1.4);
      }
    }
    // 2. ON REFERME LES PETITS TROUS. Les reflets les plus clairs des rides
    //    sont presque blancs : leur vert ne dépasse plus leur rouge, et ils
    //    passaient donc à travers le filtre. Résultat, des pointillés morts au
    //    milieu du bassin — et surtout des plages coupées en deux, donc des
    //    bouts de nappe pris pour des jets. Trois pixels de trou suffisent.
    for (let y = 0; y < H; y++) {
      for (let x = 1; x < L - 1; x++) {
        const k = y * L + x;
        if (eau[k] || !eau[k - 1]) continue;
        let n = 0;
        while (n < EAU.trouMax && x + n < L && !eau[y * L + x + n]) n++;
        if (n < EAU.trouMax && x + n < L && eau[y * L + x + n]) {
          for (let j = 0; j < n; j++) { eau[k + j] = 1; force[k + j] = 0.9; }
        }
      }
    }
    // 2 bis. ON JETTE LES TACHES TROP PETITES (cf. `EAU.tacheMin`). On parcourt
    //    chaque tache d'un seul tenant (4 voisins) avec une pile — pas de
    //    récursion : sur une grande coulée, elle déborderait.
    const pile = new Int32Array(eau.length);   // les pixels encore à visiter
    const liste = new Int32Array(eau.length);  // les pixels de la tache en cours
    const vu = new Uint8Array(eau.length);
    for (let d = 0; d < eau.length; d++) {
      if (!eau[d] || vu[d]) continue;
      let n = 0, sommet = 0;
      pile[sommet++] = d; vu[d] = 1;
      while (sommet) {
        const k = pile[--sommet];
        liste[n++] = k;
        const x = k % L;
        if (x > 0 && eau[k - 1] && !vu[k - 1]) { vu[k - 1] = 1; pile[sommet++] = k - 1; }
        if (x < L - 1 && eau[k + 1] && !vu[k + 1]) { vu[k + 1] = 1; pile[sommet++] = k + 1; }
        if (k >= L && eau[k - L] && !vu[k - L]) { vu[k - L] = 1; pile[sommet++] = k - L; }
        if (k + L < eau.length && eau[k + L] && !vu[k + L]) { vu[k + L] = 1; pile[sommet++] = k + L; }
      }
      if (n < EAU.tacheMin) for (let j = 0; j < n; j++) eau[liste[j]] = 0;
    }
    if (!eau.some(Boolean)) { eaux.set(cle, null); return null; }

    // 3. JET OU NAPPE : par la forme de la plage, cf. l'en-tête.
    const large = plages(eau, L, H, false), haut = plages(eau, L, H, true);
    const maxJet = Math.max(4, Math.round(L * EAU.jetLarge));
    // ⚠ CHAQUE CALQUE EST RECADRÉ SUR SON EAU, pas sur le dessin entier. Sur
    // la fontaine, l'eau n'occupe qu'un cinquième de l'image : garder deux
    // calques pleine taille, c'est repeindre quatre fois trop de pixels
    // soixante fois par seconde. Mesuré avant/après sur la même machine :
    // 1,24 ms par image → 0,4 ms. On retient donc le coin (`dx`, `dy`) pour
    // reposer le calque exactement d'où il vient.
    const faire = (estJet) => {
      let x0 = L, y0 = H, x1 = -1, y1 = -1;
      const sien = new Uint8Array(eau.length);
      for (let k = 0; k < eau.length; k++) {
        if (!eau[k]) continue;
        const jet = large[k] <= maxJet && haut[k] >= EAU.jetHaut;
        if (jet !== estJet) continue;
        sien[k] = 1;
        const x = k % L, y = (k / L) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      if (x1 < 0) return null;
      const l = x1 - x0 + 1, h = y1 - y0 + 1;
      const c = document.createElement("canvas");
      c.width = l; c.height = h;
      const cg = c.getContext("2d");
      const im = cg.createImageData(l, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < l; x++) {
          const k = (y + y0) * L + x + x0;
          if (!sien[k]) continue;
          const j = (y * l + x) * 4;
          im.data[j] = f.couleur[0];
          im.data[j + 1] = f.couleur[1];
          im.data[j + 2] = f.couleur[2];
          im.data[j + 3] = Math.round(255 * force[k]);
        }
      }
      cg.putImageData(im, 0, 0);
      return { canvas: c, dx: x0, dy: y0, scratch: null };
    };
    resultat = { jet: faire(true), nappe: faire(false) };
    if (!resultat.jet && !resultat.nappe) resultat = null;
  } catch (e) {
    // Un canvas « sali » par une image d'une autre origine refuse getImageData.
    // Mieux vaut une fontaine immobile qu'une fontaine qui ne se dessine plus.
    console.error(`⛔ ${nom} impossible à relever :`, chemin, e);
  }
  eaux.set(cle, resultat);
  return resultat;
}

// LES DEUX MOTIFS QUI DÉFILENT. Ce ne sont pas des images d'eau : ce sont des
// bandes de lumière douces. Posées SUR l'eau du dessin (et seulement sur elle),
// elles donnent le mouvement ; posées ailleurs elles ne feraient qu'un voile.
const motifs = new Map();
let atelier = null;   // le contexte qui fabrique les motifs, et lui seul
function motif(pas, vertical) {
  const cle = `${pas}/${vertical}`;
  if (motifs.has(cle)) return motifs.get(cle);
  const c = document.createElement("canvas");
  c.width = vertical ? 1 : pas; c.height = vertical ? pas : 1;
  const g = c.getContext("2d");
  const im = g.createImageData(c.width, c.height);
  for (let i = 0; i < pas; i++) {
    // Une crête nette et un long creux : une sinusoïde pure fait un dégradé
    // qui respire, pas une bande qui passe. La puissance resserre la crête.
    const a = Math.sin((i / pas) * Math.PI * 2) * 0.5 + 0.5;
    im.data[i * 4] = 255; im.data[i * 4 + 1] = 255; im.data[i * 4 + 2] = 255;
    im.data[i * 4 + 3] = Math.round(255 * a ** 2.2);
  }
  g.putImageData(im, 0, 0);
  atelier ??= document.createElement("canvas").getContext("2d");
  const m = atelier.createPattern(c, "repeat");
  motifs.set(cle, m);
  return m;
}

// Fait courir la lumière sur l'eau d'un bâtiment. `decalage` décale la phase :
// deux fontaines voisines ne doivent pas onduler au même instant.
function dessinerEau(ctx, chemin, img, x, y, decalage, nom) {
  const f = FLUIDES[nom];
  const calque = calqueEau(chemin, img, nom);
  if (!calque) return;
  const t = tempsLueurs() + decalage;

  const passe = (couche, pas, vitesse, force, vertical) => {
    if (!couche) return;
    const { canvas: masque, dx, dy } = couche;
    const L = masque.width, H = masque.height;
    // Un canvas de travail PAR COUCHE, gardé : on y découpe le motif à la
    // forme de l'eau (`source-in`), puis on pose le tout sur la scène. Le
    // recréer à chaque image coûterait soixante allocations par seconde.
    const bloc = couche.scratch ??= document.createElement("canvas");
    if (bloc.width !== L) { bloc.width = L; bloc.height = H; }
    const g = bloc.getContext("2d");
    g.clearRect(0, 0, L, H);
    g.globalCompositeOperation = "source-over";
    g.drawImage(masque, 0, 0);
    // `source-in` : ce qu'on peint maintenant ne tient QUE là où il y a de
    // l'eau. C'est ce qui empêche la lumière de déborder sur la pierre.
    g.globalCompositeOperation = "source-in";
    // ⚠ LE SIGNE DÉCIDE DU SENS, et je l'avais mis à l'envers : l'eau de la
    // fontaine REMONTAIT ses jets (signalé par Brioche). `translate` décale le
    // repère, donc un décalage POSITIF fait descendre le motif. Négatif, les
    // bandes claires grimpaient le long du jet — et de l'eau qui remonte, ça
    // se voit tout de suite, même du coin de l'œil.
    const d = (t * vitesse) % pas;
    g.save();
    g.translate(vertical ? 0 : d, vertical ? d : 0);
    g.fillStyle = motif(pas, vertical);
    g.fillRect(vertical ? 0 : -d - pas, vertical ? -d - pas : 0, L + 2 * pas, H + 2 * pas);
    g.restore();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = force;
    ctx.drawImage(bloc, x + dx, y + dy);
    ctx.restore();
  };

  // Le jet TOMBE : bandes serrées, vite, à la verticale.
  passe(calque.jet, f.jetPas, f.jetVitesse, f.jetForce, true);
  // La nappe ONDULE : houle large, lente, de côté. Son amplitude respire en
  // plus, très doucement — sinon la dérive seule fait tapis roulant.
  passe(calque.nappe, f.nappePas, f.nappeVitesse,
        f.nappeForce * (0.88 + 0.12 * Math.sin(t * 0.9 + decalage)), false);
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
// ══════════════════════════════════════════════════════════════════════
// LE BLOCAGE FIN D'UN BÂTIMENT — sa forme, au pixel
//
// Il y a DEUX blocages dans ce jeu, et ils ne font pas le même métier
// (décision de Brioche, 19/12/2026) :
//
//   · le blocage de la CARTE — des cases entières, peintes à la main dans
//     l'éditeur, qui appartiennent à la carte. Du gros œuvre : fermer une
//     ruelle, murer un fond de place. Rien ne le calcule, rien ne le
//     recalcule (cf. le pavé en tête de `world/carte.js`) ;
//
//   · le blocage FIN, ici — la forme du bâtiment en rectangles de pixels,
//     peinte au pinceau dans l'éditeur. Il est attaché au BÂTIMENT, pas à la
//     carte : réglé une fois, il vaut pour toutes ses poses, dans tous les
//     quartiers. C'est lui qui permet de bloquer précisément une partie d'un
//     dessin — un comptoir, un pilier — et de laisser passer le reste.
//
// Les deux s'ADDITIONNENT : une case rouge arrête le héros, un rectangle fin
// aussi. Le `B` du plan n'est plus neutralisé sous un bâtiment comme il
// l'était entre le 16 et le 19/12 : puisque les cases sont maintenant peintes
// à la main, elles disent ce que Brioche veut, et il n'y a rien à corriger.
//
// ⚠ La forme vient de `data/collisions.js`. Les contours calculés depuis le
// dessin y sont une PROPOSITION de départ ; ce qui compte, ce sont les
// retouches au pinceau, rangées dans `COLLISIONS_RETOUCHEES`, que le recalcul
// ne touche jamais. L'éditeur donne la ligne toute prête à coller.
//
// ⚠ La forme est en pixels de l'IMAGE : elle suit donc l'échelle de la pose et
// son décalage, comme le dessin. Une maison posée à 50 % bloque à 50 %.

// La boîte d'un bâtiment EN CASES, ou null si son dessin n'est pas encore
// chargé (on ne connaît alors pas sa taille) ou s'il n'a pas de forme fine.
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
        // `eau: true` dans le catalogue, et seulement là : on ne va pas
        // chercher du turquoise dans tous les dessins du jeu. Une enseigne
        // bleue, un vitrail, une bannière se mettraient à onduler.
        // Un bâtiment peut déclarer les deux : une forge avec un bassin de
        // trempe en aurait l'usage.
        for (const nom of Object.keys(FLUIDES))
          if (def[nom]) dessinerEau(ctx, def.fichier, fond.img, x0, y0, dephasage, nom);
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

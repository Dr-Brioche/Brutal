// Le héros : son état (position, direction...), sa mise à jour, son dessin.

import { dessinerCase } from "../core/sprites.js";
import { dessinerOmbre } from "../core/ombre.js";
import { piedsLibres, rectangleLibre, TUILE } from "../world/carte.js";
import { STATS_HEROS_BASE } from "../data/heros_base.js";

// Lignes de la planche images/heros/nain.png
const LIGNE = { bas: 0, gauche: 1, droite: 2, haut: 3 };

// La planche du héros ARRÊTÉ (images/heros/nain.png, montée par
// outils/importer_heros.py) compte 7 colonnes par direction : la pose DEBOUT,
// puis un cycle de MARCHE. Sur la carte on ne se sert plus que de la colonne 0,
// la pose debout — le héros COURT dès qu'il bouge (cf. plus bas). Le cycle de
// marche n'est pas jeté pour autant : il dort là, prêt à resservir le jour où
// un héros devra marcher (une scène, un PNJ joueur, un état « épuisé »…).
const POSE_REPOS = 0;

// ---- COURSE ----------------------------------------------------------------
//
// Depuis décembre, le héros COURT sur la carte. Le cycle a sa PROPRE planche
// (images/heros/nain-course.png, montée par outils/importer_course.py) et sa
// propre case, plus grande : en courant le nain se détend et monte jusqu'à
// 65 px du pied au sommet du crâne, alors que sa case ordinaire en fait 64. On
// lui couperait le haut du crâne sur les images du rebond — même besoin et même
// réponse que la planche de minage : une case plus grande, dessinée avec une
// marge. L'importeur cale les pieds sur la ligne de sol de la pose debout, donc
// le passage arrêt ↔ course ne décale rien.
const COURSE_CASE = 80;
const COURSE = [0, 1, 2, 3, 4, 5, 6, 7];

// ---- MINAGE ----------------------------------------------------------------
//
// Le coup de pioche a sa PROPRE planche (images/heros/nain-minage.png) et sa
// propre case, plus grande : la pioche passe au-dessus de la tête et les éclats
// giclent sous les pieds — jusqu'à 75 px de haut pour une case de héros de 64.
// Elle est montée par outils/importer_minage.py, qui cale la 1re image de
// chaque cycle sur la pose DEBOUT du héros (recouvrement 100 % : il ne saute
// pas d'un pixel au moment de frapper).
const MINAGE_CASE = 96;

// Par direction : le nombre d'images du cycle, et CELLE OÙ LA PIOCHE MORD.
// L'image du choc est trouvée par l'importeur en comptant les éclats qui
// jaillissent sous les pieds — c'est elle qui déclenche le SON, pour que le
// bruit et l'image tombent ensemble.
const MINAGE = {
  bas: { images: 16, choc: 5 },
  gauche: { images: 13, choc: 6 },
  droite: { images: 13, choc: 5 },
  haut: { images: 12, choc: 4 },
};

// DEUX FRAPPES par coup de pioche, toujours (décision de Brioche, 09/12/2026).
// Une première version en calculait le nombre d'après la durée (2 à 4 selon la
// dureté du minerai) : c'était joli sur le papier, mais à l'écran ça donnait un
// martèlement nerveux, et autant de bruits de pioche coup sur coup. Deux
// frappes bien détachées se lisent mieux et s'entendent mieux. La durée du coup
// reste de l'ÉQUILIBRAGE pur (cf. systems/minage.js) : c'est elle qui décide à
// quelle vitesse ces deux frappes sont jouées.
const COUPS = 2;

// La deuxième frappe ne rejoue que la FIN de l'élan — sans l'image de départ,
// où le nain est encore au repos, pioche rangée. Il relève donc la pioche et
// refrappe, au lieu de repartir de l'immobilité.
const REPRISE = 5;

// La suite d'images d'UN coup de minage complet, étalée sur `duree`.
// Renvoie { images, impacts, dureeImage } : `impacts` sont les rangs où la
// pioche mord — c'est là que principal.js joue le son.
export function construireSequenceMinage(direction, duree) {
  const m = MINAGE[direction] ?? MINAGE.bas;
  const images = [], impacts = new Set();
  for (let i = 0; i <= m.choc; i++) images.push(i);     // l'élan entier + le choc
  impacts.add(images.length - 1);
  const depart = Math.max(0, m.choc - REPRISE + 1);
  for (let c = 1; c < COUPS; c++) {                    // les frappes suivantes
    for (let i = depart; i <= m.choc; i++) images.push(i);
    impacts.add(images.length - 1);
  }
  for (let i = m.choc + 1; i < m.images; i++) images.push(i);   // la retombée
  return { images, impacts, dureeImage: duree / images.length };
}

// Le héros en train de miner. Même ombre et même position que d'habitude : la
// case est juste plus grande, centrée sur celle du héros.
export function dessinerHerosMinage(ctx, heros, sequence, rang) {
  dessinerOmbre(ctx, heros.x + PIEDS.cx, heros.y + PIEDS.sol, PIEDS.largeur);
  dessinerPoussiere(ctx, heros);
  if (!heros.plancheMinage) return;
  const img = sequence.images[Math.min(rang, sequence.images.length - 1)];
  const marge = (MINAGE_CASE - 64) / 2;
  ctx.drawImage(heros.plancheMinage,
    img * MINAGE_CASE, LIGNE[heros.direction] * MINAGE_CASE, MINAGE_CASE, MINAGE_CASE,
    Math.round(heros.x - marge), Math.round(heros.y - marge), MINAGE_CASE, MINAGE_CASE);
}

// Les deux images du cycle où un pied TOUCHE le sol. Mesurées, pas devinées :
// l'importeur cherche les CREUX de la courbe du pied (il descend, il se pose,
// il remonte) sur les vues de FACE et de DOS — de profil, le pied arrière
// traîne au sol d'un bout à l'autre du cycle et aucun creux ne se dégage.
// C'est là qu'on sème la poussière : ailleurs, elle jaillirait d'un pied en l'air.
const CONTACTS = [2, 6];

// UN CYCLE PLUS COURT QUE HUIT IMAGES.
// Certaines planches de skin arrivent avec moins de huit images dans une
// direction (le générateur en perd une, ou on en jette une qui était ratée).
// Plutôt que de tenir la dernière pose — ce qui fait un micro-temps d'arrêt à
// chaque tour de jambes — on BOUCLE SUR CE QU'ON A : sept poses jouées à la
// même cadence, c'est un pas 12 % plus court, et ça ne se voit pas, alors
// qu'un arrêt se voit.
//
// Les deux appuis de pied suivent : ce ne sont pas les images n° 2 et 6, c'est
// le quart et les trois quarts du cycle. Sur sept images : 2 et 5. Sans ça, la
// poussière jaillirait d'un pied en l'air.
function cycleCourse(heros) {
  const n = heros.imagesCourse?.[heros.direction] ?? COURSE.length;
  if (n >= COURSE.length) return { n: COURSE.length, contacts: CONTACTS };
  return { n, contacts: CONTACTS.map((i) => Math.round((i * n) / COURSE.length)) };
}

// Vitesse de l'animation de marche, À LA VITESSE DE BASE. Elle est ensuite
// proportionnelle à la vitesse réelle (bottes, talents) : sinon, avec un bonus
// de vitesse, le héros GLISSE — les jambes battent la même mesure pendant que
// le décor défile plus vite, et ça se voit tout de suite.
// 12 images/s pour un cycle de 8 = 1,5 cycle par seconde, soit 3 appuis de pied
// par seconde. La FOULÉE qui en découle, c'est la vitesse de base divisée par 3
// (onglet « Héros » de l'Excel) : elle doit rester de l'ordre de la taille du
// nain, sinon il patine ou il court sur place. Ce chiffre-ci et la vitesse de
// base vont donc ENSEMBLE : toucher l'un sans l'autre casse le pas.
const IMAGES_PAR_SECONDE = 12;

// Où se posent les pieds du héros DANS sa case de 64×64 (mesuré sur la planche :
// l'empreinte fait 26 px de large et touche le bas de la case). Sert à l'ombre
// portée et à la poussière — pas aux collisions, qui ont leur propre boîte.
const PIEDS = { cx: 32, sol: 63, largeur: 26 };

// (Il y avait ici un REBOND d'un pixel ajouté par le moteur, parce que
// l'ancienne planche n'avait pas de vraie marche — les poses 0 et 2 y étaient
// identiques. Le cycle dessiné a maintenant son propre balancement : ajouter le
// rebond par-dessus ferait battre deux cadences l'une contre l'autre. Même
// piège que pour le moine, déjà payé une fois.)

// Poussière soulevée à chaque pas : quelques points qui montent et s'effacent.
const POUSSIERE_PAR_PAS = 3;
const POUSSIERE_DUREE = 0.38;    // secondes de vie d'un grain

export function creerHeros() {
  return {
    x: 0,              // position en pixels (placée par la carte au démarrage)
    y: 0,
    vitesse: STATS_HEROS_BASE.vitesseMarche, // pixels/s (Excel « Héros ») ; recalc. par talents
    direction: "bas",
    enMarche: false,
    tempsAnimation: 0,
    pose: 0,             // image de marche courante (0..3)
    poussiere: [],       // grains soulevés par les pas (purement décoratif)
    plancheArmure: null, // le corps du nain : changé par le set d'armure porté
    plancheArme: null,   // l'arme tenue (COMBAT seulement — cf. dessinerHeros)
    plancheCarte: null,  // la planche du héros SUR LA CARTE, posée au démarrage
    plancheCourse: null, // la planche de COURSE (case plus grande, cf. COURSE_CASE)
    imagesCourse: null,  // { bas: 7, … } : cycles PLUS COURTS que 8 (cf. cycleCourse)
    plancheMinage: null, // la planche du coup de pioche (case plus grande)
    pvMax: STATS_HEROS_BASE.pv, // vie max — RECALCULÉE par les talents (base Excel « Héros »)
    pv: STATS_HEROS_BASE.pv,    // vie courante — PERSISTE entre les combats
    // Progression : XP/niveau → points de talent. L'arbre de talents donne les
    // CHIFFRES du héros (vie max, vitesse, Chaleur, pioche…) ; l'équipement, lui,
    // donne les CARTES. (vitesse ci-dessus est aussi recalculée par les talents.)
    niveau: 1,
    xp: 0,
    pointsTalent: 0,
    talents: {},         // { idNoeud: rang } — talents débloqués
  };
}

// `obstacles` : boîtes pleines {x, y, w, h} à ne pas traverser (PNJ, fontaine…),
// en plus des murs. On teste contre la BOÎTE DES PIEDS du héros (comme les murs).
export function mettreAJourHeros(heros, clavier, dt, carte, obstacles = []) {
  // Une position est LIBRE si les pieds ne touchent ni un mur ni un obstacle.
  const libre = (x, y) => {
    if (!piedsLibres(carte, x, y)) return false;
    const px = x + 16, py = y + 46; // boîte des pieds : 32×16 (cf. piedsLibres)
    return !obstacles.some((o) => px < o.x + o.w && px + 32 > o.x && py < o.y + o.h && py + 16 > o.y);
  };

  // -1, 0 ou +1 sur chaque axe selon les touches enfoncées
  let dx = (clavier.droite() ? 1 : 0) - (clavier.gauche() ? 1 : 0);
  let dy = (clavier.bas() ? 1 : 0) - (clavier.haut() ? 1 : 0);

  // QUATRE DIRECTIONS, JAMAIS L'OBLIQUE (décision de Brioche, 09/12/2026). Les
  // personnages du jeu n'ont pas de dessin de trois-quarts et n'en auront pas :
  // en diagonale, le héros se déplaçait bel et bien de biais alors que son
  // sprite montrait un profil — le corps allait dans une direction, les pieds
  // dans une autre. On ne garde donc qu'UN axe, celui de la dernière touche
  // enfoncée (cf. clavier.axe()).
  if (dx !== 0 && dy !== 0) {
    if (clavier.axe() === "y") dx = 0;
    else dy = 0;
  }

  heros.enMarche = dx !== 0 || dy !== 0;

  if (heros.enMarche) {
    // Vitesse de marche = base/talents (heros.vitesse) × bonus % d'équipement (bottes).
    // (Il n'y a plus de normalisation à faire : un seul axe bouge à la fois,
    // donc plus de « diagonale plus rapide » à corriger — Pythagore est au
    // chômage.)
    const v = heros.vitesse * (1 + (heros.vitesseEquipPct || 0) / 100);
    const pasX = dx * v * dt;
    const pasY = dy * v * dt;

    // Chaque axe est testé séparément contre les murs. Depuis le passage en 4
    // directions, un seul des deux bouge à la fois : buté contre un mur, le
    // héros s'arrête au lieu de glisser le long. C'est le prix d'un jeu en 4
    // directions, et c'est ce que font les jeux du genre — on contourne en
    // appuyant sur l'autre touche.
    const bougeX = libre(heros.x + pasX, heros.y);
    if (bougeX) heros.x += pasX;
    const bougeY = libre(heros.x, heros.y + pasY);
    if (bougeY) heros.y += pasY;

    // Aide au passage des galeries étroites (larges d'1 case). La « boîte des pieds »
    // fait exactement une case de large : pour enfiler un couloir d'1 case, il faut
    // être aligné au pixel près. Quand on pousse sur UN SEUL axe et qu'on bute tout
    // droit, on regarde lequel des deux coins d'attaque touche le mur : si l'autre
    // coin est libre, c'est qu'une ouverture est de ce côté → on glisse vers elle,
    // en s'arrêtant PILE sur l'alignement de la case (donc sans dépasser ni osciller).
    const aide = v * dt;
    if (dx === 0 && dy !== 0 && !bougeY) {            // poussée verticale bloquée
      const yb = heros.y + pasY + (dy < 0 ? 46 : 61); // bord d'attaque (haut si on monte, bas si on descend)
      const gSolide = !rectangleLibre(carte, heros.x + 16, yb, 1, 1); // coin gauche des pieds
      const dSolide = !rectangleLibre(carte, heros.x + 47, yb, 1, 1); // coin droit des pieds
      if (gSolide && !dSolide) {                       // mur à gauche → ouverture à droite
        const cible = (Math.floor((heros.x + 16) / TUILE) + 1) * TUILE - 16;
        const nx = Math.min(heros.x + aide, cible);
        if (libre(nx, heros.y)) heros.x = nx;
      } else if (dSolide && !gSolide) {                // mur à droite → ouverture à gauche
        const cible = Math.floor((heros.x + 47) / TUILE) * TUILE - 48;
        const nx = Math.max(heros.x - aide, cible);
        if (libre(nx, heros.y)) heros.x = nx;
      }
    } else if (dy === 0 && dx !== 0 && !bougeX) {     // poussée horizontale bloquée
      const xb = heros.x + pasX + (dx < 0 ? 16 : 47); // bord d'attaque (gauche si on va à gauche, droite sinon)
      const hSolide = !rectangleLibre(carte, xb, heros.y + 46, 1, 1); // coin haut des pieds
      const bSolide = !rectangleLibre(carte, xb, heros.y + 61, 1, 1); // coin bas des pieds
      if (hSolide && !bSolide) {                       // mur en haut → ouverture en bas
        const cible = (Math.floor((heros.y + 46) / TUILE) + 1) * TUILE - 46;
        const ny = Math.min(heros.y + aide, cible);
        if (libre(heros.x, ny)) heros.y = ny;
      } else if (bSolide && !hSolide) {                // mur en bas → ouverture en haut
        const cible = Math.floor((heros.y + 61) / TUILE) * TUILE - 62;
        const ny = Math.max(heros.y - aide, cible);
        if (libre(heros.x, ny)) heros.y = ny;
      }
    }

    // La direction du regard suit le déplacement (l'axe horizontal gagne)
    if (dy > 0) heros.direction = "bas";
    if (dy < 0) heros.direction = "haut";
    if (dx > 0) heros.direction = "droite";
    if (dx < 0) heros.direction = "gauche";

    heros.tempsAnimation += dt;
    // Cadence liée à la VITESSE RÉELLE : avec des bottes rapides, les jambes
    // accélèrent au lieu de patiner.
    const ips = IMAGES_PAR_SECONDE * (v / STATS_HEROS_BASE.vitesseMarche);
    const cycle = cycleCourse(heros);
    const pose = Math.floor(heros.tempsAnimation * ips) % cycle.n;
    // Nouveau pas (le pied vient de toucher le sol) → un peu de poussière.
    if (pose !== heros.pose && cycle.contacts.includes(pose)) semerPoussiere(heros);
    heros.pose = pose;
  } else {
    heros.tempsAnimation = 0; // à l'arrêt : retour à la pose debout
    heros.pose = POSE_REPOS;
  }

  // Les grains vieillissent même à l'arrêt, sinon le dernier pas reste figé.
  for (const g of heros.poussiere) g.t += dt;
  heros.poussiere = heros.poussiere.filter((g) => g.t < POUSSIERE_DUREE);
}

// Quelques grains au point de contact, qui partent légèrement en arrière.
function semerPoussiere(heros) {
  for (let i = 0; i < POUSSIERE_PAR_PAS; i++) {
    heros.poussiere.push({
      x: heros.x + PIEDS.cx + (Math.random() - 0.5) * PIEDS.largeur,
      y: heros.y + PIEDS.sol - Math.random() * 2,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      t: 0,
    });
  }
}

// Le héros sur la CARTE est dessiné d'UNE SEULE planche (`plancheCarte`), quelle
// que soit l'armure portée. Décision de Brioche (décembre) : tant qu'il n'a pas
// dessiné les variantes d'armure dans le nouveau style, en appliquer deux
// anciennes (onyx, maille de forge) ferait changer le héros de dessin — et de
// qualité — au milieu d'une partie. L'arme tenue n'est plus posée par-dessus non
// plus : c'était un bloc gris qui ne suivait pas le corps, et il suivrait encore
// moins un cycle de course.
// DEUX PLANCHES, selon qu'il bouge ou non : arrêté, la pose debout de
// `plancheCarte` ; en mouvement, le cycle de `plancheCourse`, dont la case est
// plus grande (cf. COURSE_CASE) et se dessine donc avec une marge. Les pieds
// tombent au même pixel dans les deux : rien ne saute au démarrage.
// ⚠ Le COMBAT, lui, continue d'utiliser `plancheArmure` et ses planches de set :
// c'est là que l'équipement doit se voir. Rien n'a changé de ce côté.
export function dessinerHeros(ctx, heros) {
  const ligne = LIGNE[heros.direction];

  // 1. L'OMBRE, au sol, AVANT le corps — et sans le rebond : c'est elle qui
  //    reste fixe pendant que le héros monte et descend.
  dessinerOmbre(ctx, heros.x + PIEDS.cx, heros.y + PIEDS.sol, PIEDS.largeur);

  // 2. La poussière des pas, derrière le corps.
  dessinerPoussiere(ctx, heros);

  // 3. Le corps. Le balancement du pas est DANS le dessin : rien à ajouter.
  if (heros.enMarche && heros.plancheCourse) {
    const marge = (COURSE_CASE - 64) / 2;
    ctx.drawImage(heros.plancheCourse,
      heros.pose * COURSE_CASE, ligne * COURSE_CASE, COURSE_CASE, COURSE_CASE,
      Math.round(heros.x - marge), Math.round(heros.y - marge), COURSE_CASE, COURSE_CASE);
  } else {
    dessinerCase(ctx, heros.plancheCarte ?? heros.plancheArmure, POSE_REPOS, ligne, heros.x, heros.y);
  }
}

function dessinerPoussiere(ctx, heros) {
  if (!heros.poussiere.length) return;
  ctx.save();
  for (const g of heros.poussiere) {
    const k = g.t / POUSSIERE_DUREE;              // 0 → 1 sur la vie du grain
    ctx.globalAlpha = 0.30 * (1 - k);             // s'efface en montant
    ctx.fillStyle = "#cdbfa6";
    const taille = k < 0.5 ? 2 : 1;               // le grain se disperse
    ctx.fillRect(
      Math.round(g.x + g.vx * g.t),
      Math.round(g.y + g.vy * g.t + 26 * g.t * g.t),  // il retombe un peu
      taille, taille
    );
  }
  ctx.restore();
}

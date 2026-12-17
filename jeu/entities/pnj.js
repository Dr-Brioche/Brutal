// Un PNJ de ville : il fait les cent pas, et s'arrête quand le héros s'approche
// (`pnj.proche` devient true → on peut lui parler). Il ne se TOURNE vers le héros
// que lorsqu'on lui PARLE (cf. regarderHeros), jamais en passant juste à côté.

import { police, POLICE_NOM } from "../core/texte.js";
import { dessinerOmbre } from "../core/ombre.js";
import { TUILE } from "../world/carte.js";

const VITESSE = 38;        // px/s (plus lent que le héros)
const PAUSE_BOUT = 0.8;    // pause à chaque extrémité du trajet (s)
// DISTANCE D'« ACCOSTAGE » : à quelle distance on peut parler à un PNJ.
// En X : 50 px. En Y : 52 px — et PAS 40, comme c'était écrit jusqu'au
// 15/12/2026. Avec 40, un héros debout UNE CASE EN DESSOUS du PNJ était à
// 49 px : hors de portée. On ne pouvait donc lui parler qu'en le touchant,
// collé à lui. Ça a bloqué net l'hôtel des ventes : Magnar se tient DERRIÈRE
// son pupitre et on doit venir lui parler DEVANT (le pupitre est une couche
// qui se trie entre les deux) — or « devant le pupitre », c'est justement une
// case plus bas. Soit il était joignable, soit il était derrière son meuble,
// jamais les deux. 52 px couvre l'écart d'une case sans atteindre la
// suivante (81 px).
const DIST_PROCHE = 50;    // portée horizontale (px)
const DIST_PROCHE_Y = 52;  // portée verticale (px) — cf. ci-dessus

// ERRANCE : un PNJ qui flâne au hasard dans un rectangle, au lieu de faire
// bêtement les cent pas sur une ligne. Il part dans une des quatre directions,
// marche un bout, souffle, et recommence. Déplacement AXE PAR AXE (jamais en
// diagonale) : les planches de PNJ n'ont que quatre orientations, une diagonale
// obligerait à choisir laquelle montrer et le personnage glisserait de travers.
const PAS_MIN = 32, PAS_MAX = 160;     // longueur d'une portion de trajet (px)
const SOUFFLE_MIN = 0.6, SOUFFLE_MAX = 2.6;   // pause entre deux portions (s)
const DIRECTIONS = ["bas", "haut", "gauche", "droite"];

// REBOND DE MARCHE, comme pour le héros : le corps se soulève d'un pixel sur
// les temps d'appui pendant que l'ombre reste au sol. Indispensable ici, car une
// planche sans cycle de marche pour une direction tient une image fixe — sans ce
// rebond, le PNJ GLISSERAIT.
const REBOND = [0, -1, 0, -1];
const REBOND_IPS = 8;

const alea = (a, b) => a + Math.random() * (b - a); // réel aléatoire dans [a, b[

// Combien de temps un PNJ continue de nous suivre des yeux APRÈS qu'on s'est
// écarté. Sans ce délai, il se remet de face à la seconde exacte où l'on sort
// de sa portée : on voit la tête claquer, et si l'on marche sur la limite il
// pivote en boucle. Avec, il nous regarde partir — ce qui est aussi ce que fait
// un vrai bonhomme.
const DELAI_DETOURNE = 0.7;

// Quelle animation d'attente jouer cette fois-ci ? `attente.anims` en liste
// TOUJOURS, même quand il n'y en a qu'une : on en tire une au hasard à chaque
// passe, pour qu'un PNJ qui en a plusieurs ne refasse pas éternellement le même
// geste. Une liste d'un seul élément ne coûte rien et évite d'avoir deux
// écritures à gérer.
function tirerAttente(p) {
  return p.anims[Math.floor(Math.random() * p.anims.length)];
}

// `planche` : l'image déjà chargée. `x` : position de départ (haut-gauche du
// sprite). `xMin`/`xMax` : bornes du va-et-vient. `y` : rangée (fixe).
// `errance` (facultatif) : { xMin, xMax, yMin, yMax } en pixels — le rectangle
// dans lequel le PNJ flâne. Il remplace alors le va-et-vient `xMin`/`xMax`.
// `zone` : l'id du QUARTIER où ce PNJ vit (cf. ZONES dans data/zones.js). La
// ville est découpée en plusieurs zones reliées par des portes ; un PNJ n'est
// mis à jour, dessiné et abordable que dans la sienne. Par défaut "city" — le
// quartier d'arrivée, celui qui existait quand il n'y en avait qu'un.
export function creerPnj({ modele, planche, x, y, xMin, xMax, errance = null, zone = "city",
                           trajet = null, regardRepos = undefined }) {
  const pnj = {
    modele, planche, x, y, xMin, xMax, errance, trajet, zone,
    etape: 0,              // l'étape du trajet qu'il vise en ce moment
    sens: 1,               // +1 / -1 : le sens de parcours, pour l'aller-retour
    bloqueDepuis: 0,       // depuis combien de temps un obstacle l'empêche d'avancer
    reste: 0,              // ce qu'il reste à parcourir sur la portion en cours
    direction: "droite",   // sens de MARCHE : "gauche" | "droite"
    regard: "bas",         // sens du REGARD face au héros : bas|haut|gauche|droite
    mode: "marche",        // "marche" | "arret" | "face"
    t: 0,                  // horloge d'animation
    pause: 0,
    proche: false,         // le héros est-il à portée de parole ?
    detourne: 0,           // temps restant pendant lequel il nous suit encore des yeux
  };
  // Animation d'ATTENTE occasionnelle (ex. le marchand qui fait tourner sa pièce) :
  // horloge dédiée + compte à rebours avant la prochaine passe.
  if (modele.attente) {
    pnj.enAttente = false;
    pnj.attenteT = 0;
    pnj.attenteDelai = alea(modele.attente.min, modele.attente.max);
  }
  // Quelle animation d'« attente » tourne en ce moment. Normalement celle du
  // réglage `attente`, mais jouerAnimation() peut en imposer une autre (la
  // bénédiction du soin, par exemple).
  pnj.animAttente = modele.attente ? tirerAttente(modele.attente) : null;
  // POSE DE REPOS. Par défaut un PNJ immobile est de FACE, ce qui est le bon
  // réflexe quand on l'aborde par en bas. Mais un PNJ planté en bas de la place
  // (le forgeron) gagne à être vu DE DOS : ça casse l'alignement de bonshommes
  // qui regardent tous le joueur, et ça donne l'impression qu'il vaque à ses
  // affaires. `regardRepos` (sur le MODÈLE, pas sur le sprite partagé) dit vers
  // où il regarde quand il ne se passe rien.
  //
  // On peut le RÉGLER PNJ PAR PNJ en passant `regardRepos` ici : c'est
  // indispensable pour les gardes, qui sortent tous du même modèle mais
  // doivent tourner LE DOS À LA PORTE qu'ils gardent — donc regarder d'un
  // côté différent selon le bord de carte où elle se trouve. Sans ça, ils
  // regardaient tous dans la direction écrite sur le modèle.
  const repos = regardRepos !== undefined ? regardRepos : modele.regardRepos;
  if (repos !== undefined && modele.sprite?.regard?.[repos] === undefined) {
    console.error(`⛔ PNJ « ${modele.id} » : regardRepos « ${repos} » n'existe pas dans `
      + `sprite.regard (${Object.keys(modele.sprite?.regard ?? {}).join(", ")}). Il restera de face.`);
  }
  const frameRepos = repos !== undefined ? modele.sprite?.regard?.[repos] : undefined;
  pnj.animRepos = frameRepos !== undefined
    ? { frames: [frameRepos], ips: 1, boucle: true } : null;
  verifierPlanche(pnj);
  return pnj;
}

// ════════════════════════════════════════════════════════════════════════════
//  PEUPLER UN QUARTIER DEPUIS SON PLAN (16/12/2026)
// ════════════════════════════════════════════════════════════════════════════
// Avant, chaque PNJ était écrit à la main dans principal.js, avec sa position
// en PIXELS et les décalages du sprite calculés de tête : `x: 17 * TUILE - 36,
// y: 30 * TUILE - 72`. Ça marchait, mais ça avait deux défauts :
//
//   · le `- 36` et le `- 72` sont la MÊME formule recopiée vingt fois, et elle
//     dépend de la taille de la planche — un PNJ avec un autre gabarit demande
//     deux autres nombres, qu'on retrouve en lisant un vieux commentaire ;
//   · surtout, les positions étaient INVISIBLES pour l'éditeur de carte, qui
//     ne lit que data/zones.js. On dessinait donc un quartier autour de
//     bonshommes qu'on ne voyait pas.
//
// Les PNJ vivent maintenant dans le PLAN de leur quartier (`pnjs` dans
// data/zones.js), en COLONNE / LIGNE — comme la case de départ et les portails,
// et comme on les lit sur le plan. La conversion en pixels se fait ici, une
// seule fois, pour tout le monde.

// Où poser le coin haut-gauche du sprite pour que le PNJ occupe la case
// (colonne, ligne) : centré dessus, les pieds posés sur son bas.
export function poserSurCase(modele, colonne, ligne) {
  const s = modele.sprite;
  return {
    x: colonne * TUILE + TUILE / 2 - s.caseL / 2,
    // `ajustePieds` rattrape une planche dont la ligne de contact n'est pas au
    // ras du bas de la case (celle du fanatique est 1 px plus haut). C'est une
    // propriété du DESSIN : elle est sur le modèle, pas dans le plan du
    // quartier — sinon il faudrait s'en souvenir à chaque fois qu'on le pose.
    y: ligne * TUILE + TUILE / 2 - s.caseH + (s.ajustePieds ?? 0),
  };
}

// Un garde tourne LE DOS à la porte qu'il garde : il surveille ce qui arrive,
// pas le mur. Le plan dit vers quel bord mène la porte (`sortie`), le sens du
// regard s'en déduit — pour qu'on ne puisse pas se tromper porte par porte.
const DOS_A_LA_PORTE = { nord: "bas", sud: "haut", est: "gauche", ouest: "droite" };

// Tous les PNJ d'un quartier, construits depuis son plan.
//   `zone`     : l'entrée de ZONES (data/zones.js), avec sa liste `pnjs`
//   `idZone`   : la clé de cette zone (c'est elle que porte chaque PNJ)
//   `modeles`  : id de modèle → modèle (PNJ_PAR_ID, data/pnj.js)
//   `planches` : les images déjà chargées
export function pnjsDeLaZone(idZone, zone, modeles, planches) {
  return (zone.pnjs ?? []).map((pose) => {
    const modele = modeles[pose.modele];
    if (!modele) {
      console.error(`⛔ zone « ${idZone} » : aucun modèle de PNJ « ${pose.modele} ». `
        + `Connus : ${Object.keys(modeles).join(", ")}.`);
      return null;
    }
    const { x, y } = poserSurCase(modele, pose.colonne, pose.ligne);
    // L'ERRANCE est elle aussi un rectangle de CASES dans le plan. On la
    // convertit avec la même formule : un flâneur reste ainsi calé sur les
    // mêmes cases que le bonhomme posé.
    const e = pose.errance;
    const coin = (c, l) => poserSurCase(modele, c, l);
    return creerPnj({
      modele, zone: idZone, planche: planches.get(modele.planche),
      x, y, xMin: x, xMax: x,
      // VERS OÙ IL REGARDE AU REPOS, du plus précis au plus général :
      //   · `regard` écrit sur la pose — réglé à la souris dans l'éditeur ;
      //   · sinon, pour un garde, le dos à la porte qu'il surveille ;
      //   · sinon le `regardRepos` du modèle.
      // Le cas du garde reste déduit de `sortie` EXPRÈS : dire « la porte est
      // au nord » se vérifie d'un coup d'œil sur le plan, alors que « il
      // regarde en bas » demande de se rappeler qu'un garde tourne le dos à
      // ce qu'il garde. On ne remplace donc pas l'un par l'autre.
      regardRepos: pose.regard ?? (pose.sortie ? DOS_A_LA_PORTE[pose.sortie] : undefined),
      // LE TRAJET, lui aussi écrit en CASES dans le plan. On garde les champs
      // d'origine (`pause`, `anim`) et on ajoute les pixels : le moteur vise
      // des pixels, mais le plan reste lisible en colonnes et en lignes.
      trajet: pose.trajet?.etapes?.length ? {
        mode: pose.trajet.mode ?? "aller-retour",
        etapes: pose.trajet.etapes.map((e) => ({ ...e, ...coin(e.colonne, e.ligne) })),
      } : null,
      errance: e ? {
        xMin: coin(e.colonnes[0], e.lignes[0]).x, xMax: coin(e.colonnes[1], e.lignes[0]).x,
        yMin: coin(e.colonnes[0], e.lignes[0]).y, yMax: coin(e.colonnes[0], e.lignes[1]).y,
        halte: e.halte ? {
          ...coin(e.halte.colonne, e.halte.ligne),
          chance: e.halte.chance, pause: e.halte.pause,
        } : undefined,
      } : null,
    });
  }).filter(Boolean);
}

// GARDE-FOU, à la création. Demander à `drawImage` une case située HORS de la
// planche ne dessine rien — et ne lève AUCUNE erreur. Le PNJ disparaît donc en
// silence, en ne laissant que son ombre et son nom, et on cherche longtemps.
//
// C'est arrivé le 09/12/2026 : la planche des marchands est passée de 8 vues à
// 4, et leur `regard` pointait encore sur les cases 2, 4 et 6. Depuis, on
// vérifie au démarrage que tout ce que le modèle déclare existe vraiment.
function verifierPlanche(pnj) {
  const s = pnj.modele.sprite;
  if (!pnj.planche?.width) {
    // Planche jamais chargée : le PNJ ne sera PAS dessiné du tout, pas même son
    // ombre — et rien ne le signale. C'est arrivé au maître d'arène le
    // 09/12/2026, le jour où il a eu sa propre planche : le préchargement
    // citait les PNJ un par un et l'avait oublié.
    console.error(`⛔ PNJ « ${pnj.modele.id} » : sa planche (${pnj.modele.planche}) n'est pas `
      + `chargée. Il sera INVISIBLE. Est-il bien dans PNJ_TOUS (jeu/data/pnj.js) ?`);
    return;
  }
  if (!s?.caseL) return;
  const cases = Math.floor(pnj.planche.width / s.caseL);
  const fautifs = [];
  for (const [sens, i] of Object.entries(s.regard ?? {})) {
    if (!(i >= 0 && i < cases)) fautifs.push(`regard.${sens} = ${i}`);
  }
  for (const [nom, a] of Object.entries(s.anims ?? {})) {
    for (const i of a.frames) if (!(i >= 0 && i < cases)) fautifs.push(`anims.${nom} → ${i}`);
  }
  if (fautifs.length) {
    console.error(`⛔ PNJ « ${pnj.modele.id} » : sa planche n'a que ${cases} cases de `
      + `${s.caseL} px, or le modèle en demande d'autres — ${fautifs.join(", ")}. `
      + `Il sera INVISIBLE dans ces poses (ombre et nom seuls).`);
  }
}

// LA BOÎTE DE BLOCAGE d'un PNJ : le rectangle, à ses pieds, qu'on ne traverse
// pas. Une seule définition, partagée par les obstacles de la ville et par le
// contrôle ci-dessous — avant, elle était recopiée et les deux pouvaient diverger.
//
// ⚠ ELLE TIENT ENTIÈREMENT DANS LA RANGÉE DU PNJ (corrigé le 16/12). Avec
// l'ancien `- 26`, elle débordait de 10 px sur la rangée du DESSUS : un PNJ
// posé en rangée N bloquait donc 2 px de la rangée N-1, et le héros qui
// longeait cette rangée-là s'arrêtait net sans rien voir qui le gêne. Ça
// coupait l'avenue des Forges en trois, aux trois gardes de la caserne. Avec
// `- 16`, la boîte va de `rangée × 32` à `+ 18` : elle ne mord plus sur rien.
// (Le correctif avait d'abord été bricolé dans le helper des gardes de porte,
// en les descendant de 10 px. La cause était ici, pour TOUS les PNJ.)
export function boitePnj(pnj) {
  const s = pnj.modele.sprite;
  return { x: pnj.x + s.caseL / 2 - 16, y: pnj.y + s.caseH - 16, w: 32, h: 18 };
}

// GARDE-FOU, au démarrage : DEUX PNJ NE DOIVENT JAMAIS OCCUPER LA MÊME PLACE.
//
// Les PNJ se bloquent déjà les uns les autres EN MOUVEMENT (leur boîte est dans
// la liste des obstacles). Mais rien ne vérifiait les positions de DÉPART, et
// c'est là que ça casse : le 09/12/2026, deux gardes ont été plantés devant la
// porte, pile sur la case où le moine commence sa flânerie. Il a démarré DANS le
// corps de l'un d'eux — et comme plus aucune direction n'était libre, il est
// resté planté là, superposé au garde, sans la moindre erreur nulle part.
//
// Ce contrôle ne corrige rien tout seul (déplacer un PNJ d'office cacherait le
// problème au lieu de le montrer) : il le CRIE, avec les deux noms et de combien
// ça se recouvre, pour qu'on aille régler les coordonnées.
export function verifierPlacements(pnjs) {
  for (let i = 0; i < pnjs.length; i++) {
    for (let j = i + 1; j < pnjs.length; j++) {
      // Deux PNJ de QUARTIERS DIFFÉRENTS ne se voient jamais : qu'ils soient aux
      // mêmes coordonnées n'est pas une erreur, c'est même le cas courant (deux
      // places de marché se ressemblent).
      if (pnjs[i].zone !== pnjs[j].zone) continue;
      const a = boitePnj(pnjs[i]), b = boitePnj(pnjs[j]);
      const dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const dy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (dx > 0 && dy > 0) {
        console.error(`⛔ PNJ « ${pnjs[i].modele.id} » et « ${pnjs[j].modele.id} » se `
          + `CHEVAUCHENT au démarrage (${dx}×${dy} px). Celui qui erre sera coincé : `
          + `aucune direction ne lui est libre. Corriger leurs coordonnées dans principal.js.`);
      }
    }
  }
}

// Joue UNE FOIS une animation, tout de suite, à la demande du jeu (ex. la
// bénédiction quand le moine soigne le héros). Le PNJ se fige le temps qu'elle
// dure — c'est mettreAJourPnj qui s'en charge, comme pour l'animation d'attente.
export function jouerAnimation(pnj, nom) {
  if (!pnj.modele.sprite.anims[nom]) return false;
  pnj.animAttente = nom;
  pnj.enAttente = true;
  pnj.attenteT = 0;
  return true;
}

// Fait avancer l'animation d'attente : décompte, puis joue l'anim UNE fois, puis
// re-tire un délai aléatoire. Rien à faire tant que le PNJ n'a pas de `attente`.
// JAMAIS en marche : un PNJ qui se déplace coupe sa passive (sinon le fanatique
// « prierait » en glissant) et le décompte est gelé jusqu'à l'arrêt.
function majAttente(pnj, dt) {
  const p = pnj.modele.attente;
  if (!p && !pnj.enAttente) return;          // ni réglage d'attente, ni anim forcée
  const relancer = () => { if (p) pnj.attenteDelai = alea(p.min, p.max); };
  if (pnj.mode === "marche") {
    if (pnj.enAttente) { pnj.enAttente = false; relancer(); }
    return;
  }
  if (pnj.enAttente) {
    pnj.attenteT += dt;
    const a = pnj.modele.sprite.anims[pnj.animAttente];
    if (!a || pnj.attenteT * a.ips >= a.frames.length) { // anim terminée
      pnj.enAttente = false;
      relancer();
    }
  } else if (p) {
    pnj.attenteDelai -= dt;
    if (pnj.attenteDelai <= 0) { pnj.enAttente = true; pnj.attenteT = 0; pnj.animAttente = tirerAttente(p); }
  }
}

// `libre(x, y)` (facultatif) : le terrain est-il praticable si le PNJ se posait
// en (x, y) ? Fourni par principal.js, qui seul connaît la carte et les
// obstacles. Sans lui, l'errance se contente de rester dans son rectangle.
export function mettreAJourPnj(pnj, dt, heros, libre = null) {
  pnj.t += dt;
  const s = pnj.modele.sprite;

  // Animation d'ATTENTE occasionnelle (indépendante du déplacement) : le marchand
  // fixe fait tourner sa pièce de temps en temps.
  majAttente(pnj, dt);

  // Proximité au héros (X : centre à centre ; Y : visée du centre de la boîte de
  // blocage aux pieds, caseH-17). Elle sert à trois choses : afficher l'invite
  // « parler », ARRÊTER un PNJ qui marche pour qu'il ne traverse pas le héros,
  // et — depuis décembre — le faire SE TOURNER VERS NOUS dès qu'on se colle à
  // lui, sans attendre qu'on lui parle.
  //
  // C'est la MÊME portée que l'invite « parler », et c'est voulu : si le
  // « [Space] Talk » s'affiche, le bonhomme te regarde. Une portée plus large
  // ferait pivoter toute la place au passage du héros ; une plus étroite donnerait
  // des PNJ qui t'ignorent alors que le jeu te propose de leur parler.
  const dx = (heros.x + 32) - (pnj.x + s.caseL / 2);
  const dy = (heros.y + 54) - (pnj.y + s.caseH - 17);
  pnj.proche = Math.abs(dx) < DIST_PROCHE && Math.abs(dy) < DIST_PROCHE_Y;

  // ANIMATION D'ATTENTE EN COURS : il reste PLANTÉ jusqu'au bout. Sans ça elle
  // serait coupée presque à chaque fois — une prière dure 2,2 s alors qu'une
  // pause de flânerie n'en dure que 0,6 à 2,6 : le PNJ repartait au milieu, et
  // on ne voyait jamais l'animation en entier. (Pendant un dialogue le monde
  // est en pause, donc cette ligne n'interfère pas avec le « il se tourne ».)
  if (pnj.enAttente) { pnj.mode = "arret"; return; }

  // ON SE COLLE À LUI → IL SE TOURNE VERS NOUS, qu'on lui parle ou non.
  // Il s'arrête aussi (c'était déjà le cas : sinon il marcherait sur le héros).
  // Le délai `detourne` lui fait nous suivre des yeux encore un instant après
  // qu'on s'est écarté — cf. DELAI_DETOURNE.
  //
  // ⚠ Placé APRÈS le verrou d'animation passive, exprès : une prière ou un salut
  // va au bout. Un PNJ qui coupe son geste à la milliseconde où l'on arrive fait
  // plus automate que vivant, et on ne verrait presque jamais ces animations en
  // entier (elles durent 2 s, on passe à côté en moins). Il lève les yeux juste
  // après — ce qui se lit très bien.
  //
  // ⚠ UNE SEULE EXCEPTION À LA RÈGLE : `regardFixe`. Un PNJ ASSIS ne pivote pas
  // sur lui-même — personne ne fait volte-face en tailleur. Le clochard, adossé
  // à son mur, garde donc le regard qu'on lui a donné (`regardRepos`) quoi qu'il
  // arrive. Il reste solide et on lui parle normalement : seul le pivot saute.
  if (pnj.proche) pnj.detourne = DELAI_DETOURNE;
  else if (pnj.detourne > 0) pnj.detourne = Math.max(0, pnj.detourne - dt);
  if ((pnj.proche || pnj.detourne > 0) && !pnj.modele.regardFixe) {
    regarderHeros(pnj, heros);   // pose « face », dans le bon sens
    return;
  }

  // PNJ qui suit un TRAJET écrit : il a une tournée à faire.
  if (pnj.trajet) { majTrajet(pnj, dt, libre); return; }

  // PNJ qui flâne : sinon, il vaque à ses occupations.
  if (pnj.errance) { majErrance(pnj, dt, libre); return; }

  // PNJ stationnaire (xMin == xMax) : toujours de face, à l'arrêt. Rien à stopper.
  if (pnj.xMin >= pnj.xMax) { pnj.mode = "arret"; return; }

  // Pause en bout de trajet
  if (pnj.pause > 0) { pnj.pause -= dt; pnj.mode = "arret"; return; }

  // Va-et-vient. La pause aux extrémités est réglable par PNJ (`modele.pauseBout`) :
  // le fanatique s'arrête longtemps (le temps de prier), les autres brièvement.
  pnj.mode = "marche";
  const pauseBout = pnj.modele.pauseBout ?? PAUSE_BOUT;
  pnj.x += VITESSE * dt * (pnj.direction === "droite" ? 1 : -1);
  if (pnj.x >= pnj.xMax) { pnj.x = pnj.xMax; pnj.direction = "gauche"; pnj.pause = pauseBout; }
  if (pnj.x <= pnj.xMin) { pnj.x = pnj.xMin; pnj.direction = "droite"; pnj.pause = pauseBout; }
}

// Fait PIVOTER le PNJ vers le héros : pose « face », tournée dans le bon sens
// (bas/haut/gauche/droite selon d'où vient le héros).
//
// Appelée de DEUX endroits :
//   · mettreAJourPnj, à chaque image où le héros est collé au PNJ (il nous
//     regarde même si on ne lui parle pas) ;
//   · principal.js, à l'ouverture d'un dialogue — indispensable parce que le
//     monde se met EN PAUSE pendant qu'on parle : mettreAJourPnj ne tourne plus,
//     et sans cet appel le PNJ garderait la pose qu'il avait à l'image d'avant.
export function regarderHeros(pnj, heros) {
  if (pnj.modele.regardFixe) return;   // PNJ assis : il ne pivote jamais
  const s = pnj.modele.sprite;
  const dx = (heros.x + 32) - (pnj.x + s.caseL / 2);
  const dy = (heros.y + 54) - (pnj.y + s.caseH - 17);
  pnj.mode = "face";
  if (Math.abs(dx) >= Math.abs(dy)) pnj.regard = dx < 0 ? "gauche" : "droite";
  else pnj.regard = dy < 0 ? "haut" : "bas";
}

// Flânerie : une portion de trajet, une pause, et on recommence ailleurs.
// De temps en temps, au lieu d'un cap au hasard, il se met en tête d'aller
// jusqu'à sa HALTE (un point qui l'intéresse — pour le moine, la porte de la
// ville) et il y reste planté un moment.
// ════════════════════════════════════════════════════════════════════════════
//  LE TRAJET : une TOURNÉE ÉCRITE, par opposition à la flânerie
// ════════════════════════════════════════════════════════════════════════════
// L'errance envoie un PNJ au hasard dans un rectangle : c'est ce qu'il faut
// pour un flâneur, mais pas pour une sentinelle qui fait sa ronde, un porteur
// qui va de l'entrepôt à la forge, ou n'importe qui dont on veut savoir où il
// sera. Un trajet est une SUITE D'ÉTAPES, parcourue dans l'ordre :
//
//   trajet: {
//     mode: "aller-retour",            // ou "boucle"
//     etapes: [
//       { colonne: 27, ligne: 20, pause: 2 },
//       { colonne: 33, ligne: 20, pause: [3, 6], anim: "attenteTete" },
//     ],
//   }
//
// · `pause` : un nombre de secondes, ou DEUX (un intervalle tiré au hasard).
//   L'intervalle vaut mieux dès qu'il y a plusieurs PNJ : des rondes réglées
//   à la seconde près se synchronisent, et une garnison au pas cadencé fait
//   mécanique, pas vivante.
// · `anim` : une animation du modèle, jouée EN ARRIVANT sur l'étape (le moine
//   qui prie au pied des marches). Elle va jusqu'au bout avant la suite : le
//   verrou d'attente de `mettreAJourPnj` s'en charge déjà. Un nom d'animation
//   que le modèle n'a pas est signalé en console plutôt qu'ignoré en silence.
// · `mode` : "aller-retour" repart en sens inverse arrivé au bout (A→B→C→B→A) ;
//   "boucle" revient à la première étape (A→B→C→A).
//
// ⚠ IL AVANCE AXE PAR AXE, jamais en diagonale — comme la halte de l'errance,
// et pour la même raison : les planches n'ont que quatre orientations, une
// diagonale obligerait à choisir laquelle montrer et le personnage glisserait
// de travers.
const BLOQUE_AVANT_DE_RENONCER = 1.5;   // s d'obstacle avant de passer à la suite

function majTrajet(pnj, dt, libre) {
  if (pnj.pause > 0) { pnj.pause -= dt; pnj.mode = "arret"; return; }
  const etapes = pnj.trajet.etapes;
  if (!etapes?.length) { pnj.mode = "arret"; return; }
  const but = etapes[pnj.etape];
  const dx = but.x - pnj.x, dy = but.y - pnj.y;

  // ARRIVÉ : on souffle le temps demandé, on joue l'animation s'il y en a une,
  // puis on vise l'étape suivante.
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
    pnj.x = but.x; pnj.y = but.y;
    pnj.mode = "arret";
    pnj.bloqueDepuis = 0;
    if (but.pause) {
      pnj.pause = Array.isArray(but.pause) ? alea(but.pause[0], but.pause[1]) : but.pause;
    }
    if (but.anim && !jouerAnimation(pnj, but.anim)) {
      // Une animation absente ne doit pas disparaître sans bruit : c'est une
      // faute de frappe dans le plan du quartier, et sans ce message on
      // chercherait pourquoi le bonhomme ne fait rien à l'arrivée.
      console.error(`⛔ PNJ « ${pnj.modele.id} » : l'animation « ${but.anim} » de son trajet `
        + `n'existe pas (connues : ${Object.keys(pnj.modele.sprite.anims).join(", ")}).`);
      delete but.anim;   // on ne le redira pas à chaque tour de ronde
    }
    pnj.etape = etapeSuivante(pnj);
    return;
  }

  // EN ROUTE : ON FINIT UN AXE AVANT D'ATTAQUER L'AUTRE — l'horizontale
  // d'abord, puis la verticale. Le trajet se fait donc en L.
  //
  // ⚠ Surtout PAS « on corrige l'axe le plus en retard » : quand les deux
  // écarts sont égaux, ça change d'axe À CHAQUE IMAGE. Mesuré au banc d'essai :
  // le PNJ descendait en diagonale par un escalier d'un pixel, et comme la
  // direction donne la pose à dessiner, il clignotait soixante fois par
  // seconde entre « marche à gauche » et « marche en haut ». C'est le même
  // défaut que l'errance a déjà payé — elle, elle fixe un cap et s'y tient.
  if (Math.abs(dx) > 1) pnj.direction = dx > 0 ? "droite" : "gauche";
  else pnj.direction = dy > 0 ? "bas" : "haut";
  const pas = VITESSE * dt;
  let nx = pnj.x, ny = pnj.y;
  if (pnj.direction === "gauche") nx = Math.max(but.x, pnj.x - pas);
  else if (pnj.direction === "droite") nx = Math.min(but.x, pnj.x + pas);
  else if (pnj.direction === "haut") ny = Math.max(but.y, pnj.y - pas);
  else ny = Math.min(but.y, pnj.y + pas);

  const verdict = libre ? libre(nx, ny) : true;
  // LE HÉROS BOUCHE LE PASSAGE : on patiente, on ne renonce pas. C'est lui qui
  // s'écartera, et une ronde qui change d'avis parce qu'on s'est mis devant
  // n'aurait plus rien d'une ronde.
  if (verdict === "attendre") { pnj.mode = "arret"; return; }
  if (verdict !== true) {
    // UN VRAI OBSTACLE (mur, autre PNJ). On insiste un court moment — le
    // gêneur peut être un PNJ en train de passer — puis on abandonne CETTE
    // étape pour la suivante, au lieu de pousser contre un mur jusqu'à la fin
    // des temps. Le trajet est écrit à la main : s'il traverse un mur, c'est
    // une erreur de tracé, et on la dit une fois.
    pnj.mode = "arret";
    pnj.bloqueDepuis = (pnj.bloqueDepuis ?? 0) + dt;
    if (pnj.bloqueDepuis >= BLOQUE_AVANT_DE_RENONCER) {
      if (!pnj.trajetCrie) {
        console.warn(`⚠ PNJ « ${pnj.modele.id} » : étape ${pnj.etape} de son trajet `
          + `inatteignable (obstacle). Il passe à la suivante — le tracé est à revoir `
          + `dans data/zones.js.`);
        pnj.trajetCrie = true;
      }
      pnj.bloqueDepuis = 0;
      pnj.etape = etapeSuivante(pnj);
    }
    return;
  }
  pnj.bloqueDepuis = 0;
  pnj.mode = "marche";
  pnj.x = nx; pnj.y = ny;
}

// Quelle étape viser après celle-ci ? C'est le seul endroit où les deux modes
// diffèrent, et il tient en quatre lignes — d'où le choix de ne pas en faire
// deux fonctions.
function etapeSuivante(pnj) {
  const n = pnj.trajet.etapes.length;
  if (n < 2) return 0;
  if (pnj.trajet.mode === "boucle") return (pnj.etape + 1) % n;
  // Aller-retour : on rebondit sur les deux bouts. `sens` vaut +1 ou -1.
  if (pnj.etape + pnj.sens >= n || pnj.etape + pnj.sens < 0) pnj.sens = -pnj.sens;
  return pnj.etape + pnj.sens;
}

function majErrance(pnj, dt, libre) {
  if (pnj.pause > 0) { pnj.pause -= dt; pnj.mode = "arret"; return; }
  const e = pnj.errance;
  if (pnj.reste <= 0) {
    const h = e.halte;
    if (!pnj.versHalte && h && Math.random() < h.chance) pnj.versHalte = true;
    if (pnj.versHalte) {
      const dx = h.x - pnj.x, dy = h.y - pnj.y;
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {     // arrivé : il contemple
        pnj.versHalte = false;
        pnj.pause = alea(h.pause[0], h.pause[1]);
        pnj.mode = "arret";
        return;
      }
      // On corrige l'axe le plus en retard, jamais les deux à la fois : les
      // planches n'ont que quatre orientations, une diagonale ferait glisser.
      if (Math.abs(dx) >= Math.abs(dy)) {
        pnj.direction = dx > 0 ? "droite" : "gauche";
        pnj.reste = Math.min(Math.abs(dx), PAS_MAX);
      } else {
        pnj.direction = dy > 0 ? "bas" : "haut";
        pnj.reste = Math.min(Math.abs(dy), PAS_MAX);
      }
    } else {
      // On ne tire QUE parmi les directions où il reste de la place. Avant, le
      // tirage était aveugle : arrivé dans un coin de son rectangle, le moine
      // choisissait une fois sur deux un cap qui pointait DEHORS, avançait de
      // zéro pixel, et recommençait. Mesuré : il passait l'essentiel de son
      // temps coincé dans le coin haut-droit à piocher des culs-de-sac.
      const place = {
        gauche: pnj.x - e.xMin, droite: e.xMax - pnj.x,
        haut: pnj.y - e.yMin, bas: e.yMax - pnj.y,
      };
      const possibles = DIRECTIONS.filter((d) => place[d] >= PAS_MIN);
      const choix = possibles.length ? possibles : DIRECTIONS;   // filet : rectangle minuscule
      pnj.direction = choix[Math.floor(Math.random() * choix.length)];
      // … et on ne vise jamais plus loin que le bord : il s'arrête AVANT de
      // pousser contre, au lieu de buter puis de renoncer.
      pnj.reste = Math.min(alea(PAS_MIN, PAS_MAX), Math.max(0, place[pnj.direction]));
    }
  }
  const pas = VITESSE * dt;
  let nx = pnj.x, ny = pnj.y;
  if (pnj.direction === "gauche") nx = Math.max(e.xMin, pnj.x - pas);
  else if (pnj.direction === "droite") nx = Math.min(e.xMax, pnj.x + pas);
  else if (pnj.direction === "haut") ny = Math.max(e.yMin, pnj.y - pas);
  else ny = Math.min(e.yMax, pnj.y + pas);
  // Trois réponses possibles du terrain :
  //   true       → libre, on avance ;
  //   "attendre" → c'est LE HÉROS qui bouche le passage : on ne se détourne
  //                pas, on patiente sur place jusqu'à ce qu'il dégage ;
  //   false      → un mur, la fontaine, un autre PNJ : on écourte la portion
  //                et on repartira ailleurs.
  // Sans ça il faudrait dessiner son rectangle à la main autour de chaque
  // obstacle — et il les traverserait quand même.
  const verdict = libre ? libre(nx, ny) : true;
  if (verdict === "attendre") { pnj.mode = "arret"; return; }
  const bloque = verdict !== true;
  // Buté en allant à sa halte : il renonce, sinon il pousserait contre
  // l'obstacle indéfiniment (le cap vers la halte se redonnerait sans fin).
  if (bloque) pnj.versHalte = false;
  const avance = bloque ? 0 : Math.abs(nx - pnj.x) + Math.abs(ny - pnj.y);
  // RIEN N'A BOUGÉ (bord du rectangle, mur, autre PNJ). On passe à « arrêt »
  // pour CETTE image : jouer l'animation de marche alors que le personnage ne
  // se déplace pas d'un pixel le faisait clignoter entre deux poses, une image
  // à la fois — c'est exactement le défaut que Brioche a vu. La portion
  // s'arrête là et il souffle avant de repartir ailleurs.
  if (avance < pas * 0.5) {
    pnj.mode = "arret";
    pnj.reste = 0;
    pnj.pause = alea(SOUFFLE_MIN, SOUFFLE_MAX);
    return;
  }
  pnj.mode = "marche";
  pnj.x = nx; pnj.y = ny;
  pnj.reste -= avance;
  if (pnj.reste <= 0) pnj.pause = alea(SOUFFLE_MIN, SOUFFLE_MAX);
}

// L'animation de marche pour une direction. Une planche peut n'avoir que les
// profils (c'est le cas de la plupart) : on retombe alors sur la frame « debout »
// qui regarde dans le bon sens, et c'est le rebond qui dit le mouvement.
const ANIM_MARCHE = { bas: "marcheBas", haut: "marcheHaut", gauche: "marcheGauche", droite: "marcheDroite" };
function animMarche(s, dir) {
  const a = s.anims[ANIM_MARCHE[dir]];
  if (a) return a;
  const f = s.regard?.[dir];
  return f === undefined ? s.anims.debout : { frames: [f], ips: 1, boucle: true };
}

export function dessinerPnj(ctx, pnj) {
  if (!pnj.planche) return;
  const s = pnj.modele.sprite;

  // L'OMBRE PORTÉE, posée avant le corps. Même fonction que pour le héros
  // (core/ombre.js) : c'est ce qui fait que tout le monde est éclairé pareil.
  // L'empreinte des pieds d'un PNJ vaut environ 45 % de la largeur de sa case
  // (mesuré sur les planches : 47 px de pieds pour 104 px de case).
  // ⚠ UN PERSONNAGE ASSIS N'A PAS L'OMBRE D'UN PERSONNAGE DEBOUT. Debout, le
  // contact au sol est une petite empreinte sous les pieds ; assis, c'est TOUT
  // LE BAS DU CORPS qui touche — large, et plus haut que les bottes. Avec
  // l'ombre par défaut, le clochard avait une tache étroite sous les pieds, loin
  // de sa masse : il lévitait. Le modèle peut donc régler son ombre avec
  // `ombre: { largeur, dy }` — `dy` NÉGATIF la remonte sous les fesses.
  const o = pnj.modele.ombre;
  dessinerOmbre(ctx,
    pnj.x + s.caseL / 2,
    pnj.y + s.caseH - 2 + (o?.dy ?? 0),
    o?.largeur ?? s.caseL * 0.45);

  // Quelle image dessiner ?
  let frame;
  if (pnj.mode === "face" && s.regard) {
    // Tourné vers le héros (on lui parle) : frame « debout » fixe selon le regard.
    frame = s.regard[pnj.regard] ?? s.regard.bas;
  } else {
    // Sinon : animation selon ce qu'il fait. `marcheGauche/Droite` peuvent ne pas
    // exister (PNJ stationnaire) → on retombe sur `debout`.
    const marche = (dir) => animMarche(s, dir);
    let anim, fige = false, t = pnj.t;
    if (pnj.enAttente && s.anims[pnj.animAttente]) {
      // Animation passive en cours : sa propre horloge, jouée une seule fois.
      anim = s.anims[pnj.animAttente];
      t = pnj.attenteT;
    } else if (pnj.mode === "marche") {
      anim = marche(pnj.direction);
    } else if (pnj.mode === "face") {
      anim = marche(pnj.direction); // PNJ sans `regard` : debout, 1re frame
      fige = true;
    } else {
      anim = pnj.animRepos ?? s.anims.debout;   // cf. `regardRepos` du modèle
    }
    if (fige) t = 0;
    let i = Math.floor(t * anim.ips);
    i = anim.boucle ? i % anim.frames.length : Math.min(i, anim.frames.length - 1);
    frame = anim.frames[i];
  }

  // `teinte` (optionnelle) : filtre CSS appliqué à la planche — permet de décliner
  // un même sprite en un autre personnage (comme les ennemis, cf. dessinerEnnemi).
  if (pnj.modele.teinte) ctx.filter = pnj.modele.teinte;
  // Rebond : seul le CORPS monte, l'ombre (posée plus haut) reste au sol.
  // ⚠ UNIQUEMENT quand la direction n'a PAS de vrai cycle de marche. Un cycle
  // dessiné à la main contient déjà son propre balancement ; lui superposer un
  // rebond du moteur, à une autre cadence, fait battre les deux et le
  // personnage tremble. Le rebond n'est là que pour sauver les directions qui
  // n'ont qu'une pose fixe.
  const vraiCycle = Boolean(s.anims[ANIM_MARCHE[pnj.direction]]);
  const rebond = pnj.mode === "marche" && !vraiCycle
    ? REBOND[Math.floor(pnj.t * REBOND_IPS) % 4] : 0;
  ctx.drawImage(
    pnj.planche,
    frame * s.caseL, 0, s.caseL, s.caseH,
    Math.round(pnj.x), Math.round(pnj.y) + rebond, s.caseL, s.caseH
  );
  if (pnj.modele.teinte) ctx.filter = "none";

  if (pnj.proche && pnj.modele.nom) {
    ctx.save();
    const nom = pnj.modele.nom;
    const cx = Math.round(pnj.x + s.caseL / 2);
    const cy = Math.round(pnj.y) - 2;
    ctx.font = police(10, POLICE_NOM);
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const larg = ctx.measureText(nom).width;
    ctx.fillStyle = "rgba(10, 8, 5, 0.78)";
    ctx.beginPath();
    ctx.roundRect(cx - larg / 2 - 4, cy - 13, larg + 8, 13, 3);
    ctx.fill();
    ctx.fillStyle = "#f0e4b0";
    ctx.fillText(nom, cx, cy);
    ctx.restore();
  }
}

// Le « pied » du PNJ, pour ordonner l'affichage (qui passe devant qui)
export function piedsPnj(pnj) {
  return pnj.y + pnj.modele.sprite.caseH;
}

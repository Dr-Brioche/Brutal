// Bibliothèque des PNJ (personnages non-joueurs de la ville, contenu pur).
//
// ---- LE VOCABULAIRE DES ANIMATIONS (le MÊME pour tout le jeu) --------------
// Une animation porte le RÔLE qu'elle joue, jamais le geste qu'elle montre :
// on lit le code pour savoir quand elle passe, pas à quoi elle ressemble.
//
//   debout          immobile, au repos. TOUT LE MONDE en a une (PNJ, ennemis,
//                   héros) — c'est le repli quand rien d'autre ne s'applique.
//   marcheBas/Haut/Gauche/Droite   un cycle de marche par direction.
//   attente…        jouée de temps en temps À L'ARRÊT, une fois, pour que le
//                   personnage respire. Plusieurs variantes possibles, d'où le
//                   suffixe : attenteTete, attenteMains… Réglée par le bloc
//                   `attente: { anims, min, max }` du modèle.
//   soin, attaque, touche…   jouées À LA DEMANDE par le jeu, nommées d'après
//                   CE QUI SE PASSE (le moine « soigne » ; qu'il le fasse en
//                   bénissant est un détail de dessin, pas une information).
//
// (Avant décembre c'était un patchwork : `repos` ici, `idle` chez les ennemis,
// `passive`, `recueillement`, `mainsJointes`, `benediction`… On ne pouvait pas
// deviner lesquelles le moteur déclenchait tout seul.)
//
// Comme les ennemis : stats/planche + comment lire la planche.
// Les PNJ vivent sur la CARTE (échelle réduite, comme le héros), pas en combat.
//
//   planche : la planche générée par outils/importer_<pnj>.py
//   sprite  : caseL/caseH + `regard` (frame par direction) + animations
//
// RÈGLE ABSOLUE DES PNJ : quand on lui PARLE (ouverture du dialogue), le PNJ se
// tourne vers le héros (bas/haut/gauche/droite selon d'où on l'aborde) — JAMAIS
// juste en passant à côté. Chaque planche fournit donc 4 frames « debout » de
// regard, listées dans `sprite.regard`. Tout nouveau PNJ DOIT en avoir (cf. le
// pipeline d'import : lignes face / dos / profil gauche / profil droit).

// ⚠ VERSION D'ESSAI — nouvelle planche de Brioche (décembre), montée par
// outils/importer_moine.py à partir de 8 vues. Pour revenir à l'ancienne :
// remettre planche "images/pnj/fanatique.png" et le bloc `sprite` d'avant
// (caseL 104, caseH 88, regard 0/8/12/16, anims attente + marcheGauche/Droite,
// `attente` et `pauseBout`) — le fichier d'origine est toujours là.
//
// La planche est un TOUR SUR SOI-MÊME de 8 orientations à 45°, PAS un cycle de
// marche : il n'y a donc ni `marcheGauche` ni `marcheDroite`. Le moteur tient
// la frame « debout » de la bonne direction et c'est le rebond de marche
// (entities/pnj.js) qui donnerait le mouvement — en attendant de vraies images
// de pas. Il est STATIONNAIRE pour l'instant (décision Brioche).
export const FANATIQUE = {
  id: "fanatique",
  nom: "Luc l'hérétique",
  planche: "images/pnj/moine.png",
  sprite: {
    caseL: 72,   // large : la bénédiction écarte les bras sur 68 px
    caseH: 64,
    // Sa ligne de contact est 1 px au-dessus du bas de la case : sans ça, posé
    // sur la même rangée que les autres, il flotte d'un pixel. (Le chiffre
    // était auparavant noyé dans un « - 49 » écrit à la main dans principal.js,
    // à côté d'un « - 48 » qui aurait été la formule commune.)
    ajustePieds: -1,
    // Les 4 orientations utiles dans la rotation (cf. le tableau de l'importeur).
    // ⚠ Sa planche est un tour sur soi-même de HUIT vues à 45° : les cardinales
    // y sont donc en 0 / 2 / 4 / 6, pas 0 / 1 / 2 / 3. Les cases impaires sont
    // des TROIS-QUARTS, que le jeu ne doit jamais montrer (il est en 4
    // directions). Ne pas recopier ici le `regard` des marchands, dont la
    // planche n'a que 4 vues — l'erreur a été faite le 09/12/2026 et le moine
    // s'est mis à regarder de biais.
    // Le sens des profils a été établi par la mesure : la silhouette de 1.png et
    // le miroir de 5.png coïncident à 99 %, et le visage de 1.png pointe à gauche.
    regard: { bas: 0, droite: 2, haut: 4, gauche: 6 },
    anims: {
      debout: { frames: [0], ips: 1, boucle: true },   // debout, mains jointes sur la croix
      // Cycles de marche, ajoutés au fur et à mesure que Brioche les fournit en
      // GIF. L'importeur imprime la ligne à recopier (cases + vitesse déduite de
      // la durée du GIF) — ne pas la réécrire à la main, les numéros bougent dès
      // qu'on ajoute une direction.
      marcheBas: { frames: [8, 9, 10, 11, 12, 13], ips: 5, boucle: true },
      marcheHaut: { frames: [14, 15, 16, 17, 18, 19], ips: 5, boucle: true },
      marcheGauche: { frames: [20, 21, 22, 23, 24, 25], ips: 5, boucle: true },
      marcheDroite: { frames: [26, 27, 28, 29, 30, 31], ips: 5, boucle: true },
      // Les deux animations d'ATTENTE : jouées UNE fois (boucle: false),
      // seulement à l'arrêt, et tirées AU HASARD l'une ou l'autre — cf. `attente`
      // en bas du bloc. Il baisse la tête, ou il lève et joint les mains.
      attenteTete: { frames: [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42], ips: 5, boucle: false },
      attenteMains: { frames: [43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57], ips: 5, boucle: false },
      // Bénédiction : jouée À LA DEMANDE quand il soigne le héros (jamais toute
      // seule), via jouerAnimation() — cf. parlerAuFanatique dans principal.js.
      soin: { frames: [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74],
                     ips: 5, boucle: false },
    },
  },
  // De temps en temps, il s'arrête et prie. `anims` (au pluriel) = le jeu en
  // TIRE UNE AU HASARD à chaque passe, pour qu'il ne refasse pas éternellement
  // le même geste ; en ajouter une de plus, c'est une ligne ici et une dans
  // outils/importer_moine.py. Le délai est retiré au hasard entre les deux
  // bornes après chaque passe ; majAttente (entities/pnj.js) coupe l'animation
  // dès qu'il se remet à marcher, et gèle le compte à rebours tant qu'il
  // marche — sinon il prierait en glissant.
  attente: { anims: ["attenteTete", "attenteMains"], min: 6, max: 16 },
};

// ---- LES PNJ DE MÉTIER DE LA VILLE ------------------------------------------
//
// SIX PNJ, UN SEUL BLOC `sprite`. Marchand, courtier, commissaire-priseur,
// banquier, maître d'arène ET forgeron ont la même géométrie (case de 104×88,
// 4 vues cardinales, pas d'animation d'attente) : seul leur fichier de planche
// change, et il vit dans `planche`, pas dans `sprite`. Un objet partagé plutôt
// que six copies — et le jour où la géométrie bouge, elle bouge en un endroit.
// (creerPnj ne modifie jamais `modele.sprite`, le partage est donc sûr.)
//
// TROIS d'entre eux partagent encore la PLANCHE du marchand — marchand,
// courtier et banquier : trois nains de métier identiques à l'écran, que le
// JOUEUR distingue par leur NOM affiché au-dessus d'eux et par le dialogue qui
// s'ouvre. (Avant, ils étaient le même sprite TEINTÉ en bleu / vert ; Brioche a
// tranché pour l'identique en attendant des planches propres — décembre, et
// elles arrivent une par une.) Forgeron, maître d'arène et commissaire-priseur
// ont déjà la leur.
//
// La planche est un TOUR SUR SOI-MÊME des 4 orientations cardinales, montée par
// outils/importer_marchand.py. Ce n'est PAS un cycle de marche : ils sont
// STATIONNAIRES. Ce qu'on en tire, c'est la règle absolue des PNJ — ils se
// tournent vers le héros dès qu'on se colle à eux.
//
// Le sens des vues a été établi par la MESURE, pas à l'œil : la case 0 porte
// 204 px de PEAU (visage et mains) contre 50 à la case 2 — c'est ce qui sépare
// la face du dos, que la silhouette seule confond. Les cases 1 et 3 se
// recouvrent à 89 % une fois l'une retournée : ce sont les deux profils (pas
// 100 %, parce que la lanterne, la hache et le bâton ne se reflètent pas).
//
// ⚠ La CASE reste de 104×88 alors que le nain n'en occupe que 62 : c'est voulu.
// Garder la case d'avant, c'est garder la position et la boîte d'obstacle des
// cinq PNJ, réglées à la main dans principal.js. Le vide autour ne coûte rien.
//
// ⚠ Aucun n'a d'animation d'attente : ces planches n'ont que des orientations.
// Deux en avaient une qui est partie avec leur ancienne planche — le marchand
// lançait une pièce, le forgeron tapait au marteau. Les deux anciennes planches
// sont gardées dans leur dossier `sources-…` si on veut les revoir. Dès que
// Brioche fournit un GIF d'attente, ça se branche comme pour le moine : une
// ligne `attenteXxx` dans `anims` + un bloc `attente: { anims, min, max }`.
const SPRITE_TOUR_4 = {
  caseL: 104,
  caseH: 88,
  // ⚠ QUATRE cases, donc 0/1/2/3. Demander une case 4 ou 6 (les index de
  // l'ancienne planche à 8 vues) fait pointer HORS de l'image : le navigateur
  // ne dessine alors rien du tout, sans la moindre erreur en console — le PNJ
  // disparaît en ne laissant que son ombre et son nom. C'est exactement le bug
  // du 09/12/2026.
  regard: { bas: 0, droite: 1, haut: 2, gauche: 3 },
  anims: {
    debout: { frames: [0], ips: 1, boucle: true },   // debout, de face
  },
};

// Marchand de TEST : permet de récupérer toutes les armes/armures gratuitement
// pour essayer le stuff.
export const MARCHAND = {
  id: "marchand",
  nom: "Renaud",
  planche: "images/pnj/marchand.png",
  sprite: SPRITE_TOUR_4,
};

// Baldrik le courtier : tient l'HÔTEL DES VENTES (pilier économie / Deep-Market).
export const COURTIER = {
  id: "courtier",
  nom: "Baldrik",
  planche: "images/pnj/marchand.png",
  sprite: SPRITE_TOUR_4,
};

// Magnar le commissaire-priseur : tient la VENTE AUX ENCHÈRES du soir (pilier
// économie, contenu tardif — talent « Title of Nobility » requis). Sa planche
// est à lui depuis décembre : robe verte à galons d'or, barbe nouée, registre
// sous le bras — on voit au premier coup d'œil que c'est le notable de la place.
export const COMMISSAIRE = {
  id: "commissaire",
  nom: "Magnar",
  planche: "images/pnj/commissaire.png",
  sprite: SPRITE_TOUR_4,
};

// Grimbrück le banquier : tient la BANQUE de Brütàl (coffre-fort à rendement sûr
// + investissements risqués dans des sociétés naines). Accès libre (pas de titre).
// Sa planche est à lui depuis décembre : manteau grenat à galons d'or, fourrure
// aux épaules, barbe noire et sacoches à parchemins — l'homme d'argent, pas un
// boutiquier de plus.
export const BANQUIER = {
  id: "banquier",
  nom: "Grimbrück",
  planche: "images/pnj/banquier.png",
  sprite: SPRITE_TOUR_4,
};

// ⚠ PNJ DE TEST (à retirer avant l'export final) : le « Maître d'arène », tout au
// nord de la place. Lui parler ouvre un simulateur de combat où l'on choisit
// jusqu'à 5 places de monstres. Il a sa propre planche depuis décembre (un nain
// au pantalon rayé, un lézard sur l'épaule) : s'il part à l'export, elle part
// avec lui — images/pnj/maitre-arene.png et son dossier sources-maitre-arene/.
export const MAITRE_ARENE = {
  id: "maitre-arene",
  nom: "Arena Master",
  planche: "images/pnj/maitre-arene.png",
  sprite: SPRITE_TOUR_4,
};

// Ferran le forgeron : stationnaire. Lui parler ouvre la FORGE. Sa planche est à
// LUI (il ne ressemble pas aux marchands : tablier de cuir, marteau, cigare),
// mais sa géométrie est la même — d'où le bloc sprite partagé.
export const FORGERON = {
  id: "forgeron",
  nom: "Ferran",
  planche: "images/pnj/forgeron.png",
  sprite: SPRITE_TOUR_4,
  // Il est tout en bas de la place : on le voit DE DOS quand il ne se passe
  // rien. Ça casse l'alignement de PNJ qui fixent tous le joueur, et ça lui
  // donne l'air de vaquer à ses affaires. Il se retourne quand on l'aborde,
  // comme tout le monde.
  regardRepos: "haut",
};

// LES GARDES DE LA PORTE : deux soldats plantés de part et d'autre de la sortie
// est de la ville (cotte de mailles, heaume, hache et écu aux marteaux croisés).
// Ce sont des SENTINELLES : elles tiennent le poste, elles sont solides, elles
// tournent la tête quand on se colle à elles comme tout PNJ, et elles ont quatre
// répliques tirées au hasard (cf. parlerAuGarde dans principal.js). Au
// repos ils regardent vers la GAUCHE, c'est-à-dire vers la place : un garde de
// porte surveille sa ville, pas le mur dans son dos. Un seul modèle pour les
// deux : c'est la même tenue réglementaire, et rien ne distingue deux factionnaires.
// ⚠ LE GARDE A SA PROPRE GÉOMÉTRIE, il ne partage PLUS `SPRITE_TOUR_4`.
// Depuis le 14/12 il a un CYCLE DE MARCHE dans les quatre directions (24 cases
// de plus derrière les 4 orientations), parce qu'il PATROUILLE devant son poste.
// Les cinq autres PNJ de métier n'ont toujours que 4 cases : leur donner ces
// numéros de cases pointerait HORS de leur image, et un sprite hors image ne
// dessine rien du tout, sans la moindre erreur en console — c'est le bug du
// 09/12 qui avait rendu le maître d'arène invisible.
//
// Les numéros ci-dessous sont IMPRIMÉS par outils/importer_pnj.py. Ne pas les
// réécrire à la main : ils bougent dès qu'on ajoute une direction.
export const GARDE = {
  id: "garde",
  nom: "Guard of Brütàl",   // nom COMMUN → traduit (clé `pnj.garde`), cf. i18n_donnees.js
  planche: "images/pnj/garde.png",
  sprite: {
    caseL: 104,
    caseH: 88,
    regard: { bas: 0, droite: 1, haut: 2, gauche: 3 },
    anims: {
      debout: { frames: [0], ips: 1, boucle: true },
      marcheBas: { frames: [4, 5, 6, 7, 8, 9], ips: 5, boucle: true },
      marcheHaut: { frames: [10, 11, 12, 13, 14, 15], ips: 5, boucle: true },
      marcheGauche: { frames: [16, 17, 18, 19, 20, 21], ips: 5, boucle: true },
      marcheDroite: { frames: [22, 23, 24, 25, 26, 27], ips: 5, boucle: true },
    },
  },
  regardRepos: "gauche",
};

// Le CLOCHARD, assis contre le mur ouest de la place. Il mendie, de plus en
// plus cher, et finit par rendre quelque chose (cf. systems/clochard.js).
//
// ⚠ SEUL PNJ DU JEU À NE PAS SE TOURNER VERS LE HÉROS, et c'est voulu :
// `regardFixe` coupe le pivot, parce qu'un bonhomme ASSIS en tailleur ne fait
// pas volte-face quand on arrive. Il garde donc le regard de `regardRepos`. Il
// reste solide et on lui parle normalement : seul le pivot saute.
//
// ⚠ ET IL REGARDE VERS LE BAS, pas de profil. Essayé de profil d'abord, adossé
// au mur ouest : les jambes tendues sur le côté, sans rien sous lui, on aurait
// dit qu'il FLOTTAIT. De face, assis en tailleur, la pose se lit tout de suite.
// D'où sa place : le dos au mur NORD (celui qui est derrière lui à l'écran),
// dans le coin nord-ouest.
export const CLOCHARD = {
  id: "clochard",
  nom: "Beggar",            // nom COMMUN → traduit (clé `pnj.clochard`)
  planche: "images/pnj/clochard.png",
  sprite: SPRITE_TOUR_4,
  regardRepos: "bas",
  regardFixe: true,
  // Son ombre est plus LARGE et plus HAUTE que celle d'un PNJ debout : assis, ce
  // n'est pas l'empreinte des pieds qui touche le sol mais tout le bas du corps.
  // Avec l'ombre par défaut (étroite, sous les bottes), il avait l'air de léviter.
  ombre: { largeur: 72, dy: -4 },
};

// TOUS LES PNJ, en une liste. Le préchargement des planches s'en sert
// (principal.js) : avant, il citait les PNJ un par un et en oubliait quatre —
// ça ne se voyait pas tant qu'ils partageaient la planche du marchand, mais le
// jour où le maître d'arène a eu la sienne, elle n'a jamais été chargée et il
// est devenu INVISIBLE, sans la moindre erreur. Un PNJ ajouté ici est chargé,
// point. Ne pas l'oublier en créant un nouveau PNJ.
export const PNJ_TOUS = [FANATIQUE, MARCHAND, COURTIER, COMMISSAIRE, BANQUIER,
                         MAITRE_ARENE, FORGERON, GARDE, CLOCHARD];

// LES MODÈLES PAR IDENTIFIANT. Depuis que les PNJ sont posés dans le plan de
// leur quartier (`pnjs` dans data/zones.js), le plan ne cite qu'un NOM —
// « marchand », « garde » — et c'est cette table qui rend le modèle. Un id
// écrit de travers est signalé en console au lieu de créer un PNJ fantôme.
// Elle se construit depuis PNJ_TOUS : impossible d'ajouter un PNJ ici et de
// l'oublier là.
export const PNJ_PAR_ID = Object.fromEntries(PNJ_TOUS.map((m) => [m.id, m]));

// Les zones du jeu : chaque zone est un PLAN dessiné en caractères.
// Une ligne de texte = une rangée de tuiles de 32x32 pixels.
//
//   #  mur / roche (bloque le passage)
//   .  sol de la ville (dallage, aucune rencontre)
//   ,  sol des souterrains (roche brute — les monstres peuvent attaquer)
//   M  entrée de mine (point d'intérêt, plus tard : la Profondeur)
//   P  porte / passage entre deux zones
//   B  empreinte d'un BÂTIMENT ILLUSTRÉ : ça bloque, et ça ne dessine que le
//      sol — le dessin posé par-dessus la recouvre (voir `batiments` ci-dessous)
//
// `batiments` pose les grands dessins de images/batiments/ sur la zone :
//   { id, colonne, ligne }  avec id pris dans jeu/data/batiments.js, et
//   colonne/ligne = la case du COIN BAS GAUCHE du dessin (sa dernière rangée).
// Le dessin ne bloque RIEN par lui-même : c'est l'empreinte `B` du plan qui
// décide de ce qu'on peut traverser. Cf. jeu/world/batiments.js.
//
// `portails` relie chaque porte 'P' à sa destination :
//   { colonne, ligne } = la case de la porte
//   vers   = l'id de la zone d'arrivée (voir ZONES en bas)
//   entree = la case où le héros réapparaît dans la zone d'arrivée
//
// (Chaque ligne d'un plan doit garder exactement la même longueur.)

// `monstres` : les IDS de monstres qui peuvent surgir dans la zone (cf.
// data/ennemis.js). La composition d'un groupe (taille + types) est tirée par
// composerGroupe(). Une zone sans `monstres` est sûre (aucune rencontre).

// ----- La ville de Brütàl (cité naine, sûre) -------------------------------
export const CITY = {
  nom: "Brütàl — the City",
  musique: "ambiance-city",
  // `ville: true` : c'est un QUARTIER de la cité, pas un souterrain. C'est ce
  // drapeau qui décide qu'on y dessine les PNJ et les bâtiments illustrés, et
  // qu'on n'y croise pas de monstres. La ville en comptera plusieurs, reliés
  // par des portes.
  ville: true,
  depart: { colonne: 37, ligne: 14 },
  // Aucun `monstres` : la ville est un havre, pas de combat.
  // Murs en `H` (pierre taillée grise claire) — distincts de la roche brute `#`
  // des mines. Les `##` intérieurs sont des bâtiments/blocs décoratifs.
  //
  // Les `=` sont les RUES PAVÉES (cf. `route` dans data/tuiles.js). Elles ne
  // changent RIEN au jeu — on y marche comme sur le reste du sol : elles
  // donnent sa forme à la ville. Le tracé : une GRANDE AVENUE d'est en ouest
  // qui part de la porte (ligne 13), un axe nord-sud au centre, et un anneau
  // qui fait le tour du quartier central en passant devant les boutiques.
  plan: [
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
    "H..........................................H",
    "H.wwww...HHHHH..HHH........HHHH...HHHH.....H",
    "H....w...HHHHH..HHHH....=..HHHH...HHHH.....H",
    "H....w...HHHHH...HHH....=....HHH..HH.......H",
    "H....wwwwHH.............=....HHH..HH.......H",
    "H........HH.............=..................H",
    "H.....=================================....H",
    "H.....=..........HH.....=...H....HHHH.=....H",
    "H.....=..HHHHH.HHHH.....=...HH...HHHH.=....H",
    "H.....=....HH..HHHH.....=...HH...HHHH.=....H",
    "H.....=....HH...........=........HH...=....H",
    "H.....=....HH...........=.............=....H",
    "P..=======================================PH",
    "H.....=.HHHHH...........=.............=....H",
    "H.....=.HHHHH...HHH.....=.HHH.........=....H",
    "H.....=.HHH....HHHHH....=.HHH.........=....H",
    "H.....=.HHH....HHHHH....=.HH..........=....H",
    "H.....=.........HHHH....=.............=....H",
    "H.....=================================....H",
    "H.................HHH...=..................H",
    "H.........HHHHH..HHHH...=..HHHHH...HHH.....H",
    "H........HHHHHH..HHH....=..HHHHH..HHHHH....H",
    "H........HHHH...........=..HHH....HHHH.....H",
    "H..........................HHH.............H",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  ],
  portails: [
    { colonne: 42, ligne: 13, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    // À l'OUEST, au bout de la grande avenue : la porte du quartier des Forges.
    { colonne: 0, ligne: 13, vers: "forges", entree: { colonne: 23, ligne: 17 } },
  ],
  batiments: [],
};

// ----- Le quartier des Forges (cité, sûr) ----------------------------------
// Le premier quartier à part entière : on y accède par la porte ouest de la
// Grand-Rue, et c'est là que travaille le forgeron.
//
// Les trois bâtiments sont des ILLUSTRATIONS (images/batiments/), pas des murs
// en tuiles : leur dessin est posé par `batiments`, et ce qui BLOQUE est écrit
// ici en `B`. Les deux ne coïncident pas exprès — la COUR DE LA FORGE est
// jouable, on y entre par l'ouverture de son muret, et quand on longe le muret
// il nous cache les jambes. C'est là que travaille le forgeron.
export const FORGES = {
  nom: "The Forge Quarter",
  musique: "ambiance-city",
  ville: true,
  depart: { colonne: 23, ligne: 17 },
  // Aucun `monstres` : on est en ville.
  // ⚠ RÈGLE APPRISE EN TRAÇANT CE PLAN : toute case couverte par un dessin et
  // située AU-DESSUS de sa ligne de base doit être SOLIDE. Sinon le héros y
  // marche, son tri de profondeur le met derrière l'image… et il DISPARAÎT.
  // L'empreinte est donc la boîte entière du dessin, moins les intérieurs
  // réellement jouables — ici la cour de la forge (rangées 24-25, colonnes
  // 16-19) et l'ouverture de son muret (rangées 26-27, colonnes 17-18).
  plan: [
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
    "H......................=...............H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBB....=.....BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBBBBBBBBBBB.BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBBBBBBBBBBB.BBBBBBBBB.H",
    "H.BBBBBBBBBBBBBBBBBBBBBBBBBB.BBBBBBBBB.H",
    "H..................BBBBBBBBB.BBBBBBBBB.H",
    "H..................BBBBBBBBB.BBBBBBBBB.H",
    "H..................BBBPPPBBB.BBBBBBBBB.H",
    "H======================================H",
    "H......................................H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBBBBBBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBB....BBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBB....BBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBB..BBBB=.BBBBBBBBBB....H",
    "H......BBBBBBBBBB..BBBB=.BBBBBBBBBB....H",
    "H======================================H",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  ],
  batiments: [
    { id: "guilde",      colonne: 2,  ligne: 12 },
    // Le poste de garde est collé À LA PORTE : sa propre porte donne sur
    // l'avenue, à deux pas du passage vers la Grand-Rue. C'est sa FACE qu'on
    // voit (il regarde le sud) ; ailleurs on posera `-dos` ou un profil.
    { id: "poste-garde", colonne: 29, ligne: 15 },
    // LA PORTE vers la Grand-Rue : un corps de garde posé au milieu du
    // quartier, pas un trou dans la muraille. Son arche est au-dessus des trois
    // `P` du plan (colonnes 22-24, rangée 15) — on entre dedans, l'écran fond
    // au noir, on est dans l'autre quartier.
    { id: "porte-forges", colonne: 19, ligne: 15 },
    { id: "forge-cour",  colonne: 7,  ligne: 27 },
    { id: "entrepot",    colonne: 25, ligne: 27 },
  ],
  portails: [
    { colonne: 22, ligne: 15, vers: "city", entree: { colonne: 1, ligne: 13 } },
    { colonne: 23, ligne: 15, vers: "city", entree: { colonne: 1, ligne: 13 } },
    { colonne: 24, ligne: 15, vers: "city", entree: { colonne: 1, ligne: 13 } },
  ],
};

// ----- Eastern Under-tunnels — souterrains à l'est de Brütàl (dangers) ------
export const EASTERN_UNDER_TUNNELS = {
  nom: "Eastern Under-tunnels",
  musique: "ambiance-eastern-under-tunnels", // ambiance d'exploration (pool aléatoire)
  depart: { colonne: 2, ligne: 13 },
  // Le repaire des gobelins : les 3 variantes (chaman "range" → groupes de 3+)
  // + l'ogre masqué (brute de niveau 3, pic de difficulté).
  monstres: ["gobelin", "gobelin-vif", "gobelin-chaman", "ogre-masque"],
  // Monstres de PROFONDEUR : orcs, blobs et molosses. Ils N'apparaissent QUE dans la
  // MINE (descentes `>`), à partir d'un certain étage — jamais dans cette zone de
  // surface (« eastern door »). Cf. poolMonstresMine() dans principal.js.
  monstresProfonds: [
    "orc-rodeur", "orc-guerrier", "orc-guerriere", "orc-brute", "orc-chamane",
    "blob-vert", "blob-jaune", "blob-rouge", "blob-bleu",
    "molosse", "molosse-feu", "molosse-sombre",
    "bear", "bones-bear", "armor-bear", // les ours : même meute que les molosses
    // Le peuple champignon (clan homogène : ils n'apparaissent qu'entre eux).
    "warrior-mushroom1", "warrior-mushroom2", "white-katana-mushroom",
    "black-mushroom-specialist", "mage-mushroom", "king-mushroom",
    // Le peuple de la CIRE (kobolds mineurs, niveaux 6-11) : autre clan homogène,
    // il prend le relais des champignons dans les étages profonds. Les deux
    // porte-cire ne sont PAS listés : ils n'arrivent qu'escortant le Roi.
    "kobolds-miner", "kobolds-miner-2", "kobolds-poison",
    "big-kobolds-miner", "fat-kobolds", "kobolds-king",
  ],
  niveauMobs: [1, 3], // fourchette de niveau des monstres de la zone (affichée au HUD)
  plan: [
    "############################################",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,##,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,#",
    "#,,,,,,,##,,,,,,,,,,,,,,,,##,,,,,,,,,,,,##,#",
    "#,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,##,#",
    "#,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,##,,,,,,,,##,,,,##,,,,,,,#",
    "#,,,,,,,,,##,,,,,,##,,,,,,,,##,,,,,,,,,,,,,#",
    "#,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#P,,,,M,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,#",
    "#,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,#",
    "#,,,,,##,,,,,,,,,,,,,,##,,,,,,,,,,,,,,##,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,##,,,,,,,,,,,,,,##,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "############################################",
  ],
  portails: [
    { colonne: 1, ligne: 13, vers: "city", entree: { colonne: 41, ligne: 13 } },
  ],
};

// Toutes les zones, accessibles par leur id (utilisé par les portails)
export const ZONES = {
  city: CITY,
  forges: FORGES,
  "eastern-under-tunnels": EASTERN_UNDER_TUNNELS,
};

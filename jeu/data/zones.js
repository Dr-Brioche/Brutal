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
  depart: { colonne: 46, ligne: 15 },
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
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
    "H.BBBBBBBBBB=...........=................=.........H",
    "H.BBBBBBBBBB=...........=................=.........H",
    "H.BBBBBBBBBB=...........=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBBBBBBBH",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBBBBBBBH",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBBBBBBBH",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBBBBBBBH",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBBBBBBBH",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=BBBPPPBBBH",
    "H==================================================H",
    "H...........=...........=................=.........H",
    "H...........=...........=..........BB.BB.=.........H",
    "H...........=...........=..........BB.BB.=BBBBBBBBBH",
    "H...........=...........=................=BBBBBBBBBH",
    "H...........=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=...........=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=...........=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBBBBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBPPPBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  ],
  portails: [
    // LA PORTE DE LA CITÉ, à l'est : trois cases sous son arche (c'est large
    // exprès — une porte d'une seule case, on la rate en marchant).
    { colonne: 45, ligne: 13, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    { colonne: 46, ligne: 13, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    { colonne: 47, ligne: 13, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    // LA PORTE DES FORGES, en bas. Elle porte l'emblème du quartier où elle
    // MÈNE (le marteau et l'enclume), pas celui d'où l'on est : c'est ce qui
    // permet de savoir où l'on va avant d'y entrer.
    { colonne: 28, ligne: 29, vers: "forges", entree: { colonne: 23, ligne: 17 } },
    { colonne: 29, ligne: 29, vers: "forges", entree: { colonne: 23, ligne: 17 } },
    { colonne: 30, ligne: 29, vers: "forges", entree: { colonne: 23, ligne: 17 } },
  ],
  batiments: [
    { id: "maison",          colonne: 2,  ligne: 13 },
    { id: "drapier",         colonne: 13, ligne: 13 },
    { id: "marche-couvert",  colonne: 25, ligne: 13 },
    { id: "porte-grand-rue", colonne: 42, ligne: 13 },
    { id: "echoppe-auvent",  colonne: 3,  ligne: 30 },
    { id: "magasin-general", colonne: 13, ligne: 30 },
    { id: "porte-forges",    colonne: 25, ligne: 29 },
    { id: "poste-garde",     colonne: 42, ligne: 30 },
  ],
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
    { id: "porte-grand-rue", colonne: 19, ligne: 15 },
    { id: "forge-cour",  colonne: 7,  ligne: 27 },
    { id: "entrepot",    colonne: 25, ligne: 27 },
  ],
  portails: [
    { colonne: 22, ligne: 15, vers: "city", entree: { colonne: 29, ligne: 30 } },
    { colonne: 23, ligne: 15, vers: "city", entree: { colonne: 29, ligne: 30 } },
    { colonne: 24, ligne: 15, vers: "city", entree: { colonne: 29, ligne: 30 } },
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

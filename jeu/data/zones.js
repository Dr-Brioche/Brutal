// Les zones du jeu : chaque zone est un PLAN dessiné en caractères.
// Une ligne de texte = une rangée de tuiles de 32x32 pixels.
//
//   #  mur / roche (bloque le passage)
//   .  sol de la ville (dallage, aucune rencontre)
//   ,  sol des souterrains (roche brute — les monstres peuvent attaquer)
//   M  entrée de mine (point d'intérêt, plus tard : la Profondeur)
//   P  porte / passage entre deux zones, AVEC son repère au sol
//   p  idem, SANS repère : pour une porte vue de face, dont l'arche se voit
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
  depart: { colonne: 47, ligne: 15 },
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
    "H...........=...........=................=.........H",
    "H...........=...........=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H================================================PBB",
    "H...........=...........=................=.......PBB",
    "H...........=...........=..........BB.BB.=.......BBB",
    "H...........=...........=..........BB.BB.=BBBBBBBBBH",
    "H...........=...........=................=BBBBBBBBBH",
    "H...........=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=BBBBBBBBBH",
    "H..BBBBBBB..=...........=................=.........H",
    "H...........=...........=................=.........H",
    "H...........=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBPPBBBB.......=BBBBBBBBBH",
    "H..BBBBBBB..=BBBBBBBBBB.=BBBBBBBBB.......=BBBBBBBBBH",
    "HHHHHHHHHHHHHHHHHHHHHHHHHBBBBBBBBBHHHHHHHHHHHHHHHHHH",
  ],
  portails: [
    // LES DEUX PORTES SONT AU BORD DE LA CARTE. Un corps de garde planté au
    // milieu d'une place n'a pas de sens : on sort par le bord.
    //
    // LA PORTE DE LA CITÉ, bord EST, vue DE PROFIL : son dessin ne montre
    // aucune ouverture (de côté, le passage s'enfonce dans l'écran), c'est le
    // SEUIL au sol qui dit qu'on sort par là. Même règle que la porte du bas :
    // DEUX seuils, sur sa PREMIÈRE COLONNE visible, descendus d'une case pour
    // tomber pile dans l'axe du passage. Posés à côté, ils avaient l'air de
    // deux dalles perdues ; une case plus haut, ils mordaient sur le toit.
    { colonne: 49, ligne: 14, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    { colonne: 49, ligne: 15, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    // LA PORTE DES FORGES, bord SUD, vue DE DESSUS. Elle porte l'emblème du
    // quartier où elle MÈNE (le marteau et l'enclume) : on sait où l'on va
    // avant d'y entrer. Elle sort du cadre par le bas — il n'en reste que
    // deux ou trois rangées de toiture — et ses seuils sont DEVANT elle. On
    // descend dessus, on sort. ⚠ On n'entre JAMAIS par l'arrière d'une porte :
    // la vue de dessus est celle d'un bâtiment situé EN BAS de l'écran.
    // DEUX seuils, CENTRÉS sur le dessin et posés sur sa PREMIÈRE RANGÉE :
    // trois débordaient du passage, et un cran plus haut ils flottaient
    // devant la porte au lieu d'être dedans.
    { colonne: 28, ligne: 29, vers: "forges", entree: { colonne: 13, ligne: 5 } },
    { colonne: 29, ligne: 29, vers: "forges", entree: { colonne: 13, ligne: 5 } },
  ],
  batiments: [
    { id: "maison",          colonne: 2,  ligne: 13 },
    { id: "drapier",         colonne: 13, ligne: 13 },
    { id: "marche-couvert",  colonne: 25, ligne: 13 },
    { id: "porte-grand-rue-flanc-g", colonne: 49, ligne: 16 },
    { id: "echoppe-auvent",  colonne: 3,  ligne: 30 },
    { id: "magasin-general", colonne: 13, ligne: 30 },
    // Vue DE DESSUS, et elle SORT DU CADRE par le bas : il n'en reste que deux
    // ou trois rangées de toiture, et les seuils sont devant elle. C'est le
    // bon sens de lecture — un bâtiment en bas de l'écran montre son toit,
    // un bâtiment en haut montre sa façade.
    { id: "porte-forges-dos", colonne: 25, ligne: 34 },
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
  depart: { colonne: 13, ligne: 5 },
  // Aucun `monstres` : on est en ville.
  // ⚠ L'EMPREINTE NE COUVRE PAS TOUTE LA BOÎTE DU DESSIN. Seul le SOCLE bloque
  // — le bas du bâtiment, là où les murs touchent le sol. Deux rangées
  // au-dessus restent PRATICABLES : on passe DERRIÈRE le bâtiment, il nous
  // cache, et c'est ça qui donne de la profondeur à la ville (décision Brioche,
  // 14/12). Au-dessus encore, c'est solide à nouveau — sinon on se promènerait
  // invisible dans dix rangées de toiture, ce qui n'est plus de la profondeur
  // mais un trou dans le décor.
  //
  // S'ajoutent les intérieurs réellement jouables : ici la cour de la forge
  // (rangées 28-29, colonnes 14-17) et l'ouverture de son muret (rangées
  // 30-31, colonnes 15-16).
  plan: [
    "HHHHHHHHHBBBBBBBBBHHHHHHHHHHHHHHHHHHHHHH",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBpppBBB...=............=....H",
    "H....................=...BBBBBBBBB=....H",
    "H....................=...BBBBBBBBB=....H",
    "H....................=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=............=....H",
    "H....................=............=....H",
    "H....................=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "H======================================H",
    "H....................=............=....H",
    "H....BBBBBBBBBBBBBBBB=............=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=............=....H",
    "H....BBBBBBBBBBBBBBBB=............=....H",
    "H....BBBBBBBBB....BBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBB....BBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBB..BBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBB..BBBB=..BBBBBBBBBB=....H",
    "H======================================H",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  ],
  batiments: [
    // LA PORTE vers la Grand-Rue, au bord NORD. On la voit DE DOS — son toit
    // et sa muraille — parce qu'on l'aborde par-derrière. Aucune arche
    // visible : c'est le SEUIL au sol, par-dessus le dessin, qui dit qu'on
    // sort par là.
    { id: "porte-grand-rue", colonne: 9,  ligne: 4 },
    { id: "guilde",              colonne: 1,  ligne: 18 },
    { id: "poste-garde",         colonne: 25, ligne: 18 },
    { id: "forge-cour",          colonne: 5,  ligne: 31 },
    { id: "entrepot",            colonne: 24, ligne: 31 },
  ],
  portails: [
    { colonne: 12, ligne: 4, vers: "city", entree: { colonne: 28, ligne: 28 } },
    { colonne: 13, ligne: 4, vers: "city", entree: { colonne: 28, ligne: 28 } },
    { colonne: 14, ligne: 4, vers: "city", entree: { colonne: 28, ligne: 28 } },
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
    { colonne: 1, ligne: 13, vers: "city", entree: { colonne: 48, ligne: 14 } },
  ],
};

// Toutes les zones, accessibles par leur id (utilisé par les portails)
export const ZONES = {
  city: CITY,
  forges: FORGES,
  "eastern-under-tunnels": EASTERN_UNDER_TUNNELS,
};

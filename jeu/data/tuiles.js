// Catalogue des TUILES : le « dictionnaire » de tous les blocs de décor.
//
// Chaque case d'une carte (jeu/data/zones.js) est un caractère ; ce fichier dit
// ce que ce caractère SIGNIFIE et à quoi il RESSEMBLE. Ajouter une sorte de bloc
// = ajouter une entrée ici (une seule fois), puis l'utiliser dans les plans.
//
// Propriétés d'une tuile :
//   id        : nom interne stable (ex. "sol-caverne"). C'est ICI que vivront
//               tes identifiants type "mur-01", "sol-02"… quand tu auras du
//               pixel art à ranger dans une galerie.
//   nom       : libellé lisible (anglais, langue du jeu)
//   solide    : true = bloque le passage (mur)
//   rencontre : true = un monstre peut surgir sur cette case
//   porte     : true = passage vers une autre zone (voir `portails` dans zones.js)
//   interet   : message affiché en arrivant dessus (point d'intérêt), sinon absent
//   style     : COMMENT la peindre AU CODE, quand il n'y a pas d'image
//               (interprété par jeu/world/carte.js) — c'est le filet de sécurité.
//   couleurs  : la palette utilisée par le style
//   planche   : chemin d'une PLANCHE D'AUTOTUILAGE (images/tuiles/…). Si le
//               fichier existe, il REMPLACE la peinture au code et les bordures
//               se raccordent toutes seules ; s'il manque, on repeint comme
//               avant. On peut donc remplacer les tuiles UNE PAR UNE, sans
//               jamais casser l'affichage. Format : voir jeu/world/tileset.js
//               et images/tuiles/LISEZMOI.md.
//   groupe    : quelles tuiles se FONDENT ensemble. Deux cases du même groupe se
//               collent sans bordure ; sinon la bordure est dessinée entre elles.
//               Par défaut = l'`id`. Le groupe "*" est NEUTRE : il ne coupe
//               jamais une bordure (portes, entrées de mine : elles ont déjà
//               leur propre cadre, un liseré autour ferait tache).
//   variantes : true = la planche fournit une 2ᵉ version du remplissage (case en
//               haut à droite), tirée au hasard pour casser la répétition.

// `bloquant` : le caractère à employer quand CE SOL doit bloquer le passage.
// Il ne sert pas au jeu, mais à l'ÉDITEUR DE CARTE (outils/editeur-carte.html),
// qui tient le décor et le blocage sur deux couches séparées et doit savoir
// les recombiner. Par défaut c'est `B` (l'empreinte : ça bloque et ça ne
// dessine que le sol de ville) — à ne préciser que lorsque ça n'irait pas,
// comme sous terre, où un sol qui bloque est de la roche.
// ⚠ UNE TUILE AJOUTÉE ICI APPARAÎT TOUTE SEULE DANS LA PALETTE DE L'ÉDITEUR :
// c'est voulu, pour qu'on n'ait jamais à toucher l'éditeur en amenant un décor.
export const TUILES = {
  "#": {
    id: "mur", nom: "Stone wall", solide: true,
    // Pas encore de `planche` : la roche peinte au code est calculée en
    // coordonnées MONDE, donc jamais répétitive — une planche ferait moins
    // bien tant qu'elle n'est pas dessinée à la main. Le jour où elle existe :
    // ajouter `planche: "images/tuiles/mur.png"` ici, rien d'autre à toucher.
    // Toute la pierre solide partage le groupe "roche" : deux murs voisins se
    // collent sans liseré, même de sortes différentes — et surtout le mur du
    // BORD de carte ne se dessine pas une bordure vers le vide.
    groupe: "roche",
    // ROCHE BRUTE (mines / souterrains) : pierre naine chaude (grise-brune). Le
    // rendu (jeu/world/carte.js) ajoute texture crayeuse + crevasses + bords
    // éclairés/ombrés selon les voisins.
    style: "mur", couleurs: { fond: "#4a453d", joint: "#2a251f" },
  },
  "H": {
    id: "mur-taille", nom: "Cut stone wall", solide: true,
    // MUR HAUT : on ne voit plus un dessus de pierre à plat, mais une FAÇADE
    // vue en 3/4, qui monte au-dessus de sa case (cf. dessinerMurHaut). La case
    // choisit sa pièce d'après ses côtés OUVERTS : façade au sud, angle, cœur
    // de bloc… Monté par `outils/importer_mur.py` depuis le kit rangé dans
    // `images/tuiles/sources/mur-ville-kit/`.
    mur: "images/tuiles/mur-ville.png",
    // Le sol passe SOUS le mur : une façade ne remplit pas toute sa case (elle
    // monte), et sans sol dessous on verrait le vide à ses pieds.
    dessous: ".",
    groupe: "roche",   // idem : maçonnerie peinte au code, continue d'une case à l'autre
    // PIERRE TAILLÉE grise claire (murs de la VILLE) : blocs d'appareil réguliers
    // (façon maçonnerie), joints de mortier, biseau taillé. Distincte de la roche
    // brute des mines. `fond` = face du bloc, `joint` = mortier (entre les blocs).
    style: "pierre-taillee", couleurs: { fond: "#9ba0a6", joint: "#585c62" },
  },
  ".": {
    id: "sol-ville", nom: "City floor", solide: false,
    planche: "images/tuiles/sol-ville.png",
    // `variantes` désactivé : une seule tuile fournie pour l'instant. Déposer un
    // second carré (City_floor_2.png) et relancer outils/planche_depuis_carre.py
    // avec les deux le remettra à true.
    style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },
  },
  // ───────────────── LES DALLAGES DE LA CITÉ (16/12/2026, dessins de Brioche)
  //
  // ⚠ CE SONT DES TEXTURES, PAS DES AUTOTUILES. Chaque planche est un carré de
  // 4×4 cases, dessiné pour se répéter sans couture : le sol se pave en prenant
  // la sous-case (colonne % 4, rangée % 4), ce que `texture` fait déjà pour le
  // sol des mines. Aucune bordure à raccorder, donc aucune planche de 6 cases à
  // produire — et le motif ne se répète qu'une case sur quatre, ce qui suffit à
  // ce qu'un grand sol ne batte pas.
  //
  // Ils ne BLOQUENT pas et n'appellent AUCUNE rencontre : ce sont des sols de
  // ville. Leur `bloquant` reste `B` (l'empreinte), comme le dallage d'origine.
  "d": {
    id: "sol-dallage-lisse", nom: "Smooth flagstones", solide: false,
    texture: "images/tuiles/sol-dallage-lisse.png",
    // Repli si l'image manque : le damier sombre du dallage de ville.
    style: "sol", couleurs: { damier: ["#3a2d33", "#352a2f"] },
  },
  "l": {
    id: "sol-dallage-liseres", nom: "Inlaid flagstones", solide: false,
    texture: "images/tuiles/sol-dallage-liseres.png",
    style: "sol", couleurs: { damier: ["#3a2d33", "#352a2f"] },
  },
  "u": {
    id: "sol-dalles-usees", nom: "Worn flagstones", solide: false,
    texture: "images/tuiles/sol-dalles-usees.png",
    style: "sol", couleurs: { damier: ["#2e2420", "#29201d"] },
  },

  // DEUX ROCHES NUES (17/12/2026, dessins de Brioche) : pas des dalles taillées
  // mais la pierre du sol telle quelle — de quoi faire une caverne, une cour en
  // terre battue, l'arrière d'un quartier qu'on n'a pas pavé.
  //
  // ⚠ ELLES FONT 12 CASES DE CÔTÉ, PAS 4. Une texture continue règle deux
  // choses d'un coup : tous les combien le motif revient, et la taille du
  // grain. À 4 cases (128 px), les plaques de roche tombent à 5 px — le sol
  // devient un aplat — ET on voit le motif battre tous les quatre pas. À 12
  // cases (384 px), un motif fait de 15 à 40 px, soit entre un demi et une
  // case, et la répétition ne se lit plus. Montées par
  // `outils/importer_texture_sol.py`, qui mesure le raccord au passage.
  "t": {
    id: "sol-roche-sombre", nom: "Dark bedrock", solide: false,
    texture: "images/tuiles/sol-roche-sombre.png",
    // Repli si l'image manque : la teinte moyenne relevée sur le dessin.
    style: "sol", couleurs: { damier: ["#4d3433", "#473031"] },
  },
  "r": {
    id: "sol-roche-mauve", nom: "Mauve bedrock", solide: false,
    texture: "images/tuiles/sol-roche-mauve.png",
    style: "sol", couleurs: { damier: ["#7e5b63", "#76555d"] },
  },

  // LE CIRCUIT DE CONDUITS (16/12/2026, d'après un dessin de Brioche).
  // Un ruban POSÉ SUR le sol, comme la rue pavée : la case garde son dallage
  // (`dessous`) et le conduit se dessine par-dessus, découpé selon ses voisins.
  // Sa bande de 17 cases est fabriquée par `outils/generer_circuit.py` — le
  // dessin d'origine est une illustration d'ensemble, pas une planche de
  // tuiles : ses conduits ne tombent sur aucune grille et son ruban ferait
  // 1,6 px de large à l'échelle du jeu. Le script reprend son motif (double
  // ruban, sillon central, liseré) et ses couleurs, relevées au pixel.
  "c": {
    id: "circuit", nom: "Conduit line", solide: false,
    route: "images/tuiles/circuit.png",
    dessous: ".",
    groupe: "sol-ville",
    style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },
  },

  // LA BORDURE DE PIERRE (17/12/2026, planche de Brioche).
  // Un ourlet posé À PLAT sur le sol : on le suit le long d'une allée, ou on
  // le tend à la jonction de deux textures pour que la couture cesse d'être
  // une ligne nue. Ce n'est ni un mur (on marche dessus) ni un muret (celui-là
  // se voit de face). Sa bande de 16 cases est montée par
  // `outils/importer_bordures.py`.
  //
  // ⚠ CE N'EST PAS UN SOL : C'EST UN CALQUE (19/12/2026, signalé par Brioche).
  // Elle était une tuile du plan comme les autres, donc elle PRENAIT la case —
  // et comme une case doit bien montrer quelque chose, on lui peignait dessous
  // la matière la plus fréquente de son voisinage. Résultat exactement
  // contraire à son but : posée entre deux pavages, elle recouvrait la case
  // d'UN des deux et effaçait la limite qu'elle devait souligner. « Ça sert à
  // rien pour faire des délimitations entre deux textures de pavé », et c'est
  // juste.
  // Elle ne vit donc plus dans le plan. Une zone porte la liste de ses
  // bordures (`bordures: [[colonne, ligne], …]`), que le moteur pose APRÈS
  // tous les sols : les deux pavages restent intacts dessous, chacun chez lui,
  // et le ruban passe sur la couture. `calque: true` dit au moteur et à
  // l'éditeur qu'on est dans ce cas. Le dessin ne change pas : même planche,
  // même découpe selon les quatre voisins, même décalage d'une demi-case.
  "o": {
    id: "bordure", nom: "Stone kerb", solide: false,
    route: "images/tuiles/bordure-pierre.png",
    calque: true,
    // ⚠ Elle marque la LIMITE entre deux cases, pas la case elle-même : le
    // ruban est peint une demi-case plus haut et plus à gauche, donc pile sur
    // le coin. Cf. `dessinerCalques()` (jeu/world/carte.js).
    surJonction: true,
    style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },
  },

  "B": {
    id: "empreinte", nom: "Building footprint", solide: true,
    // L'EMPREINTE D'UN BÂTIMENT ILLUSTRÉ (cf. jeu/world/batiments.js) : une
    // case qui BLOQUE le passage mais ne dessine QUE LE SOL — l'illustration,
    // posée par-dessus, la recouvre entièrement.
    //
    // Pourquoi pas `H` ? Parce qu'un mur haut monte AU-DESSUS de sa case : sous
    // un dessin, ce bout de façade peinte dépasserait par le haut. Et parce que
    // séparer les deux est ce qui permet de ne PAS faire coïncider le blocage
    // avec le dessin — laisser marcher le joueur sous un auvent, derrière un
    // pilier, dans une cour.
    //
    // `groupe: "sol-ville"` : pour l'autotuilage, c'est du sol de ville comme
    // un autre. Sans ça, un liseré se dessinerait tout autour de l'empreinte —
    // et il se verrait partout où l'illustration ne couvre pas tout à fait.
    planche: "images/tuiles/sol-ville.png",
    groupe: "sol-ville",
    style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },
  },
  ",": {
    id: "sol-caverne", nom: "Cavern floor", solide: false, rencontre: true,
    bloquant: "#",   // sous terre, un sol qui bloque est de la roche, pas un mur de ville
    // TEXTURE CONTINUE (et non une planche d'autotuilage) : le sol des mines
    // est une étendue SANS bord, qu'on parcourt longtemps. Une planche
    // recompose chaque case à partir des mêmes six carrés — au bout de dix
    // cases, l'œil a repéré le motif. Ici on découpe la case dans une image
    // raccordable de 128×128 à la position de la case DANS LE MONDE : la
    // roche court d'une case à l'autre, et le motif ne revient que tous les
    // 4 pas. (L'ancienne planche reste dans images/tuiles/sol-caverne.png.)
    texture: "images/tuiles/sol-mine.png",
    style: "sol",
    couleurs: { damier: ["#2a2520", "#241f1b"], gravats: "#3a332b", veine: "#9a6b2f" },
  },
  "w": {
    id: "planches", nom: "Plank walkway", solide: false,
    // Les ruelles du quartier pauvre : de vieilles planches jetées sur la
    // terre battue. ⚠ Contrairement à la rue pavée, ce chemin est OPAQUE — il
    // apporte son propre sol de roche brune. Le bois et la roche de la planche
    // d'origine partagent presque toute leur palette : impossible de découper
    // l'un de l'autre. C'est tant mieux : une ruelle en terre battue au milieu
    // des pavés, c'est exactement ce qu'on veut voir d'un quartier pauvre.
    route: "images/tuiles/planches.png",
    dessous: ".",
    groupe: "sol-ville",
  },
  "=": {
    id: "route", nom: "Paved road", solide: false,
    // UN CHEMIN N'EST PAS UNE MATIÈRE DE SOL : c'est un ruban POSÉ DESSUS. La
    // case garde donc le sol de la ville (`dessous`), qui continue sans couture
    // sous la rue, et le pavé se dessine par-dessus, découpé.
    // `groupe` le confirme à l'autotuilage : pour le sol, une case de route
    // EST une case de sol — sinon un liseré se dessinerait tout autour.
    route: "images/tuiles/route.png",
    dessous: ".",
    groupe: "sol-ville",
    // Filet de sécurité si l'image manque : on repeint le sol de la ville.
    style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },
  },
  "P": {
    id: "porte", nom: "Gate", solide: false, porte: true, groupe: "*",
    // LE SEUIL DE SORTIE : un tapis de dalles claires posé sur le sol, celui
    // qu'on voit dans les vieux Pokémon à l'endroit où l'on quitte la carte.
    // Il sert aux portes dont le dessin NE MONTRE AUCUNE OUVERTURE — une porte
    // vue de profil, ou vue de dessus parce qu'elle sort du cadre par le bas.
    // Sans lui, le joueur n'aurait aucune raison d'aller buter dans ce mur-là.
    // Il est peint par-dessus TOUT le décor, en transparence (dessinerSeuils,
    // dans jeu/world/carte.js).
    //
    // ⚠ `dessous: "auto"` — LE SOL D'À CÔTÉ CONTINUE SOUS LA PORTE (19/12/2026,
    // signalé par Brioche : « les portes changent la texture du sol ? »). Oui,
    // elles la changeaient : la case portait `dessous: "."`, donc poser une
    // porte dans une paroi de roche y collait une tache de dallage de ville.
    // Une porte occupe une case du plan — c'est son caractère qui déclenche le
    // passage, on ne peut pas en faire un simple calque — mais rien ne
    // l'oblige à imposer SA matière : elle prend celle de son voisinage.
    dessous: "auto",
    style: "porte", couleurs: { fond: "#b9ae97", cadre: "#6f6554", lueur: "#8f8673" },
  },
  "p": {
    id: "porte-visible", nom: "Open gate", solide: false, porte: true, groupe: "*",
    // LA MÊME PORTE, SANS REPÈRE AU SOL. Quand on voit clairement l'arche
    // ouverte — une porte de FACE —, le tapis n'apprend rien et se remarque :
    // il ne s'aligne jamais tout à fait avec les pierres du passage dessiné.
    // On le supprime (décision Brioche, 14/12) : un indice qui dit ce que le
    // dessin dit déjà est du bruit.
    repere: false,
    // Et comme sa voisine : le sol d'à côté continue sous elle (19/12).
    dessous: "auto",
    style: "porte", couleurs: { fond: "#b9ae97", cadre: "#6f6554", lueur: "#8f8673" },
  },
  "M": {
    id: "mine", nom: "Mine entrance", solide: false, groupe: "*",
    // Marcher dessus descend dans une mine générée (cf. principal.js / world/mine.js).
    style: "mine", couleurs: { fond: "#0b0907", cadre: "#5a4632" },
  },
  ">": {
    id: "descente", nom: "Passage down", solide: false, groupe: "*",
    // Passage vers l'ÉTAGE SUIVANT d'une mine (plus profond). Cadre violacé pour le
    // distinguer de l'entrée `M` (brune) et de la sortie `P`.
    style: "mine", couleurs: { fond: "#08070d", cadre: "#3f3a58" },
  },
};

// ── LES EMPREINTES : la même matière, mais on ne passe pas ─────────────────
//
// ⚠ PIÈGE PAYÉ (18/12/2026, signalé par Brioche) : BLOQUER UNE CASE CHANGEAIT
// SA TEXTURE. Un plan n'a qu'UN caractère par case, et ce caractère doit dire
// deux choses à la fois — de quoi est faite la case, et si on la traverse.
// Faute d'un caractère « roche bloquée », on retombait sur `B`, qui n'est pas
// un blocage générique mais du DALLAGE DE VILLE bloqué : la roche qu'on venait
// de poser redevenait du pavé sous les yeux, sans que rien ne l'explique.
//
// On fabrique donc, pour chaque sol, son JUMEAU BLOQUANT : même dessin, même
// groupe d'autotuilage, `solide` en plus. Deux champs portent le lien :
//   · `bloquant` sur le sol      → quel caractère écrire quand il doit bloquer ;
//   · `empreinteDe` sur le jumeau → de quel sol il est l'état bloqué.
// Le second sert à l'éditeur : il relit `R` comme « roche mauve, bloquée », et
// garde ces jumeaux HORS de sa palette — ce ne sont pas des matières de plus,
// c'est un état.
//
// ⚠ On ne le fait QUE pour ce qu'on peut vouloir barrer. Un chemin de rue
// (`=`, `o`, `c`) est un ruban posé SUR un sol : le bloquer ne veut pas dire
// grand-chose, et il retombe sur `B` — si ce cas se présente vraiment, une
// ligne de plus ici suffira. La PASSERELLE (`w`), elle, en a un : on ferme
// volontiers le bout d'un ponton. `.` a déjà `B`, et `,` a déjà `#` (sous
// terre, un sol qui bloque est de la roche, pas un mur de ville).
const JUMEAUX = { d: "D", l: "L", u: "U", t: "T", r: "R", w: "W" };
for (const [car, bloc] of Object.entries(JUMEAUX)) {
  const src = TUILES[car];
  TUILES[bloc] = {
    ...src,
    id: `${src.id}-bloc`,
    nom: `${src.nom} (blocked)`,
    solide: true,
    empreinteDe: src.id,
    groupe: src.groupe ?? src.id,
  };
  src.bloquant = bloc;
}
TUILES["B"].empreinteDe = "sol-ville";

// Hors carte (ou caractère inconnu) = mur plein : on ne sort jamais du monde.
const DEFAUT = TUILES["#"];

export function tuileDef(caractere) {
  return TUILES[caractere] ?? DEFAUT;
}
// Le groupe d'autotuilage d'une case (par défaut son id).
export function groupeDe(caractere) {
  const d = tuileDef(caractere);
  return d.groupe ?? d.id;
}
// Deux cases se fondent-elles l'une dans l'autre (pas de bordure entre elles) ?
export function memeGroupe(a, b) {
  const ga = groupeDe(a), gb = groupeDe(b);
  return ga === "*" || gb === "*" || ga === gb;
}

export function estSolide(caractere) { return tuileDef(caractere).solide === true; }
export function estRencontre(caractere) { return tuileDef(caractere).rencontre === true; }
export function estPorte(caractere) { return tuileDef(caractere).porte === true; }
// Cette porte montre-t-elle un REPÈRE au sol ? Non quand son arche se voit
// déjà (cf. la tuile `p`).
export function porteAvecRepere(caractere) {
  const d = tuileDef(caractere);
  return d.porte === true && d.repere !== false;
}

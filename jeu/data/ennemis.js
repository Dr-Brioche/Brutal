// Bibliothèque des ennemis (contenu pur : stats + planche de combat).
//
// Un ennemi n'a qu'un rôle de COMBAT (sur la carte, les monstres sont
// invisibles — cf. concept.md « Monstres invisibles sur la carte »).
//
// Champs :
//   id, nom (anglais), pv, attaque (dégâts par tour), xp (donnée à la mort)
//   niveau  : NIVEAU du monstre → détermine l'OR lâché (cf. data/butin.js)
//   famille : TYPE du monstre → détermine ses drops de ressources (cf. butin.js,
//             ex. "gobelin" → bois). Un mob sans famille ne lâche que son `butin`.
//   planche : la planche de sprites de combat (générée par outils/importer_*.py)
//   sprite  : comment lire la planche
//     caseL, caseH : taille d'une case (px)
//     anims : pour chaque état, les frames à jouer, la vitesse (ips = images/s)
//             et si l'animation boucle.
//   butin  : drops SPÉCIFIQUES à ce mob, EN PLUS de l'or (par niveau) et des
//            ressources (par famille) :
//     objets : [{ id, chance }] — `chance` (0..1) = rareté du drop (ex. une bague)

import { tirerOr, tirerButinFamille, tirerRecette } from "./butin.js";
import { ITEMS } from "./items.js";

// ⚠ STATS ÉDITABLES DANS L'EXCEL — docs/BRUTAL-items-et-cartes.xlsx, onglet
// « Monstres ». Le bloc ci-dessous est RÉGÉNÉRÉ par outils/importer_monstres.py :
// ne pas l'éditer à la main. Il REMPLACE (source de vérité) les chiffres écrits
// plus bas dans ENNEMIS — ceux-ci ne servent que de valeurs de secours si un
// monstre venait à manquer dans l'Excel. Pour régler pv/attaque/xp/vitesse/actions,
// passe par l'Excel puis relance l'importer.
// <<MONSTRES-AUTO>>
const STATS_MONSTRES = {
  "gobelin-vif": { nom: "Goblin Skirmisher", niveau: 1, famille: "gobelin", pv: 16, attaque: 2, xp: 20, vitesse: 125, attaqueHits: 2, actions: [] },
  "gobelin": { nom: "Cave Goblin", niveau: 1, famille: "gobelin", pv: 20, attaque: 4, xp: 20, vitesse: 90, actions: [] },
  "gobelin-chaman": { nom: "Goblin Shaman", niveau: 2, famille: "gobelin", pv: 20, attaque: 6, xp: 30, vitesse: 95, actions: [{ type: "soigner", valeur: 15, poids: 50 }, { type: "haste-allie", valeur: 2, poids: 30 }, { type: "attaque", valeur: 6, poids: 20 }] },
  "orc-rodeur": { nom: "Orc Rogue", niveau: 3, famille: "orc", pv: 30, attaque: 5, xp: 50, vitesse: 150, attaqueHits: 2, actions: [] },
  "orc-chamane": { nom: "Orc Shaman", niveau: 4, famille: "orc", pv: 30, attaque: 11, xp: 90, vitesse: 115, actions: [{ type: "soigner", valeur: 20, poids: 45 }, { type: "haste-allie", valeur: 3, poids: 30 }, { type: "attaque", valeur: 11, poids: 25 }] },
  "orc-guerriere": { nom: "Orc Warmaiden", niveau: 4, famille: "orc", pv: 40, attaque: 12, xp: 90, vitesse: 130, actions: [] },
  "orc-guerrier": { nom: "Orc Warrior", niveau: 3, famille: "orc", pv: 34, attaque: 10, xp: 50, vitesse: 110, actions: [] },
  "orc-brute": { nom: "Orc Berserker", niveau: 5, famille: "orc", pv: 90, attaque: 25, xp: 280, vitesse: 90, actions: [], grand: true },
  "blob-jaune": { nom: "Ochre Slime", niveau: 3, famille: "blob", pv: 32, attaque: 6, xp: 50, vitesse: 108, actions: [] },
  "blob-vert": { nom: "Green Slime", niveau: 4, famille: "blob", pv: 38, attaque: 8, xp: 90, vitesse: 118, actions: [] },
  "blob-bleu": { nom: "Azure Slime", niveau: 5, famille: "blob", pv: 35, attaque: 12, xp: 140, vitesse: 128, actions: [] },
  "blob-rouge": { nom: "Crimson Slime", niveau: 5, famille: "blob", pv: 50, attaque: 8, xp: 140, vitesse: 120, actions: [] },
  "molosse": { nom: "Dire Hound", niveau: 2, famille: "animal", pv: 25, attaque: 6, xp: 30, vitesse: 105, actions: [] },
  "ogre-masque": { nom: "Masked Ogre", niveau: 3, famille: "animal", pv: 60, attaque: 15, xp: 100, vitesse: 55, actions: [], grand: true },
  "molosse-sombre": { nom: "Shadow Hound", niveau: 3, famille: "animal", pv: 30, attaque: 5, xp: 50, vitesse: 130, attaqueHits: 2, actions: [] },
  "molosse-feu": { nom: "Ember Hound", niveau: 4, famille: "animal", pv: 35, attaque: 8, xp: 90, vitesse: 125, actions: [] },
  "bear": { nom: "Cave Bear", niveau: 3, famille: "animal", pv: 40, attaque: 10, xp: 50, vitesse: 100, actions: [] },
  "bones-bear": { nom: "Bonehide Bear", niveau: 4, famille: "animal", pv: 45, attaque: 12, xp: 90, vitesse: 108, actions: [] },
  "armor-bear": { nom: "Armored War-Bear", niveau: 6, famille: "animal", pv: 100, attaque: 30, xp: 400, vitesse: 110, actions: [], grand: true },
  "warrior-mushroom1": { nom: "Toadstool Lancer", niveau: 5, famille: "mushroom", pv: 40, attaque: 12, xp: 140, vitesse: 130, actions: [] },
  "mage-mushroom": { nom: "Myconid Sage", niveau: 6, famille: "mushroom", pv: 40, attaque: 16, xp: 200, vitesse: 140, actions: [{ type: "soigner", valeur: 30, poids: 45 }, { type: "haste-allie", valeur: 4, poids: 30 }, { type: "attaque", valeur: 15, poids: 25 }] },
  "white-katana-mushroom": { nom: "Myconid Ronin", niveau: 6, famille: "mushroom", pv: 42, attaque: 5, xp: 200, vitesse: 170, attaqueHits: 3, actions: [] },
  "warrior-mushroom2": { nom: "Fungal Knight", niveau: 6, famille: "mushroom", pv: 48, attaque: 15, xp: 200, vitesse: 150, actions: [] },
  "black-mushroom-specialist": { nom: "Deathcap Reaper", niveau: 7, famille: "mushroom", pv: 50, attaque: 18, xp: 280, vitesse: 168, actions: [] },
  "king-mushroom": { nom: "Mushroom King", niveau: 7, famille: "mushroom", pv: 120, attaque: 20, xp: 560, vitesse: 100, actions: [{ type: "soigner", valeur: 18, poids: 40 }, { type: "haste-allie", valeur: 2, poids: 30 }, { type: "attaque", valeur: 16, poids: 30 }], grand: true },
  "kobolds-miner": { nom: "Candle Kobold", niveau: 6, famille: "kobold", pv: 45, attaque: 14, xp: 40, vitesse: 110, actions: [] },
  "kobolds-miner-2": { nom: "Kobold Hammerhand", niveau: 7, famille: "kobold", pv: 62, attaque: 20, xp: 55, vitesse: 90, actions: [] },
  "kobolds-poison": { nom: "Kobold Venomshot", niveau: 7, famille: "kobold", pv: 40, attaque: 10, xp: 55, vitesse: 140, actions: [] },
  "big-kobolds-miner": { nom: "Kobold Deepbreaker", niveau: 9, famille: "kobold", pv: 130, attaque: 13, xp: 140, vitesse: 90, attaqueHits: 2, actions: [], grand: true },
  "fat-kobolds": { nom: "Kobold War-Cart", niveau: 10, famille: "kobold", pv: 120, attaque: 9, xp: 200, vitesse: 150, attaqueHits: 3, actions: [], grand: true },
  "kobolds-slave-king-1": { nom: "Wax Bearer", niveau: 10, famille: "kobold", pv: 45, attaque: 8, xp: 60, vitesse: 130, actions: [{ type: "bouclier-allie", valeur: 18, poids: 65 }, { type: "attaque", valeur: 8, poids: 35 }] },
  "kobolds-slave-king-2": { nom: "Candle Servant", niveau: 10, famille: "kobold", pv: 45, attaque: 8, xp: 60, vitesse: 140, actions: [{ type: "soigner", valeur: 28, poids: 45 }, { type: "haste-allie", valeur: 3, poids: 30 }, { type: "attaque", valeur: 8, poids: 25 }] },
  "kobolds-king": { nom: "The Wax King", niveau: 11, famille: "kobold", pv: 220, attaque: 26, xp: 450, vitesse: 110, actions: [{ type: "bouclier-allie", valeur: 20, poids: 25 }, { type: "attaque", valeur: 26, poids: 75 }] },
  "lapin-stage1": { nom: "White Rabbit", niveau: 7, famille: "lapin", pv: 1, attaque: 0, xp: 0, vitesse: 100, actions: [] },
  "lapin-stage2": { nom: "Feral Hare", niveau: 7, famille: "lapin", pv: 50, attaque: 10, xp: 0, vitesse: 220, attaqueHits: 2, actions: [] },
  "lapin-stage3": { nom: "Bloodfang Horror", niveau: 10, famille: "lapin", pv: 250, attaque: 10, xp: 2000, vitesse: 350, attaqueHits: 4, actions: [] },
  "tour-de-siege-gobeline": { nom: "Goblin Siege Tower", niveau: 12, famille: "gobelin", pv: 150, attaque: 50, xp: 4000, vitesse: 150, actions: [], grand: true },
  "gobelin-kaboom": { nom: "Goblin Kaboom", niveau: 6, famille: "gobelin", pv: 80, attaque: 0, xp: 200, vitesse: 150, actions: [] },
  "gobelin-de-siege": { nom: "Siege Goblin", niveau: 3, famille: "gobelin", pv: 30, attaque: 8, xp: 50, vitesse: 120, actions: [] },
  "gobelin-de-siege-etandart": { nom: "Siege Standard-Bearer", niveau: 6, famille: "gobelin", pv: 50, attaque: 25, xp: 200, vitesse: 160, actions: [{ type: "buff-allie", valeur: 2, poids: 60 }, { type: "attaque", valeur: 25, poids: 30 }, { type: "renforts", valeur: 0, poids: 10 }] },
  "gobelin-blinde": { nom: "Armored Goblin", niveau: 8, famille: "gobelin", pv: 120, attaque: 20, xp: 500, vitesse: 160, actions: [], grand: true },
  "gobelin-sans-blindage1": { nom: "Mace Goblin", niveau: 5, famille: "gobelin", pv: 40, attaque: 15, xp: 140, vitesse: 150, actions: [] },
  "gobelin-sans-blindage2": { nom: "Shield Goblin", niveau: 5, famille: "gobelin", pv: 60, attaque: 5, xp: 140, vitesse: 120, actions: [{ type: "bouclier-allie", valeur: 15, poids: 100 }] },
  "fou-du-roi": { nom: "The King's Fool", niveau: 10, famille: "fou", pv: 100, attaque: 0, xp: 200, vitesse: 200, actions: [] },
};
// <<FIN-MONSTRES-AUTO>>

export const ENNEMIS = [
  {
    id: "gobelin",
    nom: "Cave Goblin",
    niveau: 1,        // niveau LIÉ AU SKIN (pas de scaling : stats fixes par type)
    famille: "gobelin",
    pv: 24,
    attaque: 4,
    xp: 6,            // XP donnée au héros à sa mort
    vitesse: 10,      // vitesse d'initiative (ATB) ; héros de base = 10
    affix: "melee",   // position visuelle : avant-plan
    // Illustration fournie (fond vert détouré par outils/preparer_skin.py).
    // Rendue vivante par le CODE (image fixe + effets), en lisse.
    planche: "images/ennemis/gobelin.png",
    portrait: { sx: 20, sy: 2, sw: 62, sh: 62 }, // la tête centrée (file des tours)
    tailleRel: 0.96, // agrandi d'1/5 (0.8 → 0.96) : il paraissait trop petit avec sa massue
    sprite: {
      caseL: 133,
      caseH: 140,   // petite créature
      statique: true,  // une seule image (frame 0) ; animation 100 % par le code
      anims: {
        debout:    { frames: [0], ips: 1, boucle: true },
        attaque: { frames: [0], ips: 1, boucle: false },
        touche:  { frames: [0], ips: 1, boucle: false },
        ko:      { frames: [0], ips: 1, boucle: false },
      },
    },
    butin: {
      // Plus d'équipement générique (28/07/2026) : un monstre ordinaire ne lâche
      // que de l'or, sa ressource de famille, et parfois une RECETTE.
      objets: [],
    },
  },
  // Gobelin véloce : fragile mais TRÈS rapide → il peut jouer 2× contre un héros
  // lent. Réutilise le sprite/portrait du gobelin.
  {
    id: "gobelin-vif",
    niveau: 1,
    famille: "gobelin",
    nom: "Goblin Skirmisher",
    pv: 16,
    attaque: 3,
    xp: 7,
    vitesse: 18,
    affix: "melee",   // position visuelle : avant-plan
    // Escarmoucheur : frappe DEUX fois par tour (2 × attaque) et empoisonne à chaque
    // coup (poisonParCoup) — 2 hits × 1 = 2 poison. Ces champs restent ici (pas dans le
    // bloc auto de l'Excel) : ils survivent aux ré-imports de stats.
    attaqueHits: 2,
    poisonParCoup: 1,
    // Skin DÉDIÉ : illustration fournie (fond vert détouré par preparer_skin.py).
    // Rendue vivante par le CODE (image fixe + effets) — encapuchonné, deux dagues.
    planche: "images/ennemis/gobelin-vif.png",
    portrait: { sx: 8, sy: 3, sw: 64, sh: 64 }, // la tête encapuchonnée (file des tours)
    sprite: {
      caseL: 152,
      caseH: 128,   // calé sur la TÊTE (même visage que les autres gobelins)
      statique: true,  // une seule image (frame 0) ; animation 100 % par le code
      anims: {
        debout:    { frames: [0], ips: 1, boucle: true },
        attaque: { frames: [0], ips: 1, boucle: false },
        touche:  { frames: [0], ips: 1, boucle: false },
        ko:      { frames: [0], ips: 1, boucle: false },
      },
    },
    butin: {
      // Plus d'équipement générique (28/07/2026) : un monstre ordinaire ne lâche
      // que de l'or, sa ressource de famille, et parfois une RECETTE.
      objets: [],
    },
  },
  // Gobelin chaman rouge : healer/caster. Affix "range" → toujours à l'arrière.
  // Apparaît uniquement dans les groupes de 3+ (max 1 par groupe).
  // Actions pondérées : soigner un allié blessé (prioritaire), célérité de groupe, ou attaque.
  {
    id: "gobelin-chaman",
    niveau: 1,
    famille: "gobelin",
    nom: "Goblin Shaman",
    pv: 14,
    attaque: 2,
    xp: 12,
    vitesse: 7,       // lent : compense sa capacité à accélérer ses alliés
    affix: "range",   // position visuelle : arrière-plan
    // Skin DÉDIÉ : illustration fournie (fond vert détouré par preparer_skin.py).
    // Vrai « lanceur de sorts » : bâton à crâne, robe sombre. Rendu lisse.
    planche: "images/ennemis/gobelin-chaman.png",
    portrait: { sx: 34, sy: 14, sw: 66, sh: 66 }, // la tête (centrée : visage + oreille + capuche)
    sprite: {
      caseL: 153,
      caseH: 224,   // calé sur la TÊTE (même visage) ; le grand bâton dépasse au-dessus
      statique: true,  // une seule image (frame 0) ; animation 100 % par le code
      anims: {
        debout:    { frames: [0], ips: 1, boucle: true },
        attaque: { frames: [0], ips: 1, boucle: false },
        touche:  { frames: [0], ips: 1, boucle: false },
        ko:      { frames: [0], ips: 1, boucle: false },
      },
    },
    // Actions pondérées : tirée aléatoirement selon le champ `poids`.
    actions: [
      { type: "soigner",     valeur: 10, poids: 50 }, // soigne l'allié au % le plus bas (cible verrouillée à la préparation)
      { type: "haste-allie", valeur: 2,  poids: 30 }, // célérité 2 tours à tous les alliés
      { type: "attaque",     valeur: 2,  poids: 20 }, // attaque directe (rare)
    ],
    butin: {
      objets: [],
    },
  },
  // Ogre : brute de niveau 3. Lent mais TRÈS résistant et frappe fort (gourdin
  // clouté). Affix "melee" : toujours à l'avant. Un vrai pic de difficulté.
  {
    id: "ogre-masque",
    nom: "Masked Ogre",
    niveau: 3,
    famille: "animal",   // lâche du cuir (peau/sangles de l'ogre)
    pv: 58,
    attaque: 9,
    xp: 24,
    vitesse: 6,          // lourd : il joue rarement, mais chaque coup fait mal
    affix: "melee",      // position visuelle : avant-plan
    // Illustration fournie (fond vert détouré par preparer_skin.py). Rendu lisse.
    planche: "images/ennemis/ogre.png",
    portrait: { sx: 63, sy: 5, sw: 110, sh: 110 }, // la tête casquée, centrée (file des tours)
    sprite: {
      caseL: 245,
      caseH: 280,        // GRAND monstre (grand: true) : occupe 2 places, bien plus gros
      statique: true,    // une seule image (frame 0) ; animation 100 % par le code
      anims: {
        debout:    { frames: [0], ips: 1, boucle: true },
        attaque: { frames: [0], ips: 1, boucle: false },
        touche:  { frames: [0], ips: 1, boucle: false },
        ko:      { frames: [0], ips: 1, boucle: false },
      },
    },
    butin: {
      // Plus d'équipement générique (28/07/2026) : un monstre ordinaire ne lâche
      // que de l'or, sa ressource de famille, et parfois une RECETTE.
      objets: [],
    },
  },

  // --- Nouveaux monstres de PROFONDEUR (orcs, blobs, molosses) — 16/07/2026.
  // Stats de PREMIER JET (à équilibrer via l'Excel) ; portraits à recadrer finement.
  {
    id: "orc-rodeur",
    nom: "Orc Rogue",
    niveau: 3,
    famille: "orc",
    pv: 40,
    attaque: 6,
    xp: 22,
    vitesse: 15,
    affix: "melee",
    attaqueHits: 2,
    planche: "images/ennemis/orc-rodeur.png",
    portrait: { sx: 39, sy: 10, sw: 143, sh: 143 }, // premier jet (à recadrer)
    sprite: { caseL: 222, caseH: 260, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "orc-guerrier",
    nom: "Orc Warrior",
    niveau: 4,
    famille: "orc",
    pv: 75,
    attaque: 12,
    xp: 30,
    vitesse: 8,
    affix: "melee",
    planche: "images/ennemis/orc-guerrier.png",
    portrait: { sx: 46, sy: 10, sw: 143, sh: 143 }, // premier jet (à recadrer)
    sprite: { caseL: 235, caseH: 260, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "orc-guerriere",
    nom: "Orc Warmaiden",
    niveau: 4,
    famille: "orc",
    pv: 60,
    attaque: 16,
    xp: 34,
    vitesse: 9,
    affix: "melee",
    planche: "images/ennemis/orc-guerriere.png",
    portrait: { sx: 54, sy: 10, sw: 143, sh: 143 }, // premier jet (à recadrer)
    sprite: { caseL: 252, caseH: 260, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "orc-brute",
    nom: "Orc Berserker",
    niveau: 5,
    famille: "orc",
    pv: 95,
    attaque: 20,
    xp: 44,
    vitesse: 6,
    affix: "melee",
    grand: true,
    planche: "images/ennemis/orc-brute.png",
    portrait: { sx: 36, sy: 10, sw: 143, sh: 143 }, // premier jet (à recadrer)
    sprite: { caseL: 215, caseH: 260, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "orc-chamane",
    nom: "Orc Shaman",
    niveau: 4,
    famille: "orc",
    pv: 45,
    attaque: 6,
    xp: 36,
    vitesse: 7,
    affix: "range",
    planche: "images/ennemis/orc-chamane.png",
    portrait: { sx: 60, sy: 10, sw: 139, sh: 139 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 252, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    actions: [{ type: "soigner", valeur: 12, poids: 45 }, { type: "haste-allie", valeur: 2, poids: 30 }, { type: "attaque", valeur: 6, poids: 25 }],
    butin: { objets: [] },
  },
  {
    id: "blob-vert",
    nom: "Green Slime",
    niveau: 3,
    famille: "blob",
    pv: 55,
    attaque: 8,
    xp: 24,
    vitesse: 4,
    affix: "melee",
    poisonParCoup: 2,
    planche: "images/ennemis/blob-vert.png",
    portrait: { sx: 80, sy: 7, sw: 100, sh: 100 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 181, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "blob-jaune",
    nom: "Ochre Slime",
    niveau: 3,
    famille: "blob",
    pv: 50,
    attaque: 8,
    xp: 24,
    vitesse: 4,
    affix: "melee",
    poisonParCoup: 3,
    planche: "images/ennemis/blob-jaune.png",
    portrait: { sx: 74, sy: 8, sw: 112, sh: 112 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 203, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "blob-rouge",
    nom: "Crimson Slime",
    niveau: 4,
    famille: "blob",
    pv: 80,
    attaque: 10,
    xp: 30,
    vitesse: 4,
    affix: "melee",
    planche: "images/ennemis/blob-rouge.png",
    portrait: { sx: 75, sy: 8, sw: 109, sh: 109 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 199, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "blob-bleu",
    nom: "Azure Slime",
    niveau: 4,
    famille: "blob",
    pv: 65,
    attaque: 10,
    xp: 30,
    vitesse: 4,
    affix: "melee",
    planche: "images/ennemis/blob-bleu.png",
    portrait: { sx: 65, sy: 56, sw: 110, sh: 110 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 214, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "molosse",
    nom: "Dire Hound",
    niveau: 3,
    famille: "animal",
    pv: 40,
    attaque: 10,
    xp: 22,
    vitesse: 16,
    affix: "melee",
    planche: "images/ennemis/molosse.png",
    portrait: { sx: 0, sy: 23, sw: 92, sh: 92 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 156, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "molosse-feu",
    nom: "Ember Hound",
    niveau: 4,
    famille: "animal",
    pv: 45,
    attaque: 12,
    xp: 28,
    vitesse: 15,
    affix: "melee",
    planche: "images/ennemis/molosse-feu.png",
    portrait: { sx: 0, sy: 44, sw: 96, sh: 96 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 177, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "molosse-sombre",
    nom: "Shadow Hound",
    niveau: 4,
    famille: "animal",
    pv: 42,
    attaque: 11,
    xp: 26,
    vitesse: 17,
    affix: "melee",
    planche: "images/ennemis/molosse-sombre.png",
    portrait: { sx: 0, sy: 47, sw: 96, sh: 96 }, // premier jet (à recadrer)
    sprite: { caseL: 260, caseH: 182, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },

  // --- Les OURS (famille « animal », lâchent du cuir) — 23/07/2026. Même clan de
  // spawn que les molosses (« meute ») : ils apparaissent avec eux. Bruisers lents
  // et TRÈS résistants qui frappent fort. Stats de PREMIER JET (à équilibrer).
  {
    id: "bear",
    nom: "Cave Bear",
    niveau: 4,
    famille: "animal",
    pv: 90,
    attaque: 14,
    xp: 32,
    vitesse: 8,
    affix: "melee",
    planche: "images/ennemis/bear.png",
    portrait: { sx: 16, sy: 4, sw: 132, sh: 132 }, // premier jet (à recadrer)
    sprite: { caseL: 314, caseH: 200, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "bones-bear",
    nom: "Bonehide Bear",
    niveau: 5,
    famille: "animal",
    pv: 100,
    attaque: 16,
    xp: 44,
    vitesse: 9,
    affix: "melee",
    planche: "images/ennemis/bones-bear.png",
    portrait: { sx: 14, sy: 4, sw: 121, sh: 121 }, // premier jet (à recadrer)
    sprite: { caseL: 288, caseH: 200, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "armor-bear",
    nom: "Armored War-Bear",
    niveau: 6,
    famille: "animal",
    pv: 150,
    attaque: 20,
    xp: 60,
    vitesse: 6,
    affix: "melee",
    grand: true, // ours de guerre bardé : occupe 2 places, gros pic de difficulté
    tailleRel: 1.2, // affiché 1/5 plus grand : il doit en imposer face à l'ours nu
    planche: "images/ennemis/armor-bear.png",
    portrait: { sx: 18, sy: 4, sw: 150, sh: 150 }, // premier jet (à recadrer)
    sprite: { caseL: 356, caseH: 220, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },

  // --- Nouvelle famille : les CHAMPIGNONS (« mushroom ») — 23/07/2026.
  // Clan homogène (ils n'apparaissent qu'entre eux, cf. clanMonstre). Un petit
  // peuple guerrier : lanciers, chevaliers, ronin bicéphale, faucheur, sage
  // (soigneur à distance) et leur Roi (boss). Stats de PREMIER JET (à équilibrer).
  {
    id: "warrior-mushroom1",
    nom: "Toadstool Lancer",
    niveau: 3,
    famille: "mushroom",
    pv: 50,
    attaque: 8,
    xp: 22,
    vitesse: 8,
    affix: "melee",
    planche: "images/ennemis/warrior-mushroom1.png",
    portrait: { sx: 47, sy: 11, sw: 112, sh: 112 }, // premier jet (à recadrer)
    sprite: { caseL: 229, caseH: 210, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "warrior-mushroom2",
    nom: "Fungal Knight",
    niveau: 4,
    famille: "mushroom",
    pv: 85,
    attaque: 11,
    xp: 30,
    vitesse: 7,
    affix: "melee",
    planche: "images/ennemis/warrior-mushroom2.png",
    portrait: { sx: 65, sy: 10, sw: 132, sh: 132 }, // premier jet (à recadrer)
    sprite: { caseL: 278, caseH: 210, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "white-katana-mushroom",
    nom: "Myconid Ronin",
    niveau: 4,
    famille: "mushroom",
    pv: 45,
    attaque: 7,
    xp: 30,
    vitesse: 18,
    affix: "melee",
    attaqueHits: 2, // deux katanas : frappe deux fois par tour
    planche: "images/ennemis/white-katana-mushroom.png",
    portrait: { sx: 39, sy: 4, sw: 95, sh: 95 }, // premier jet (à recadrer)
    sprite: { caseL: 177, caseH: 215, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "black-mushroom-specialist",
    nom: "Deathcap Reaper",
    niveau: 5,
    famille: "mushroom",
    pv: 90,
    attaque: 18,
    xp: 44,
    vitesse: 9,
    affix: "melee",
    planche: "images/ennemis/black-mushroom-specialist.png",
    portrait: { sx: 62, sy: 0, sw: 92, sh: 92 }, // premier jet (à recadrer)
    sprite: { caseL: 225, caseH: 225, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "mage-mushroom",
    nom: "Myconid Sage",
    niveau: 4,
    famille: "mushroom",
    pv: 40,
    attaque: 5,
    xp: 34,
    vitesse: 7,
    affix: "range", // caster : uniquement dans les groupes de 3+
    planche: "images/ennemis/mage-mushroom.png",
    portrait: { sx: 38, sy: 12, sw: 98, sh: 98 }, // premier jet (à recadrer)
    sprite: { caseL: 208, caseH: 235, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    actions: [{ type: "soigner", valeur: 12, poids: 45 }, { type: "haste-allie", valeur: 2, poids: 30 }, { type: "attaque", valeur: 5, poids: 25 }],
    butin: { objets: [] },
  },
  {
    id: "king-mushroom",
    nom: "Mushroom King",
    niveau: 6,
    famille: "mushroom",
    pv: 140,
    attaque: 16,
    xp: 70,
    vitesse: 6,
    affix: "range", // le Roi lance des sorts depuis l'arrière
    grand: true,     // boss : occupe 2 places, bien plus gros
    roiChampi: true, // ROI des champignons : apport +5 à la Force collective (cf. combat.js) ;
                     // un seul Roi par combat (cf. composerGroupe)
    planche: "images/ennemis/king-mushroom.png",
    portrait: { sx: 61, sy: 8, sw: 122, sh: 122 }, // premier jet (à recadrer)
    sprite: { caseL: 244, caseH: 265, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    actions: [{ type: "soigner", valeur: 18, poids: 40 }, { type: "haste-allie", valeur: 2, poids: 30 }, { type: "attaque", valeur: 16, poids: 30 }],
    butin: { objets: [] },
  },

  // --- Le LAPIN BLANC : monstre SPÉCIAL et rare (niveau 7). Il apparaît TOUJOURS
  // seul ou entre lapins (jamais mêlé à d'autres créatures — spawn dédié dans
  // principal.js). Il commence GENTIL (stade 1, 1 PV, ne fait aucun mal). Le tuer
  // ne gagne PAS le combat : il ÉVOLUE (flash blanc) au stade suivant, plus fort et
  // AGRESSIF. Seule la mort du stade 3 (redoutable) donne la victoire — et un gros
  // pactole d'or + une chance infime de « Ring of Luck ». — 23/07/2026.
  // Le champ `evolution` = l'id du stade suivant (géré dans systems/combat.js).
  {
    id: "lapin-stage1",
    nom: "White Rabbit",
    niveau: 7,
    famille: "lapin",
    pv: 1,              // 1 PV : un seul coup le fait « évoluer »
    attaque: 0,         // stade GENTIL : il ne frappe pas
    xp: 0,              // aucune récompense tant qu'il n'est pas au stade final
    vitesse: 13,
    affix: "melee",
    stade: 1,                  // stade d'évolution (pilote la difficulté de FUITE)
    tailleRel: 0.667,          // affiché 1/3 plus petit (mignon petit lapin)
    evolution: "lapin-stage2", // le tuer le transforme (au lieu de mourir)
    planche: "images/ennemis/lapin-stage1.png",
    portrait: { sx: 6, sy: 22, sw: 88, sh: 88 },
    sprite: { caseL: 160, caseH: 150, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "lapin-stage2",
    nom: "Feral Hare",
    niveau: 7,
    famille: "lapin",
    pv: 55,
    attaque: 9,
    xp: 0,
    vitesse: 20,        // devenu vif : attaque rapide
    affix: "melee",
    attaqueHits: 2,     // deux coups de griffes par tour
    stade: 2,
    tailleRel: 0.667,   // affiché 1/3 plus petit
    evolution: "lapin-stage3",
    planche: "images/ennemis/lapin-stage2.png",
    portrait: { sx: 15, sy: 33, sw: 100, sh: 100 },
    sprite: { caseL: 198, caseH: 185, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "lapin-stage3",
    nom: "Bloodfang Horror",
    niveau: 10,          // niveau de LOOT relevé : gros pactole d'or (cf. butin.js)
    famille: "lapin",
    pv: 150,
    attaque: 17,
    xp: 130,             // grosse récompense pour l'avoir mené au bout
    vitesse: 26,         // encore plus rapide au stade final
    affix: "melee",
    attaqueHits: 2,
    stade: 3,            // dernier stade : fuite quasi impossible
    tailleRel: 1.25,     // affiché 1/4 plus grand (il domine encore plus le héros)
    // (pas d'`evolution` : ce stade meurt pour de vrai → victoire + butin)
    planche: "images/ennemis/lapin-stage3.png",
    portrait: { sx: 10, sy: 5, sw: 84, sh: 84 },
    sprite: { caseL: 201, caseH: 270, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    // Chance INFIME de lâcher le « Ring of Luck » (item rare) + son gros or de niveau 10.
    butin: { objets: [{ id: "ring-of-luck", chance: 0.02 }] },
  },

  // --- LA TOUR DE SIÈGE GOBELINE : boss UNIQUE (niveau 8) — 23/07/2026. Apparaît
  // TOUJOURS seule (soloUniquement). Quand elle meurt, elle N'EST PAS vaincue : elle
  // se DISLOQUE et fait sortir, de gauche à droite, son équipage (splitEnMort) —
  // 1 Gobelin Kaboom, 3 Gobelins de siège, 1 Porte-étendard. Ces 4 gobelins liés à la
  // tour ne peuvent apparaître QUE de sa mort (spawnOnly), jamais autrement.
  {
    id: "tour-de-siege-gobeline",
    nom: "Goblin Siege Tower",
    niveau: 8,
    famille: "gobelin",
    pv: 220,
    attaque: 16,      // tir de canon
    xp: 120,
    vitesse: 5,       // lourde et lente
    affix: "melee",
    grand: true,      // occupe 2 places
    soloUniquement: true, // n'apparaît JAMAIS en groupe (même dans l'arène de test)
    splitEnMort: ["gobelin-kaboom", "gobelin-de-siege", "gobelin-de-siege", "gobelin-de-siege", "gobelin-de-siege-etandart"],
    // ENGIN DE SIÈGE — RÉGLÉ LE 28/07/2026, deux corrections d'un coup :
    //  · RÉDUIT D'1/5 (il montait dans la file des tours et poussait ses propres
    //    infos par-dessus) : la hauteur affichée passe de 180 à 144 px logiques ;
    //  · PLUS NET : sa planche a été ré-échantillonnée ×2 (253×250 → 506×500).
    //    Avant, un sprite de 250 px était étiré sur 540 px d'écran — un grossissement
    //    de 2,16× quand tous les autres monstres tournent autour de 1×, d'où LUI SEUL
    //    en gros pixels. Avec la planche doublée, la même taille à l'écran devient une
    //    RÉDUCTION (0,86×) : le navigateur n'agrandit plus, il resserre.
    // Taille à l'écran = caseH × 0,36 (échelle scène) × tailleRel. Doubler la planche
    // impose donc de diviser tailleRel par 2 pour ne pas doubler le monstre.
    tailleRel: 0.8,
    planche: "images/ennemis/tour-de-siege-gobeline.png",
    portrait: { sx: 108, sy: 30, sw: 240, sh: 240 },
    sprite: { caseL: 506, caseH: 500, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // Le gobelin écrasé sous le canon : longue MÈCHE avant de tout faire sauter.
    // Il ne frappe pas ; après un délai (delaiExplosion tours, télégraphié), il EXPLOSE
    // pour `explose` dégâts au héros PUIS meurt. Ne pop QUE de la tour (spawnOnly).
    id: "gobelin-kaboom",
    nom: "Goblin Kaboom",
    niveau: 6,
    famille: "gobelin",
    pv: 20,
    attaque: 0,
    xp: 20,
    vitesse: 4,       // très lent : la mèche brûle longtemps
    affix: "melee",
    spawnOnly: true,
    explose: 100,       // dégâts de l'explosion
    delaiExplosion: 2,  // nb de SES tours de mèche avant de sauter (télégraphié)
    planche: "images/ennemis/gobelin-kaboom.png",
    portrait: { sx: 176, sy: 62, sw: 88, sh: 88 },
    sprite: { caseL: 286, caseH: 150, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    id: "gobelin-de-siege",
    nom: "Siege Goblin",
    niveau: 3,
    famille: "gobelin",
    pv: 24,
    attaque: 7,
    xp: 8,
    vitesse: 9,
    affix: "melee",
    spawnOnly: true,
    planche: "images/ennemis/gobelin-de-siege.png",
    portrait: { sx: 10, sy: 0, sw: 95, sh: 95 },
    sprite: { caseL: 261, caseH: 200, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // Porte-étendard : PLUS de vie, et à chaque tour il BUFFE ses alliés vivants —
    // vitesse d'attaque (Hâte) ET dégâts (bonusDegats). Ne pop QUE de la tour.
    id: "gobelin-de-siege-etandart",
    nom: "Siege Standard-Bearer",
    niveau: 6,
    famille: "gobelin",
    pv: 55,
    attaque: 5,
    xp: 24,
    vitesse: 7,
    affix: "melee",
    spawnOnly: true,
    buffDegats: 2, // +2 dégâts par buff donné aux alliés (cumulable)
    // RENFORTS : quel monstre il appelle pour combler les emplacements libres
    // (action « renforts », cf. systems/combat.js). Réglable par monstre.
    renfortId: "gobelin-de-siege",
    actions: [{ type: "buff-allie", valeur: 2, poids: 100 }], // valeur = Hâte donnée aux alliés
    planche: "images/ennemis/gobelin-de-siege-etandart.png",
    portrait: { sx: 24, sy: 87, sw: 85, sh: 85 },
    sprite: { caseL: 174, caseH: 235, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },

  // --- LE GOBELIN BLINDÉ : version « miniature » de la Tour de siège. C'est un GRAND
  // monstre (2 places) fait de DEUX gobelins empilés dans une armure. Il commence le
  // combat avec un GROS BOUCLIER (comme la Pierre du héros : `bouclierDepart` absorbe
  // les dégâts avant les PV) mais très peu de PV dessous. Quand il meurt, l'armure se
  // brise et libère ses deux occupants sur ses 2 places : le porteur de BOUCLIER à
  // GAUCHE (défenseur) et le porteur de MASSE à DROITE (attaquant). Ces deux gobelins
  // ne pop QUE de sa mort (spawnOnly) et ont une petite synergie tank + dégâts.
  {
    id: "gobelin-blinde",
    nom: "Armored Goblin",
    niveau: 6,
    famille: "gobelin",
    pv: 10,                 // très peu de PV : tout est dans le bouclier
    bouclierDepart: 50,     // BOUCLIER de départ (absorbe les dégâts avant les PV)
    attaque: 10,
    xp: 40,
    vitesse: 6,
    affix: "melee",
    grand: true,            // occupe 2 places
    // Dislocation → défenseur (bouclier) à GAUCHE, attaquant (masse) à DROITE.
    splitEnMort: ["gobelin-sans-blindage2", "gobelin-sans-blindage1"],
    planche: "images/ennemis/gobelin-blindé.png",
    portrait: { sx: 63, sy: 0, sw: 95, sh: 95 },
    sprite: { caseL: 213, caseH: 240, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // ATTAQUANT (masse) : sorti de l'armure, il frappe FORT mais n'a plus de défense.
    // Ne pop QUE de la mort du Gobelin blindé (spawnOnly).
    id: "gobelin-sans-blindage1",
    nom: "Mace Goblin",
    niveau: 5,
    famille: "gobelin",
    pv: 34,
    attaque: 14,            // gros dégâts (c'est le DPS du duo)
    xp: 18,
    vitesse: 10,
    affix: "melee",
    spawnOnly: true,
    planche: "images/ennemis/gobelin-sans-blindage1.png",
    portrait: { sx: 53, sy: 0, sw: 90, sh: 90 },
    sprite: { caseL: 175, caseH: 200, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // DÉFENSEUR (bouclier) : petit attaquant, mais il a son PROPRE bouclier de départ ET
    // à chaque tour il DONNE du bouclier à ses alliés (protège l'attaquant → synergie
    // tank + dégâts). Ne pop QUE de la mort du Gobelin blindé (spawnOnly).
    id: "gobelin-sans-blindage2",
    nom: "Shield Goblin",
    niveau: 5,
    famille: "gobelin",
    pv: 40,
    bouclierDepart: 15,    // il garde une petite garde perso
    attaque: 4,            // faible : c'est le tank/soutien
    xp: 18,
    vitesse: 8,
    affix: "melee",
    spawnOnly: true,
    actions: [{ type: "bouclier-allie", valeur: 8, poids: 100 }], // +8 bouclier aux alliés / tour
    planche: "images/ennemis/gobelin-sans-blindage2.png",
    portrait: { sx: 75, sy: 10, sw: 88, sh: 88 },
    sprite: { caseL: 189, caseH: 180, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },

  // --- LE FOU DU ROI : rencontre-ÉNIGME (27/07/2026). Ce n'est pas un combat, c'est
  // un PARI. Il surgit à N'IMPORTE QUELLE profondeur (0,1 % — tirage dédié dans
  // principal.js, il n'est dans le pool d'aucune zone) et propose un marché contre de
  // l'or. Refuser laisse UN SEUL tour pour l'abattre (`fuiteApresToursHeros`) : 100 PV
  // à sortir d'un coup, sinon il file — en volant 200 🪙 si on l'a touché.
  // Tout le déroulé (dialogues, paiements, vol, récompense) vit dans
  // systems/fou.js + principal.js ; ici, seulement la fiche du monstre.
  {
    id: "fou-du-roi",
    nom: "The King's Fool",
    niveau: 10,
    famille: "fou",
    pv: 100,
    attaque: 0,            // il ne frappe JAMAIS : c'est un filou, pas un combattant
    xp: 200,
    vitesse: 14,           // très vif : il joue avant le héros et file le premier
    affix: "melee",
    soloUniquement: true,  // jamais en groupe
    fuiteApresToursHeros: 1, // le héros n'a QU'UN tour avant qu'il ne s'échappe
    planche: "images/ennemis/fou-du-roi.webp",
    portrait: { sx: 70, sy: 5, sw: 92, sh: 92 },
    sprite: { caseL: 210, caseH: 250, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    // Butin GARANTI (pas de tirage) : c'est la récompense du pari gagné.
    butinFixe: {
      or: 5000,
      objets: [
        { id: "rubis", n: 10 }, { id: "emeraude", n: 10 }, { id: "saphir", n: 10 },
        { id: "diamant", n: 10 }, { id: "onyx", n: 1 }, { id: "pierre-solaire", n: 1 },
      ],
    },
    butin: { objets: [] },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // LES KOBOLDS — le peuple de la cire (famille "kobold", ajoutée le 29/07/2026)
  //
  // Des lézards mineurs qui vivent dans les galeries profondes et vouent un culte
  // aux CHANDELLES : ils en portent sur leur casque, sur leur dos, sur leur roi.
  // Sous terre, la lumière est la vraie richesse — d'où leur obsession.
  //
  // Ils occupent la tranche de niveau 6 → 11 des MINES : ils prennent le relais du
  // peuple champignon (5-7) et mènent au Roi de cire, juste avant la tour de siège
  // (12). Comme des mineurs, ils lâchent du charbon et de la pierre taillée.
  // ═══════════════════════════════════════════════════════════════════════════
  {
    // Le troupier : casque à chandelles, pioche courte. La base du clan.
    id: "kobolds-miner",
    nom: "Candle Kobold",
    niveau: 6,
    famille: "kobold",
    pv: 45,
    attaque: 14,
    xp: 40,
    vitesse: 11,
    affix: "melee",
    planche: "images/ennemis/kobolds-miner.png",
    portrait: { sx: 12, sy: 12, sw: 74, sh: 74 },
    sprite: { caseL: 135, caseH: 175, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // Le cogneur : un maillet de mine à deux mains. Lent, mais chaque coup fait mal.
    id: "kobolds-miner-2",
    nom: "Kobold Hammerhand",
    niveau: 7,
    famille: "kobold",
    pv: 62,
    attaque: 20,
    xp: 55,
    vitesse: 9,
    affix: "melee",
    planche: "images/ennemis/kobolds-miner-2.png",
    portrait: { sx: 32, sy: 13, sw: 78, sh: 78 },
    sprite: { caseL: 187, caseH: 185, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // L'arbalétrier : capuche verte, carreaux enduits. Fragile mais très rapide,
    // et il tire de loin — d'où `affix: "range"` (il ne sort qu'en groupe de 3+).
    id: "kobolds-poison",
    nom: "Kobold Venomshot",
    niveau: 7,
    famille: "kobold",
    pv: 40,
    attaque: 10,
    xp: 55,
    vitesse: 14,
    affix: "range",
    planche: "images/ennemis/kobolds-poison.png",
    portrait: { sx: 29, sy: 0, sw: 82, sh: 82 },
    sprite: { caseL: 155, caseH: 195, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // La brute : DEUX pioches, donc DEUX coups par attaque (`attaqueHits: 2`).
    // 13 × 2 = 26 par tour — il faut le tuer vite ou tenir la Pierre.
    id: "big-kobolds-miner",
    nom: "Kobold Deepbreaker",
    niveau: 9,
    famille: "kobold",
    pv: 130,
    attaque: 13,
    attaqueHits: 2,
    xp: 140,
    vitesse: 9,
    affix: "melee",
    grand: true,             // occupe 2 places
    planche: "images/ennemis/big-kobolds-miner.png",
    portrait: { sx: 69, sy: 18, sw: 105, sh: 105 },
    sprite: { caseL: 244, caseH: 250, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // Le chariot de guerre : deux rats de trait tirent une plate-forme armée d'un
    // faisceau de canons. Il MITRAILLE (3 coups par attaque) et tire de loin.
    id: "fat-kobolds",
    nom: "Kobold War-Cart",
    niveau: 10,
    famille: "kobold",
    pv: 120,
    attaque: 9,
    attaqueHits: 3,
    xp: 200,
    vitesse: 15,
    affix: "range",
    grand: true,             // occupe 2 places
    planche: "images/ennemis/fat-kobolds.png",
    portrait: { sx: 190, sy: 8, sw: 78, sh: 78 },
    sprite: { caseL: 343, caseH: 200, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // PORTE-CIRE (1/2) — DÉCISION BRIOCHE 29/07/2026 : les deux petits rats
    // n'apparaissent JAMAIS seuls, ils escortent toujours le Roi de cire (cf.
    // `escorte` sur kobolds-king). D'où `spawnOnly: true` : ils sont exclus de
    // tous les tirages normaux.
    // Celui-ci PROTÈGE : à chaque tour il donne de la Pierre à un allié — le Roi
    // devient très dur à entamer tant qu'il est debout. C'est lui qu'il faut viser.
    id: "kobolds-slave-king-1",
    nom: "Wax Bearer",
    niveau: 10,
    famille: "kobold",
    pv: 45,
    attaque: 8,
    xp: 60,
    vitesse: 13,
    affix: "melee",
    spawnOnly: true,
    planche: "images/ennemis/kobolds-slave-king-1.png",
    portrait: { sx: 11, sy: 58, sw: 69, sh: 69 },
    sprite: { caseL: 107, caseH: 165, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // PORTE-CIRE (2/2) — même règle : n'apparaît qu'avec le Roi.
    // Celui-ci SOIGNE et PRESSE : il rend des PV au Roi et le fait jouer plus vite.
    id: "kobolds-slave-king-2",
    nom: "Candle Servant",
    niveau: 10,
    famille: "kobold",
    pv: 45,
    attaque: 8,
    xp: 60,
    vitesse: 14,
    affix: "melee",
    spawnOnly: true,
    planche: "images/ennemis/kobolds-slave-king-2.png",
    portrait: { sx: 9, sy: 58, sw: 69, sh: 69 },
    sprite: { caseL: 107, caseH: 165, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },
  {
    // LE ROI DE CIRE — le chef du clan, pâle, couronné, un candélabre pour sceptre.
    //
    // ⚠ RÈGLE BRIOCHE (29/07/2026) : il n'apparaît JAMAIS seul. Ses deux porte-cire
    // viennent TOUJOURS avec lui → la rencontre mange 3 places d'un coup (lui 1 +
    // ses deux serviteurs). C'est le champ `escorte` qui dit ça, et composerGroupe
    // refuse de le tirer s'il ne reste pas les 3 places (cf. placesTotales).
    //
    // Il n'est donc PAS `grand` (sinon 2 + 2 = 4 places) : c'est `tailleRel` qui lui
    // donne sa stature à l'écran, pas son emprise sur la ligne de combat.
    id: "kobolds-king",
    nom: "The Wax King",
    niveau: 11,
    famille: "kobold",
    pv: 220,
    attaque: 26,
    xp: 450,
    vitesse: 11,
    affix: "melee",
    escorte: ["kobolds-slave-king-1", "kobolds-slave-king-2"],
    tailleRel: 1.15,         // il domine ses serviteurs sans occuper 2 places
    planche: "images/ennemis/kobolds-king.png",
    portrait: { sx: 20, sy: 19, sw: 111, sh: 111 },
    sprite: { caseL: 189, caseH: 265, statique: true, anims: { debout: { frames: [0], ips: 1, boucle: true }, attaque: { frames: [0], ips: 1, boucle: false }, touche: { frames: [0], ips: 1, boucle: false }, ko: { frames: [0], ips: 1, boucle: false } } },
    butin: { objets: [] },
  },

];

// Applique les stats de l'Excel (onglet « Monstres ») PAR-DESSUS les valeurs de
// secours définies ci-dessus : l'Excel est la source de vérité pour l'équilibrage.
if (typeof STATS_MONSTRES !== "undefined") {
  for (const e of ENNEMIS) {
    const s = STATS_MONSTRES[e.id];
    if (s) Object.assign(e, s);
  }
}

// Renvoie un ennemi par son id (ou le premier de la liste par défaut).
export function ennemiParId(id) {
  return ENNEMIS.find((e) => e.id === id) ?? ENNEMIS[0];
}

// Tire le butin d'un ennemi : renvoie { or, objets: [ids] }.
//   • or     = table PAR NIVEAU (data/butin.js).
//   • objets = ressources PAR FAMILLE (butin.js) + drops SPÉCIFIQUES du mob.
export function tirerButin(ennemi) {
  // BUTIN GARANTI (`butinFixe`) : aucun tirage, ni or de niveau, ni drop de famille.
  // Sert aux rencontres-récompense (le Fou du roi) où le lot est le contrat.
  if (ennemi.butinFixe) {
    const objets = [];
    for (const o of ennemi.butinFixe.objets ?? []) {
      for (let i = 0; i < (o.n ?? 1); i++) objets.push(o.id);
    }
    return { or: ennemi.butinFixe.or ?? 0, objets };
  }
  const or = tirerOr(ennemi.niveau);
  const objets = tirerButinFamille(ennemi.famille);
  // RECETTE (rare) : la seule chose « d'équipement » qu'un monstre lâche encore.
  // Sa rareté dépend du niveau du monstre — cf. RECETTES_PAR_NIVEAU.
  const recette = tirerRecette(ennemi.niveau, parcheminsParRarete());
  if (recette) objets.push(recette);
  // Drops SPÉCIFIQUES au mob : réservés aux rencontres uniques (l'anneau du Lapin
  // blanc). Les monstres ordinaires n'en ont plus — on ne veut pas noyer le joueur
  // sous de l'équipement qu'il revendra sans le regarder.
  for (const o of ennemi.butin?.objets ?? []) {
    if (Math.random() < o.chance) objets.push(o.id);
  }
  return { or, objets };
}

// Les parchemins de recette, groupés par rareté. Calculé UNE fois : le catalogue
// ne bouge pas en cours de partie.
let _parchemins = null;
function parcheminsParRarete() {
  if (_parchemins) return _parchemins;
  _parchemins = {};
  for (const [id, d] of Object.entries(ITEMS)) {
    if (d.categorie !== "parchemin") continue;
    (_parchemins[d.rarete] ??= []).push(id);
  }
  return _parchemins;
}

// ----- Composition d'un groupe de rencontre -------------------------------
//
// Distribution de la TAILLE du groupe (défaut commun à toutes les zones, sauf
// indication contraire) : index 0 = 1 monstre … index 4 = 5 monstres.
//   1 → 30 %   2 → 30 %   3 → 20 %   4 → 15 %   5 → 5 %
export const DISTRIBUTION_GROUPE = [0.30, 0.30, 0.20, 0.15, 0.05];

// Règle des affixes (cf. concept.md) : les monstres "range" n'apparaissent QUE
// dans les groupes de 3 ou plus. Sinon, on tire parmi les types de la zone,
// PONDÉRÉ PAR NIVEAU : dans une zone à fourchette (ex. lvl 1-3), les monstres plus
// FAIBLES sortent plus souvent que les plus forts.

// Chaque niveau AU-DESSUS du plus bas de la zone divise la fréquence par ce facteur
// (2 = « un niveau de plus ⇒ ~2× plus rare »). Régler ici pour toutes les zones.
const FACTEUR_NIVEAU = 2;
// Les monstres GRANDS (occupent 2 places, cf. `grand: true`) apparaissent en plus
// RAREMENT dans les PETITS groupes : leur poids est multiplié par ce facteur
// (0,5 = 2× moins souvent), EN PLUS de la pondération par niveau.
const GRAND_RARETE = 0.5;
// … mais dans les GROS groupes (taille > GROS_GROUPE emplacements), on veut plutôt
// FAVORISER un grand ennemi : son poids est alors multiplié par ce bonus (au lieu du
// malus ci-dessus). Un seul réglage pour tous les grands monstres.
const GROS_GROUPE = 3;         // au-delà de 3 places, le groupe est « gros »
const GRAND_BONUS_GROS = 3.0;  // poids du grand dans un gros groupe (favorisé)

// Tire UN monstre du pool, pondéré par niveau (plus bas = plus probable) et par le
// facteur « grand » (`grandFacteur` : malus dans un petit groupe, bonus dans un gros).
function tirerMonstrePondere(pool, niveauMin, grandFacteur = GRAND_RARETE, rng = Math.random) {
  const poids = pool.map((d) =>
    (1 / Math.pow(FACTEUR_NIVEAU, (d.niveau ?? 1) - niveauMin)) * (d.grand ? grandFacteur : 1));
  return tirerPondere(pool, poids, rng);
}

// Tirage des COMPAGNONS du meneur. Ici la référence n'est plus le bas de la
// fourchette mais le NIVEAU DU MENEUR, et l'écart compte DANS LES DEUX SENS :
// un compagnon de niveau plus bas est possible (c'est ce qui donne la variété),
// mais il reste d'autant plus rare qu'il est loin du meneur. Sans ça, autoriser
// les niveaux inférieurs ferait des groupes de bestioles inoffensives à l'étage 8.
function tirerCompagnon(pool, niveauMeneur, grandFacteur, rng = Math.random) {
  const poids = pool.map((d) =>
    (1 / Math.pow(FACTEUR_NIVEAU, Math.abs((d.niveau ?? 1) - niveauMeneur))) * (d.grand ? grandFacteur : 1));
  return tirerPondere(pool, poids, rng);
}

function tirerPondere(pool, poids, rng) {
  let r = rng() * poids.reduce((s, w) => s + w, 0);
  for (let i = 0; i < pool.length; i++) { r -= poids[i]; if (r < 0) return pool[i]; }
  return pool[pool.length - 1];
}

// Nombre d'EMPLACEMENTS occupés par un monstre (grand = 2, normal = 1).
export function placesMonstre(def) { return def?.grand ? 2 : 1; }

// EMPRISE TOTALE d'un monstre : lui + son escorte obligatoire. Le Roi de cire ne
// vient jamais seul (ses deux porte-cire l'accompagnent toujours) : il « coûte »
// donc 3 places à lui tout seul, et on ne peut pas le tirer dans un groupe plus
// petit. Sans escorte, c'est simplement placesMonstre.
export function placesTotales(def) {
  const esc = def?.escorte ?? [];
  return placesMonstre(def) + esc.reduce((n, id) => n + placesMonstre(ennemiParId(id)), 0);
}

// Les monstres de l'escorte, dans l'ordre déclaré (ignore les ids inconnus).
function escorteDe(def) {
  return (def?.escorte ?? []).map(ennemiParId).filter(Boolean);
}

// Tire une taille de groupe selon une distribution cumulée.
function tirerTaille(distribution) {
  const r = Math.random();
  let cumul = 0;
  for (let i = 0; i < distribution.length; i++) {
    cumul += distribution[i];
    if (r < cumul) return i + 1;
  }
  return distribution.length;
}

// Compose un groupe d'ennemis pour une rencontre, à partir des IDS de monstres
// d'une zone. Renvoie un tableau de DÉFINITIONS (data), trié melee → range pour
// que les monstres distants soient toujours placés à l'arrière en combat.
// La taille tirée est un nombre d'EMPLACEMENTS (1 à 5). On remplit ces emplacements :
//   - un monstre normal prend 1 place, un GRAND en prend 2 ;
//   - un grand ne peut sortir que s'il reste ≥ 2 places libres ;
//   - range seulement si la taille ≥ 3 emplacements ;
//   - tirage PONDÉRÉ par niveau (faible = fréquent) et par la rareté « grand ».
// `opts.distribution` permet à une zone d'imposer sa propre courbe de tailles.
// CLAN de spawn d'un monstre : un groupe est HOMOGÈNE par clan. Les blobs entre eux,
// les molosses entre eux ; gobelins, ogres et orcs partagent le clan « goblinoïde »
// (ils peuvent donc se mélanger). — décision Brioche 16/07/2026.
function clanMonstre(d) {
  if (d.famille === "blob") return "blob";
  if (d.famille === "mushroom") return "mushroom"; // les champignons entre eux
  if (d.famille === "lapin") return "lapin";       // les lapins entre eux (spawn dédié)
  if (d.famille === "kobold") return "kobold";     // le peuple de la cire entre soi
  // La MEUTE : molosses (« hyènes ») + ours partagent le même clan → ils apparaissent
  // ensemble (une meute de bêtes sauvages, l'ours en gros membre).
  if (typeof d.id === "string" && (d.id.startsWith("molosse") || d.id.includes("bear"))) return "hound";
  return "goblinoide"; // gobelins, ogre, orcs
}

// Restreint un pool de DÉFINITIONS à la fourchette de niveau AFFICHÉE [lo, hi] :
//   • on ne fait JAMAIS apparaître un monstre AU-DESSUS de `hi` ;
//   • si des monstres existent DANS la fourchette, on ne garde QUE ceux-là (les
//     monstres trop faibles, ex. un gobelin niv 1 à l'étage 5, sont écartés) ;
//   • sinon (pas encore de contenu à ce niveau) on prend le PLUS HAUT niveau
//     disponible EN DESSOUS (repli). Renvoie le pool filtré (jamais vide si l'entrée
//     ne l'est pas). Sert au spawn ET au calcul de la fourchette RÉELLE du HUD.
export function filtrerNiveau(defs, niveauMobs) {
  if (!Array.isArray(niveauMobs) || !defs.length) return defs;
  const [lo, hi] = niveauMobs;
  const sousHi = defs.filter((d) => (d.niveau ?? 1) <= hi);
  if (!sousHi.length) return defs;                    // que du trop fort → on garde tout (sécurité)
  const dans = sousHi.filter((d) => (d.niveau ?? 1) >= lo);
  if (dans.length) return dans;                       // il y a du contenu au bon niveau
  const maxNiv = Math.max(...sousHi.map((d) => d.niveau ?? 1)); // repli : le plus haut en dessous
  return sousHi.filter((d) => (d.niveau ?? 1) === maxNiv);
}

export function composerGroupe(monstreIds, opts = {}) {
  let tous = (monstreIds ?? []).map(ennemiParId).filter(Boolean);
  // Les monstres « spawnOnly » (équipage de la tour de siège) ne sortent JAMAIS d'un
  // pool normal : ils n'apparaissent qu'à la mort de la tour (cf. splitEnMort).
  tous = tous.filter((d) => !d.spawnOnly);
  if (tous.length === 0) return [];
  // Pool « au bon niveau » pour l'étage (cf. filtrerNiveau) : c'est là-dedans qu'on
  // choisit le MENEUR de la rencontre. Faute de contenu au bon niveau, filtrerNiveau
  // se replie sur le plus haut niveau disponible en dessous.
  const dansFourchette = filtrerNiveau(tous, opts.niveauMobs);
  if (dansFourchette.length === 0) return [];

  // TAILLE d'abord (en EMPLACEMENTS, 1 à 5) : elle décide de ce que le meneur a le
  // droit d'être — un monstre `range` ne sort qu'à partir de 3 places, un GRAND en
  // occupe 2. On la tire donc avant lui, même si à l'usage l'ordre ne se voit pas.
  const taille = tirerTaille(opts.distribution ?? DISTRIBUTION_GROUPE);
  // GROS groupe (> 3 places) → on FAVORISE l'apparition d'un grand ennemi ; petit
  // groupe → malus habituel. (cf. GRAND_BONUS_GROS / GRAND_RARETE)
  const grandFacteur = taille > GROS_GROUPE ? GRAND_BONUS_GROS : GRAND_RARETE;
  const eligible = (pool) => {
    let p = taille >= 3 ? pool : pool.filter((d) => d.affix !== "range");
    if (!p.length) p = pool;                            // zone 100 % range : on assume
    // Un grand veut 2 places ; un monstre À ESCORTE veut la place du cortège entier
    // (le Roi de cire = 3). Sans ça il sortirait dans un groupe de 1 sans ses gardes.
    const p2 = p.filter((d) => placesTotales(d) <= taille);
    return p2.length ? p2 : p;
  };
  const poolMeneur = eligible(dansFourchette);
  const niveauMinPool = Math.min(...poolMeneur.map((d) => d.niveau ?? 1));
  const meneur = tirerMonstrePondere(poolMeneur, niveauMinPool, grandFacteur);
  // SOLO-UNIQUEMENT (tour de siège, Fou du roi) : la rencontre ne contient que lui.
  if (meneur.soloUniquement) return [meneur];

  // COMPAGNONS : même CLAN que le meneur, et niveau AU PLUS celui du haut de la
  // fourchette de l'étage — jamais au-dessus (le combat resterait jouable), mais
  // EN DESSOUS c'est permis : c'est ce qui donne de la variété à la rencontre.
  // (décision Brioche 27/07/2026)
  const clanChoisi = clanMonstre(meneur);
  const hautFourchette = Array.isArray(opts.niveauMobs)
    ? opts.niveauMobs[1] : Math.max(...dansFourchette.map((d) => d.niveau ?? 1));
  const defs = tous.filter((d) => clanMonstre(d) === clanChoisi
    && (d.niveau ?? 1) <= Math.max(hautFourchette, meneur.niveau ?? 1));
  const niveauMeneur = meneur.niveau ?? 1;
  const poolBase = eligible(defs.length ? defs : [meneur]);
  // Le meneur EST dans le groupe : c'est lui qu'on est venu rencontrer, avec son
  // escorte obligatoire s'il en a une (le Roi de cire et ses deux porte-cire).
  const groupe = [meneur, ...escorteDe(meneur)];
  let libres = taille - placesTotales(meneur);
  while (libres > 0) {
    // Chacun n'est éligible que s'il reste la place de son cortège entier.
    let pool = poolBase.filter((d) => placesTotales(d) <= libres);
    // Un seul ROI des champignons par combat : dès qu'il est là, on l'exclut du tirage.
    if (groupe.some((g) => g.roiChampi)) pool = pool.filter((d) => !d.roiChampi);
    if (!pool.length) pool = poolBase.filter((d) => placesTotales(d) === 1); // dernière place : que du normal
    if (!pool.length) break; // (cas extrême zone 100 % grand + 1 place : on laisse la place vide)
    const pick = tirerCompagnon(pool, niveauMeneur, grandFacteur);
    groupe.push(pick, ...escorteDe(pick));
    libres -= placesTotales(pick);
  }
  // Tri stable melee d'abord, range à la fin (positionnement visuel du combat).
  groupe.sort((a, b) => (a.affix === "range" ? 1 : 0) - (b.affix === "range" ? 1 : 0));
  return groupe;
}


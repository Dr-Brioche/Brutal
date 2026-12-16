// Point d'entrée du jeu : assemble les briques et démarre la boucle.

import { lancerBoucle } from "./core/boucle.js";
import { clavier } from "./core/clavier.js";
import { chargerImage } from "./core/sprites.js";
import { RES, police } from "./core/texte.js"; // réglages centraux : résolution + polices
import { avancerLueurs } from "./core/lueur.js";
import { creerCamera, mettreAJourCamera } from "./core/camera.js";
import { creerHeros, mettreAJourHeros, dessinerHeros,
         construireSequenceMinage, dessinerHerosMinage } from "./entities/heros.js";
import { creerCarte, dessinerCarte, dessinerSeuils, piedsLibres, rectangleLibre, tuileSousLesPieds, revelerAutour, estVu, peindreMasqueBrouillard, TUILE } from "./world/carte.js";
import { prechargerBatiments, acteursBatiments } from "./world/batiments.js";
import { genererMine } from "./world/mine.js";
import { dessinerVeine } from "./world/veines.js";
import { CITY, ZONES } from "./data/zones.js";
import { tuileDef, estPorte } from "./data/tuiles.js";
import { ITEMS, itemDef, prixVente, RARETES, rareteAuMoins, distributionMinerais } from "./data/items.js";
import {
  creerInventaire, appliquerEquipement, armeEquipee, armureEquipee,
  ajouterObjet, rangerObjets, ajouterOr, vendreObjet, jeterObjet, etatInventaire, chargerInventaire,
  equiperNeuf, equiper, estEquipable,
} from "./systems/inventaire.js";
import { t, tr } from "./systems/langue.js";
import {
  creerMaitrise, etatMaitrise, chargerMaitrise,
} from "./systems/maitrise.js";
import { demanderConfirmation } from "./ui/confirmation.js";
import { installerIcones, icone, poserHtml } from "./ui/icones.js";
import { creerClochard, etatClochard, chargerClochard, demandeDuJour, enregistrerDon } from "./systems/clochard.js";
import { installerInventaire } from "./ui/inventaire.js";
import { definirSourceEquipement } from "./ui/infobulle.js";
import { installerDeck } from "./ui/deck.js";
import { installerTalents } from "./ui/talents.js";
import { appliquerTalents } from "./systems/talents.js";
import { installerButin } from "./ui/butin.js";
import { installerMenu } from "./ui/menu.js";
import { ecrireSlot, SLOT_AUTO } from "./systems/sauvegarde.js";
import { afficherMessage, flashCombat, fondu, alerteVie } from "./ui/effets.js";
import { lancerAureSoin, lancerTexteFlottant, majEffetsCarte, dessinerEffetsCarte }
  from "./ui/effets_carte.js";
import { ouvrirDialogue, dialogueActif, rafraichirChoix, fermerDialogue } from "./ui/dialogue.js";
import { creerRencontres, avancerRencontres } from "./systems/rencontres.js";
import { gagnerXp } from "./systems/progression.js";
import { demarrerCombat } from "./ui/combat.js";
import { ENNEMIS, tirerButin, composerGroupe, ennemiParId, filtrerNiveau } from "./data/ennemis.js";
import { fondCombat, prechargerFonds } from "./data/fonds.js";
import { musiqueCombat, prechargerMusiquesCombat } from "./data/musiques.js";
import { FANATIQUE, MARCHAND, FORGERON, COURTIER, COMMISSAIRE, BANQUIER, MAITRE_ARENE, GARDE, CLOCHARD,
         PNJ_TOUS } from "./data/pnj.js";
import { installerForge, ouvrirForge, forgeActive } from "./ui/forge.js";
import { installerHV, ouvrirHV, hvActive, phraseCourtier } from "./ui/hv.js";
import { creerMarche, tickMarche, etatMarche, chargerMarche, valeurReelle } from "./systems/marche.js";
import {
  BATIMENTS, creerBatiments, possede, etatBatiment,
  tickBatiments, etatBatiments, chargerBatiments, stockTotal,
} from "./systems/batiments.js";
import { installerBatiment, ouvrirBatiment } from "./ui/batiment.js";
import {
  creerTemps, tickTemps, phase, numeroJour, positionCycle, tempsAvantSoir,
  enFenetreInscription, DUREE_JOUR, etatTemps, chargerTemps,
} from "./systems/temps.js";
import {
  TICKET, FENETRE_ENTREE, creerEncheres, aTicket, acheterTicket, genererLots,
  lotDepot, resoudreHorsEcran, depotAcceptable, etatEncheres, chargerEncheres,
} from "./systems/encheres.js";
import { installerEncheres, ouvrirEncheres, enchereActive } from "./ui/encheres.js";
import { creerCoffre, etatCoffre, chargerCoffre } from "./systems/coffre.js";
import {
  CHANCE_FOU, VOL_FOU, CADEAU_FOU, ATTAQUE_RANCUNE, creerFou, fouDisponible, fouProposeMarche,
  prixFou, payerFou, tuerFou, etatFou, chargerFou,
} from "./systems/fou.js";
import { installerCoffre, coffreActif } from "./ui/coffre.js";
import { creerBanque, etatBanque, chargerBanque } from "./systems/banque.js";
import { installerBanque, banqueActif } from "./ui/banque.js";
import { installerTesteur, testeurActif } from "./ui/testeur.js"; // ⚠ TEST (à retirer avant export)
import { creerMort, etatMort, chargerMort, appliquerMort, tirerCachesEtage, ramasserCache } from "./systems/mort.js";
import { installerHorloge, dessinerHorloge, montrerHorloge } from "./ui/horloge.js";
import { installerParchemin, ouvrirParchemin } from "./ui/parchemin.js";
import {
  creerBibliotheque, decouvrir, etatBibliotheque, chargerBibliotheque,
} from "./systems/bibliotheque.js";
import { installerLivre, ouvrirLivre, livreActif } from "./ui/livre.js";
import {
  creerRunProfondeur, tirerChoix, appliquerLoot, etageSuivant,
  bonusCombatRun, runActif, resumeRun,
} from "./systems/profondeur.js";
import { minerauxParCoup, peutMiner, dureeCoup } from "./systems/minage.js";
import { installerChoixProfondeur, ouvrirChoixProfondeur } from "./ui/profondeur.js";
import { creerPnj, mettreAJourPnj, dessinerPnj, piedsPnj, regarderHeros, jouerAnimation,
         boitePnj, verifierPlacements } from "./entities/pnj.js";
import { jouerMusique, jouerMusiqueFichier, arreterMusique, jouerSonMinage, jouerSonMinerai,
         jouerSonOr, jouerVariante, installerClicUI, prechargerBruitages } from "./core/sons.js";
import { getPreference, setPreference } from "./systems/preferences.js";

const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

// Résolution LOGIQUE fixe, en 16:9. Tout le jeu se dessine dans ce rectangle, puis
// on l'AGRANDIT uniformément à l'écran et on le CENTRE : sur un écran qui n'est pas
// pile 16:9, des bandes noires apparaissent sur les côtés (body en flex + fond
// sombre). Avantage : JAMAIS de déformation, et le décor / les ennemis restent
// alignés sur le fond et le HUD (eux aussi 16:9).
// La VALEUR règle le CHAMP DE VISION en EXPLORATION : plus elle est grande, plus on
// voit de monde autour du héros (sprites un peu plus petits). Le COMBAT, lui, garde
// EXACTEMENT la même taille quelle que soit cette valeur (sa scène 640×360 remplit
// toujours le cadre) → on peut régler le zoom d'exploration sans toucher au combat.
const VUE = { l: 960, h: 540 };
// Suréchantillonnage : le canvas a une résolution interne RES× plus grande que le
// repère logique (VUE). Le monde reste dessiné en coordonnées 960×540, mais rendu
// à RES× → le TEXTE (anti-aliasé par le navigateur) devient net au lieu d'être
// agrandi en gros pixels. Les sprites gardent `imageSmoothingEnabled=false`
// (nearest-neighbor) : rendu final identique, juste calculé à RES×.
// RES est défini dans core/texte.js (réglages centraux police + résolution).
function ajusterEchelle() {
  canvas.width = VUE.l * RES;
  canvas.height = VUE.h * RES;
  // Plus grand rectangle 16:9 qui tient dans la fenêtre (limité par la largeur OU
  // la hauteur selon la forme de l'écran) ; le flex du body le centre tout seul.
  const zoneL = Math.min(innerWidth, innerHeight * 16 / 9);
  canvas.style.width = Math.round(zoneL) + "px";
  canvas.style.height = Math.round(zoneL * 9 / 16) + "px";
  ctx.imageSmoothingEnabled = false; // redimensionner le canvas réinitialise le contexte
}
window.addEventListener("resize", ajusterEchelle);

// Place le héros pour que ses PIEDS soient centrés sur une case (colonne, ligne).
function poserHeros(heros, colonne, ligne) {
  heros.x = colonne * TUILE - 16;
  heros.y = ligne * TUILE - 38;
}

// `donneesInitiales` : la sauvegarde choisie sur l'écran de démarrage
// (ou null pour une nouvelle partie).
const PLANCHE_HEROS_CARTE = "images/heros/nain.png";
const PLANCHE_HEROS_COURSE = "images/heros/nain-course.png";
const PLANCHE_HEROS_MINAGE = "images/heros/nain-minage.png";

export async function demarrerJeu(donneesInitiales = null) {
  ajusterEchelle(); // règle la taille du canvas + coupe le lissage
  installerIcones(); // remplit les <span data-icone="…"> de la page (cf. ui/icones.js)

  // On charge toutes les planches (items équipables + ennemis + PNJ), dédoublonnées
  const aPlanche = [...Object.values(ITEMS), ...ENNEMIS, ...PNJ_TOUS].filter((o) => o.planche);
  // + les SKINS DE CARTE des armures : depuis le 16/12 une armure peut changer
  // le nain qu'on voit en exploration (cf. appliquerEquipement). Ces planches-là
  // ne sont pas dans `planche` (qui est le corps de COMBAT), il faut les citer.
  const skinsCarte = Object.values(ITEMS)
    .flatMap((o) => [o.plancheCarte, o.plancheCourse]).filter(Boolean);
  // + les planches du héros NU. Elles sont listées à part et pas déduites de
  // l'armure portée : c'est sur elles qu'on retombe quand l'armure n'a pas de
  // skin de carte. Les citer ici garantit qu'elles sont chargées même si plus
  // aucune armure ne les référence un jour.
  const chemins = [...new Set([PLANCHE_HEROS_CARTE, PLANCHE_HEROS_COURSE, PLANCHE_HEROS_MINAGE,
                               ...skinsCarte, ...aPlanche.map((o) => o.planche)])];
  const images = await Promise.all(chemins.map(chargerImage));
  const planches = new Map(chemins.map((chemin, i) => [chemin, images[i]]));

  // La zone courante (on démarre dans la ville). `carte` et `rencontres`
  // changent à chaque passage de porte, d'où le `let`.
  let zoneActuelle = "city";   // id de zone pour les ASSETS (fonds + musique de combat)
  let zoneCourante = CITY;     // l'OBJET zone courant : statique (ZONES) OU mine générée
  let veines = [];             // veines minables de la mine courante (vide hors mine)
  let veineProche = null;      // veine à portée de minage (surbrillée en doré)
  let caches = [];             // caches de butin perdu ressurgies sur l'étage (vide hors mine)
  let cacheProche = null;      // cache à portée de ramassage (Action)
  let minage = null;           // minage en cours { veine, t, duree } : fige le héros
  const RAYON_VUE = 5;         // brouillard de guerre (mine) : rayon de découverte, en cases
  let fogCanvas = null, fogCtx = null; // masque basse résolution du brouillard (1 px = 1 case), réutilisé
  let carte = creerCarte(CITY);
  let rencontres = creerRencontres();
  prechargerFonds(zoneActuelle, zoneCourante);  // fonds de combat prêts en cache
  prechargerMusiquesCombat(zoneActuelle);       // musiques de combat prêtes en cache
  prechargerBatiments(zoneCourante);            // les grands dessins posés sur la carte
  if (CITY.musique) jouerMusique(CITY.musique); // ambiance ville dès le lancement
  const camera = creerCamera();
  const heros = creerHeros();
  // Les planches du nain NU : ce sont elles qu'on retrouve quand l'armure
  // portée n'a pas de skin de carte à elle (cf. appliquerEquipement).
  heros.plancheCarteBase = planches.get(PLANCHE_HEROS_CARTE);
  heros.plancheCourseBase = planches.get(PLANCHE_HEROS_COURSE);
  heros.plancheCarte = heros.plancheCarteBase;   // son dessin sur la carte
  heros.plancheCourse = heros.plancheCourseBase; // son cycle de course
  heros.plancheMinage = planches.get(PLANCHE_HEROS_MINAGE); // et son coup de pioche
  heros.x = carte.departX;
  heros.y = carte.departY;
  const inventaire = creerInventaire();
  // Le COFFRE de ville : grand rangement partagé et persistant (cf. systems/coffre.js).
  const coffre = creerCoffre();
  // La BANQUE : coffre-fort (rendement sûr) + investissements risqués (cf. systems/banque.js).
  const banque = creerBanque();
  // LE CLOCHARD : combien de fois on lui a donné, et quel jour (cf. systems/clochard.js).
  const clochard = creerClochard();
  // La MORT : mémoire persistante des CACHES de butin perdu (cf. systems/mort.js).
  // Chaque mort y dépose une cache ; elles peuvent resurgir dans les profondeurs.
  const mort = creerMort();
  // Le MARCHÉ (Hôtel des ventes) : prix vivants des ressources + annonces d'objets.
  // Son horloge n'avance qu'en JEU ACTIF (cf. le tick en tête de mettreAJour).
  const marche = creerMarche();
  // Les BÂTIMENTS à acheter (revenu passif à récolter) — cf. systems/batiments.js.
  const batiments = creerBatiments();
  // Le CYCLE JOUR/NUIT de la cité (1 h de jour + 30 min de nuit, en jeu actif).
  const temps = creerTemps();
  // La VENTE AUX ENCHÈRES du soir (ticket, dépôt, gains en attente).
  const encheres = creerEncheres();
  // LE FOU DU ROI : combien de fois on a mordu à son marché, et s'il est mort.
  const fou = creerFou();
  // Le LIVRE D'ARTISANAT : les recettes DÉCOUVERTES (parchemin lu ou objet forgé
  // par hasard). S'alimente tout seul ; consultable à la touche L.
  const bibliotheque = creerBibliotheque();
  // Le RUN de profondeur : buffs accumulés pendant une descente en mine (null hors
  // mine). Créé à l'entrée, jeté à la sortie/mort. Non sauvegardé (comme la mine).
  let runProfondeur = null;
  // La bulle d'info lit l'équipement courant pour colorer les pièces d'un set.
  definirSourceEquipement(() => inventaire.slots);
  inventaire.slots.armure = "tenue-de-voyageur"; // habits de base (corps)
  inventaire.slots.outil = "vieille-pioche";      // la pioche du débutant : lente, sans bonus,
                                                 // et limitée au commun + uncommon (cf. systems/minage.js)
  // On démarre VRAIMENT sans arme (sac vide) : il faut looter/forger sa 1re arme.
  // En attendant, le deck de base (Tap + Brace) sert de filet (cf. cartesDeBase).
  appliquerEquipement(heros, inventaire, planches);
  appliquerTalents(heros); // vie max / vitesse selon les talents (aucun au départ)
  const maitrise = creerMaitrise();

  // Apprendre une recette (parchemin lu ou objet forgé par hasard) : on l'ajoute
  // au livre et, si c'est une VRAIE nouveauté, on prévient le joueur.
  function apprendreRecette(resultatId) {
    if (decouvrir(bibliotheque, resultatId)) {
      const nom = itemDef(resultatId)?.nom ?? resultatId;
      afficherMessage(t("craft.recetteApprise", { nom }));
    }
  }

  let enPause = false;
  let enTransition = false;
  let combatEnCours = null;        // non-null = on est en combat
  let menuPauseOuvert = false;     // le menu pause (Échap) est-il ouvert ?

  // Luc l'hérétique : IMMOBILE, garé JUSTE SOUS la porte de sortie (colonne 42,
  // rangée 15) pour ne plus gêner les déplacements de test. (Avant, il arpentait la
  // rangée 13 et bloquait le chemin vers le marchand/la mine.) Stationnaire =
  // xMin = xMax = x (comme le marchand). Sprite 104×88 → offset −36 pour le centrer.
  // Il FLÂNE au hasard (option `errance`), maintenant que sa planche a un cycle
  // de marche dans les QUATRE directions. Le rectangle (colonnes 38-42, rangées
  // 14-17) le garde À PORTÉE DE LA SORTIE — qui est juste au-dessus, en (42,13)
  // — sans jamais qu'il monte dessus ni qu'il bouche le passage. Les marchands
  // sont rangée 11 : aucun risque de se marcher dessus.
  // Décalages du sprite 72×64 : −20 pour le centrer sur la colonne
  // (colonne × TUILE + 16 − caseL/2), −49 pour poser ses pieds sur la même
  // ligne de contact que les autres PNJ.
  const fanatique = creerPnj({
    modele: FANATIQUE,
    zone: "haute-ville",
    planche: planches.get(FANATIQUE.planche),
    x: 11 * TUILE - 20,
    y: 17 * TUILE - 49,
    xMin: 11 * TUILE - 20,
    xMax: 11 * TUILE - 20,
    errance: {
      // LE PARVIS DU TEMPLE, en Haute Ville. ⚠ SA RANGÉE LA PLUS HAUTE EST 16,
      // pas 15 : sa boîte de pieds déborde d'une dizaine de pixels sur la
      // rangée du dessus, et en 15 elle mordait sur le socle du temple — il
      // serait resté coincé dès la création (le piège déjà payé avec le garde).
      xMin: 5 * TUILE - 20, xMax: 17 * TUILE - 20,
      yMin: 16 * TUILE - 49, yMax: 19 * TUILE - 49,
      // Sa HALTE : il revient se planter au pied des marches et contemple le
      // temple — un fanatique qui guette sa porte.
      halte: { x: 11 * TUILE - 20, y: 16 * TUILE - 49, chance: 0.22, pause: [4, 9] },
    },
  });
  // Le terrain est-il praticable pour CE PNJ en (x, y) ? Murs + obstacles de la
  // ville, testés sur sa BOÎTE DES PIEDS (la même que celle qui le rend
  // solide). Lui-même est exclu de la liste, sinon il se bloquerait partout.
  // Sans ce test, son rectangle de flânerie devrait éviter la fontaine, le
  // coffre et les panneaux à la main — et il les traverserait quand même.
  //
  // Un seul test pour TOUS les flâneurs : il était écrit pour le moine, le jour
  // où il était le seul à bouger. Les gardes de porte patrouillent aussi.
  const terrainLibrePour = (pnj) => (x, y) => {
    const s = pnj.modele.sprite;
    const bx = x + s.caseL / 2 - 16, by = y + s.caseH - 16;  // cf. boitePnj
    const chevauche = (o) =>
      bx < o.x + o.w && bx + 32 > o.x && by < o.y + o.h && by + 18 > o.y;
    // LE HÉROS d'abord : s'il bouche le passage, le PNJ ATTEND qu'on dégage
    // au lieu de faire demi-tour. C'est ce qui le rend vivant plutôt que fuyant.
    if (chevauche({ x: heros.x + 16, y: heros.y + 46, w: 32, h: 16 })) return "attendre";
    if (!rectangleLibre(carte, bx, by, 32, 18)) return false;
    return !obstaclesVille(pnj).some(chevauche);
  };
  // ----- CHAQUE MARCHAND DEVANT SA BOUTIQUE (15/12/2026) --------------------
  // Avant, les sept PNJ de la cité s'alignaient sur la rangée 17 au milieu de
  // la place, sans rapport avec les bâtiments dessinés derrière eux. Chacun se
  // tient désormais DEVANT LE SIÈGE DE SON MÉTIER — c'est ce qui transforme
  // une rangée de bonshommes en une ville où l'on sait où aller.
  //
  // Renaud (marchand de TEST) tient le MAGASIN GÉNÉRAL, en bas de la Grand-Rue.
  // Sprite 104×88 → offsets pour le centrer sur la tuile (−36) et poser ses
  // pieds à la bonne hauteur (−72).
  const marchand = creerPnj({
    modele: MARCHAND,
    planche: planches.get(MARCHAND.planche),
    x: 17 * TUILE - 36,
    y: 30 * TUILE - 72,
    xMin: 17 * TUILE - 36,
    xMax: 17 * TUILE - 36,
  });
  // Ferran le forgeron, STATIONNAIRE (rangée 11, à droite du marchand). Lui parler
  // ouvre la FORGE (nouvel arc de gameplay). Même sprite/offsets que le marchand.
  // Ferran le forgeron. DESCENDU en rangée 19 (il était en 11, colonne 32) :
  // il y était collé au banquier, à une case de lui, et les deux se
  // chevauchaient à l'écran. La colonne 24 le met aussi À L'ÉCART DE LA ZONE OÙ
  // FLÂNE LE MOINE (colonnes 30 à 42) : un PNJ fixe planté au milieu de son
  // rectangle de promenade le ferait buter dessus sans arrêt.
  // Ferran a DÉMÉNAGÉ dans le QUARTIER DES FORGES (porte ouest de la Grand-Rue),
  // au milieu de sa cour — entre l'enclume et le feu, là où un forgeron se
  // tient. C'est la première fois qu'un PNJ vit ailleurs que dans le quartier
  // d'arrivée : d'où le champ `zone`.
  const forgeron = creerPnj({
    modele: FORGERON,
    zone: "forges",
    x: 16 * TUILE - 36,
    y: 28 * TUILE - 72,
    xMin: 16 * TUILE - 36,
    xMax: 16 * TUILE - 36,
    planche: planches.get(FORGERON.planche),
  });
  // Baldrik le courtier garde le PIED DES MARCHES de l'HÔTEL DES VENTES, en
  // Haute Ville : sans le titre de citoyen, il ne vous laisse pas monter. Il est
  // donc planté là où l'on monte — pas sur une place au hasard.
  const courtier = creerPnj({
    modele: COURTIER,
    zone: "haute-ville",
    planche: planches.get(COURTIER.planche),
    x: 8 * TUILE - 36,
    y: 35 * TUILE - 72,
    xMin: 8 * TUILE - 36,
    xMax: 8 * TUILE - 36,
  });
  // Magnar le commissaire-priseur est DERRIÈRE SON PUPITRE, sur l'estrade de
  // l'hôtel des ventes. C'est pour lui que le dessin a trois couches : le
  // pupitre se trie ENTRE lui et nous (cf. data/batiments.js). On monte par
  // l'escalier central et on lui parle par-dessus le pupitre.
  // ⚠ SA RANGÉE EST PRISE EN ÉTAU, et 29 est la seule qui marche :
  //   — au-dessus de la base du pupitre (rangée 30,8 : estrade posée en 34,
  //     pupitre à 335 px du haut de l'image), sinon il passerait DEVANT ;
  //   — assez bas pour qu'on l'atteigne depuis le haut de l'escalier (rangée
  //     31). C'est ce besoin-là qui a fait passer la portée de parole
  //     verticale de 40 à 52 px (cf. entities/pnj.js) : une case d'écart en
  //     fait 49, et il était donc injoignable sans se coller à lui — c'est-à-
  //     dire sans passer derrière le pupitre avec lui.
  const commissaire = creerPnj({
    modele: COMMISSAIRE,
    zone: "haute-ville",
    planche: planches.get(COMMISSAIRE.planche),
    x: 8 * TUILE - 36,
    y: 30 * TUILE - 72,
    xMin: 8 * TUILE - 36,
    xMax: 8 * TUILE - 36,
  });
  // Grimbrück le banquier, devant le perron de la BANQUE (Haute Ville).
  const banquier = creerPnj({
    modele: BANQUIER,
    zone: "haute-ville",
    planche: planches.get(BANQUIER.planche),
    x: 26 * TUILE - 36,
    y: 43 * TUILE - 72,
    xMin: 26 * TUILE - 36,
    xMax: 26 * TUILE - 36,
  });
  // ⚠ Maître d'arène (PNJ de TEST) : sur le PARVIS DE LA PORTE DE L'ARÈNE, aux
  // Bas-Fonds. Lui parler ouvre le SIMULATEUR DE COMBAT.
  const maitreArene = creerPnj({
    modele: MAITRE_ARENE,
    zone: "bas-fonds",
    planche: planches.get(MAITRE_ARENE.planche),
    x: 21 * TUILE - 36,
    y: 14 * TUILE - 72,
    xMin: 21 * TUILE - 36,
    xMax: 21 * TUILE - 36,
  });
  // ----- LES GARDES DES PORTES ---------------------------------------------
  // RÈGLE : TOUTE PORTE DE QUARTIER A **UN** FACTIONNAIRE, planté à côté de son
  // passage, et il TOURNE LE DOS À LA PORTE. Une porte déserte fait décor ; un
  // garde planté dessus fait une ville qui se surveille. C'est une règle
  // systématique : toute porte ajoutée plus tard reçoit le sien au même moment,
  // avec ce même helper.
  //
  // ⚠ UN SEUL, PAS DEUX (ramené de deux à un le 15/12, décision de Brioche).
  // Les portes de quartier sont des portes de service, pas des monuments : une
  // paire de factionnaires sur chacune des sept, ça faisait quatorze soldats
  // pour une cité de huit habitants, et la garde d'honneur ne voulait plus rien
  // dire nulle part. **La seule porte à escorte est la PORTE ROYALE**, et ses
  // QUATRE gardes en disent alors quelque chose (voir plus bas).
  //
  // De quel côté ? Toujours le MÊME, pour que l'œil s'y habitue : à GAUCHE d'un
  // passage vertical, AU-DESSUS d'un passage horizontal.
  //
  // ⚠ LE DOS À LA PORTE, PAS LE NEZ DESSUS (corrigé le 15/12, décision de
  // Brioche). Ils la regardaient : un factionnaire qui contemple le mur qu'il
  // garde, pendant qu'on lui passe derrière, ne garde rien. Une sentinelle
  // tourne le dos à ce qu'elle protège et surveille CE QUI ARRIVE. Le sens
  // n'est donc pas à choisir porte par porte — il se DÉDUIT du bord de carte
  // vers lequel la porte mène, et c'est la table ci-dessous qui le fait, pour
  // qu'on ne puisse plus se tromper.
  //
  // Le `y` suit la formule commune à TOUS les PNJ (`ligne * TUILE - 72`). Elle
  // a longtemps posé problème — la boîte de blocage d'un garde posé en rangée N
  // mordait de 2 px sur la rangée N-1, et le héros qui longeait celle-ci se
  // retrouvait bloqué net sans rien voir qui le gêne. Le helper a d'abord
  // bricolé un `- 62` pour s'en sortir ; la vraie cause était dans `boitePnj`
  // (cf. jeu/entities/pnj.js) et elle y est corrigée, pour tous les PNJ d'un
  // coup. D'où le retour à la formule commune ici.
  // Vers où mène la porte → de quel côté regarde son garde (l'opposé).
  const DOS_A_LA_PORTE = { nord: "bas", sud: "haut", est: "gauche", ouest: "droite" };
  const gardeDePorte = (zone, colonne, ligne, sortie) => creerPnj({
    modele: GARDE, zone,
    planche: planches.get(GARDE.planche),
    x: colonne * TUILE - 36,
    y: ligne * TUILE - 72,
    xMin: colonne * TUILE - 36,
    xMax: colonne * TUILE - 36,
    regardRepos: DOS_A_LA_PORTE[sortie],
  });

  // PORTE EST DE LA GRAND-RUE (vers les souterrains), vue de PROFIL : son
  // passage est HORIZONTAL (colonne 49, rangées 14-15), donc son garde se tient
  // AU-DESSUS, une colonne en retrait pour ne pas se faire recouvrir par la
  // maçonnerie dessinée, de profil vers l'ouest : la porte est dans son dos, il
  // surveille l'avenue.
  const gardePorteEst = gardeDePorte("city", 48, 13, "est");
  // PORTE OUEST DE LA GRAND-RUE (vers les Forges) : elle était au bord SUD, et
  // elle a changé de côté le 16/12 pour que la cité forme un CARRÉ. Vue de
  // PROFIL, passage HORIZONTAL (colonne 3, rangées 19-20) : garde au-dessus,
  // de profil vers l'est — la porte est dans son dos.
  const gardePorteOuest = gardeDePorte("city", 4, 18, "ouest");
  // PORTE NORD DE LA GRAND-RUE (vers la Haute Ville), vue de FACE : passage
  // VERTICAL (colonnes 30-32, rangée 5), garde à gauche.
  const gardePorteHV = gardeDePorte("city", 29, 6, "nord");
  // LES PORTES DES TROIS AUTRES QUARTIERS, une par bord mitoyen.
  const gardeForgeEst   = gardeDePorte("forges", 36, 18, "est");
  const gardeHauteVille = gardeDePorte("haute-ville", 40, 42, "sud");
  const gardeHVOuest    = gardeDePorte("haute-ville", 4, 40, "ouest");
  const gardeBasFonds   = gardeDePorte("bas-fonds", 22, 30, "sud");
  const gardeBFEst      = gardeDePorte("bas-fonds", 40, 30, "est");
  // LA PORTE ROYALE, en Haute Ville : LA SEULE À ESCORTE. Quatre gardes en
  // ligne sur son parvis, posés SYMÉTRIQUEMENT de part et d'autre de son arche.
  // C'est ce qui dit d'un coup d'œil que la citadelle n'est pas une porte de
  // quartier de plus. Elle ne s'ouvre pas — raison de plus pour qu'on voie
  // qu'elle est tenue.
  // ⚠ L'AXE DU DESSIN EST LE MILIEU D'UNE COLONNE, PAS LA LIGNE ENTRE DEUX.
  // Le dessin fait 416 px à partir de la colonne 25 : son centre tombe en
  // x = 1008, et le centre d'une colonne vaut colonne × 32 + 16 — donc la
  // colonne 31 pile (la même que celle de la statue, en face). Posés
  // « symétriquement autour de 31,5 », les quatre gardes penchaient d'une
  // demi-case vers la droite, ce qui se voyait. 27/29/33/35 les centre
  // exactement, et laisse libres les colonnes 30-32 : le bras nord du
  // carrefour passe entre eux pour monter à l'arche.
  const gardesRoyaux = [27, 29, 33, 35].map(
    (colonne) => gardeDePorte("haute-ville", colonne, 14, "nord"));

  // PORTE NORD DES FORGES (vers les BAS-FONDS, qui sont juste au-dessus) : vue
  // de FACE, passage VERTICAL (colonnes 12-14, rangée 4). Garde à gauche, dos
  // à elle.
  const gardeForgeNord = gardeDePorte("forges", 11, 5, "nord");

  // LA GARNISON DU POSTE DE GARDE DES FORGES, au pied de sa tour, sur
  // l'esplanade de l'avenue. Rien à voir avec les factionnaires de la porte
  // ci-dessus : ceux-là tiennent leur caserne. Deux plantés de part et d'autre
  // de l'esplanade, un troisième qui FAIT LES CENT PAS entre eux — c'est lui
  // qui rend le coin vivant : deux factionnaires immobiles font un décor, un
  // qui marche fait une garnison. (Son cycle de marche est branché dans `anims`
  // du modèle GARDE, cf. jeu/data/pnj.js.)
  const gardeForgePorte = creerPnj({
    modele: GARDE, zone: "forges",
    planche: planches.get(GARDE.planche),
    x: 34 * TUILE - 36, y: 20 * TUILE - 72,
    xMin: 34 * TUILE - 36, xMax: 34 * TUILE - 36,
  });
  const gardeForgeTour = creerPnj({
    modele: GARDE, zone: "forges",
    planche: planches.get(GARDE.planche),
    x: 24 * TUILE - 36, y: 20 * TUILE - 72,
    xMin: 24 * TUILE - 36, xMax: 24 * TUILE - 36,
  });
  const gardeForgeRonde = creerPnj({
    modele: GARDE, zone: "forges",
    planche: planches.get(GARDE.planche),
    x: 29 * TUILE - 36, y: 20 * TUILE - 72,
    xMin: 29 * TUILE - 36, xMax: 29 * TUILE - 36,
    errance: {
      // L'esplanade entre la guilde et la tour : large, dégagée, et elle laisse
      // de la marge autour des deux gardes plantés (colonnes 30 et 37) — un
      // flâneur qui démarre dans le corps d'un autre PNJ reste coincé, c'est le
      // piège payé avec le moine en décembre.
      xMin: 27 * TUILE - 36, xMax: 31 * TUILE - 36,
      yMin: 20 * TUILE - 72, yMax: 20 * TUILE - 72,
      // Sa HALTE : il revient se planter face à la porte et la surveille.
      halte: { x: 29 * TUILE - 36, y: 20 * TUILE - 72, chance: 0.25, pause: [3, 8] },
    },
  });

  // LE CLOCHARD, assis dans le coin NORD-OUEST, le dos au mur du haut, face à la
  // place. ⚠ Deux exceptions à la règle des PNJ, toutes deux voulues : il ne
  // pivote JAMAIS vers le héros (`regardFixe` sur son modèle — un bonhomme assis
  // en tailleur ne fait pas volte-face), et il regarde VERS LE BAS. De profil,
  // jambes tendues sur le côté et rien sous lui, il avait l'air de flotter.
  // ⚠ IL A GLISSÉ DE TROIS CASES LE 16/12 : son coin nord-ouest est devenu la
  // PORTE DES FORGES, et il se serait retrouvé assis dans la maçonnerie. Le
  // voilà au pied de cette porte — c'est d'ailleurs la place d'un mendiant.
  const clochardPnj = creerPnj({
    modele: CLOCHARD,
    planche: planches.get(CLOCHARD.planche),
    x: 5 * TUILE - 36,
    y: 16 * TUILE - 72,
    xMin: 5 * TUILE - 36,
    xMax: 5 * TUILE - 36,
  });

  // TOUS LES PNJ DE LA VILLE, en une liste. Elle sert aux quatre traitements
  // qui doivent TOUS les voir : la mise à jour, le dessin, les obstacles et le
  // préchargement (celui-là via PNJ_TOUS, dans data/pnj.js). Avant, chacun de
  // ces endroits les citait un par un — et en oubliait. C'est comme ça que le
  // maître d'arène est devenu invisible le 09/12. Un PNJ ajouté ici est vu
  // partout. Ce qui reste nominatif, et doit le rester, c'est ce qui dépend du
  // PNJ : l'invite « parler » et l'aiguillage d'Action.
  // LES GARDES, à part : ils sortent tous du même moule et ils répondent tous
  // par `parlerAuGarde`. Les lister ici évite d'avoir à ajouter une ligne
  // nominative dans l'aiguillage de la touche Action à chaque porte ouverte.
  const gardes = [gardePorteEst, gardePorteOuest, gardePorteHV,
                  gardeForgeNord, gardeForgeEst,
                  gardeHauteVille, gardeHVOuest, gardeBasFonds, gardeBFEst,
                  ...gardesRoyaux,
                  gardeForgePorte, gardeForgeTour, gardeForgeRonde];
  const pnjsVille = [fanatique, marchand, forgeron, courtier, commissaire,
                     banquier, maitreArene, clochardPnj, ...gardes];
  // LA VILLE EST DÉCOUPÉE EN QUARTIERS, reliés par des portes. Chaque PNJ dit
  // dans lequel il vit (`zone`, cf. entities/pnj.js) : il n'est mis à jour,
  // dessiné et abordable que là. Tout le reste du code parle de `pnjsIci()`,
  // jamais de `pnjsVille` — c'est ce qui évite qu'un garde de la Haute Ville
  // bloque le passage dans la Grand-Rue, invisible.
  const pnjsIci = () => pnjsVille.filter((p) => p.zone === zoneActuelle);
  // Est-on dans un quartier de la ville (par opposition aux souterrains et aux
  // mines) ? C'est la zone qui le déclare (`ville: true` dans data/zones.js).
  const enVille = () => zoneCourante?.ville === true;
  // Deux PNJ plantés au même endroit, et celui qui erre reste coincé dedans :
  // le contrôle le crie en console au lieu de laisser chercher (cf. pnj.js).
  verifierPlacements(pnjsVille);

  // FONTAINE (build de TEST) : près de la porte de sortie. On lui parle
  // pour gagner 1 niveau d'un coup → tester l'arbre de talents sans farmer.
  const fontaine = {
    cx: 36 * TUILE + TUILE / 2, // centre x (monde)
    solY: 21 * TUILE,           // base/pieds (profondeur + dessin)
    proche: false,
    t: 0,
  };

  // LE COFFRE DE VILLE : objet fixe posé sur le dallage (col 22, rangée 14 —
  // zone dégagée). On marche dessus et on ouvre avec Action (Space) / clic. Son
  // contenu est PERSISTANT (sauvegarde). Cf. systems/coffre.js + ui/coffre.js.
  const coffreObjet = {
    cx: 39 * TUILE + TUILE / 2,
    solY: 21 * TUILE + 8,
    proche: false,
    t: 0,
  };

  // LES DEUX COMMERCES À VENDRE, chacun devant SON bâtiment (15/12/2026).
  // Avant, ils étaient deux cabanes de 2×2 cases dessinées à la main au milieu
  // de la place de la Grand-Rue, en attendant « le vrai visuel ». Le vrai
  // visuel existe : la SCIERIE est l'entrepôt du quartier des Forges (le bois
  // se stocke là où on le travaille) et la TANNERIE est l'atelier des
  // Bas-Fonds (un métier qui pue ne s'installe pas chez les notables).
  //
  // Ce qu'on lit ([Space]) pour acheter puis pour récolter le revenu, c'est le
  // PANNEAU planté devant. Chacun dit maintenant dans quel QUARTIER il vit —
  // comme les PNJ — parce qu'ils ne sont plus tous les deux dans le même.
  const panneauScierie = {
    zone: "forges", bat: "scierie", label: "SAWMILL",
    cx: 29 * TUILE + 16,        // centré sous la façade de l'entrepôt
    solY: 32 * TUILE + 14,      // pieds du poteau (profondeur + dessin)
    proche: false,
    t: 0,                       // anime la pastille « or à récolter »
  };
  const panneauTannerie = {
    zone: "bas-fonds", bat: "tannerie", label: "TANNERY",
    cx: 36 * TUILE + 16, solY: 14 * TUILE + 14, proche: false, t: 0,
  };
  const panneaux = [panneauScierie, panneauTannerie];
  const panneauxIci = () => panneaux.filter((p) => p.zone === zoneActuelle);

  // Obstacles PLEINS de la ville : on ne traverse pas les PNJ ni la fontaine.
  // Chaque boîte est au niveau des PIEDS (on peut donc chevaucher les têtes en
  // s'approchant ; la profondeur d'affichage gère qui passe devant). Recalculée
  // à chaque frame (le fanatique se déplace). Vide hors de la ville.
  // `sauf` : un PNJ à NE PAS inclure — quand on teste si LUI peut avancer, sa
  // propre boîte le bloquerait évidemment partout.
  function obstaclesVille(sauf = null) {
    if (!enVille()) return [];
    // Les PNJ du quartier où l'on se trouve, toujours. Le mobilier fixe
    // (fontaine, coffre, panneaux) n'existe que dans le quartier d'arrivée.
    const boites = pnjsIci().filter((p) => p !== sauf).map(boitePnj);
    // Le panneau d'un commerce à vendre : petit poteau planté au sol, on ne le
    // traverse pas. Il suit son quartier, pas celui d'arrivée.
    const poteaux = panneauxIci().map((p) => (
      { x: p.cx - 12, y: p.solY - 8, w: 24, h: 10 }));
    if (zoneActuelle !== "city") return [...boites, ...poteaux];
    return [
      ...boites,
      ...poteaux,
      { x: fontaine.cx - 20, y: fontaine.solY - 16, w: 40, h: 22 },
      // Le coffre : caisse solide au sol, on ne la traverse pas.
      { x: coffreObjet.cx - 18, y: coffreObjet.solY - 18, w: 36, h: 20 },
    ];
  }
  function dessinerFontaine(ctx, f) {
    const cx = f.cx, by = f.solY;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)"; // ombre
    ctx.beginPath(); ctx.ellipse(cx, by, 27, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5c544a";              // bassin (pierre, dessous)
    ctx.beginPath(); ctx.ellipse(cx, by - 5, 25, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#857b6b";              // rebord
    ctx.beginPath(); ctx.ellipse(cx, by - 8, 25, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#356394";              // eau
    ctx.beginPath(); ctx.ellipse(cx, by - 9, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(150, 200, 240, 0.55)"; // reflets qui tournent
    for (let i = 0; i < 3; i++) {
      const a = f.t * 1.6 + i * 2.1;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 11, by - 9 + Math.sin(a) * 4, 3, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#7d7464";              // pilier central
    ctx.fillRect(cx - 4, by - 28, 8, 20);
    ctx.fillStyle = "#a89d88";
    ctx.beginPath(); ctx.ellipse(cx, by - 28, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(160, 205, 245, 0.85)"; // jets : gouttes qui jaillissent
    for (let i = 0; i < 7; i++) {
      const p = (f.t * 1.3 + i / 7) % 1;
      const ang = (i / 7) * Math.PI * 2;
      const dxj = Math.cos(ang) * (3 + p * 13);
      const yj = by - 30 - Math.sin(p * Math.PI) * 15;
      ctx.fillRect(Math.round(cx + dxj) - 1, Math.round(yj), 2, 3);
    }
  }

  // LE COFFRE DE VILLE : une caisse de bois cerclée de fer, avec un cadenas doré.
  // Un léger halo doré pulse quand le héros est à portée (invite « Open »).
  function dessinerCoffre(ctx, c) {
    const cx = c.cx, by = c.solY;
    const L = 36, H = 22;           // largeur / hauteur du corps
    const x = cx - L / 2, yBas = by, yHaut = by - H;
    // Ombre au sol.
    ctx.fillStyle = "rgba(0, 0, 0, 0.30)";
    ctx.beginPath(); ctx.ellipse(cx, by + 1, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Halo doré à portée (pulsé).
    if (c.proche) {
      const p = 0.35 + 0.2 * Math.sin(c.t * 4);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 207, 87, ${p})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, yHaut - 9, L + 6, H + 12);
      ctx.restore();
    }
    // Corps (bois) + couvercle bombé.
    ctx.fillStyle = "#6b4522"; ctx.fillRect(x, yHaut, L, H);          // corps
    ctx.fillStyle = "#5a3a1d"; ctx.fillRect(x, yBas - 6, L, 6);       // ombre du bas
    ctx.fillStyle = "#7d5329";                                       // couvercle
    ctx.beginPath();
    ctx.moveTo(x, yHaut);
    ctx.quadraticCurveTo(cx, yHaut - 12, x + L, yHaut);
    ctx.lineTo(x + L, yHaut + 2); ctx.lineTo(x, yHaut + 2); ctx.closePath(); ctx.fill();
    // Cerclages de fer (verticaux) + bande du couvercle.
    ctx.fillStyle = "#3a352f";
    ctx.fillRect(x + 6, yHaut - 6, 4, H + 6);
    ctx.fillRect(x + L - 10, yHaut - 6, 4, H + 6);
    ctx.fillRect(x, yHaut + 1, L, 3);
    // Cadenas doré au centre.
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(cx - 4, yHaut + 5, 8, 8);
    ctx.strokeStyle = "#8a6a24"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, yHaut + 5, 3, Math.PI, 0); ctx.stroke();
  }

  // Le PANNEAU devant la scierie : écriteau sur poteau. Avant l'achat il affiche
  // « FOR SALE » ; après, « SAWMILL » + une pastille dorée qui pulse quand la
  // trésorerie a de l'or à récolter (rouge clignotant si elle est PLEINE :
  // production à l'arrêt — viens vider la caisse !).
  function dessinerPanneauBatiment(ctx, p, batId, label) {
    const cx = p.cx, by = p.solY;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";      // ombre au sol
    ctx.beginPath(); ctx.ellipse(cx, by, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5a4126";                  // poteau
    ctx.fillRect(cx - 2, by - 26, 4, 26);
    ctx.fillStyle = "#6d4f2c";                  // écriteau
    ctx.fillRect(cx - 25, by - 44, 50, 20);
    ctx.strokeStyle = "#3a2818"; ctx.lineWidth = 2;
    ctx.strokeRect(cx - 25, by - 44, 50, 20);
    ctx.save();
    ctx.font = police(9);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (!possede(batiments, batId)) {
      ctx.fillStyle = "#ffe9b0";
      ctx.fillText("FOR SALE", cx, by - 34);
    } else {
      ctx.fillStyle = "#e8d9b0";
      ctx.fillText(label, cx, by - 34);
      const b = etatBatiment(batiments, batId);
      const plein = b && b.tresorerie >= BATIMENTS[batId].tresorerieMax;
      if (b && (b.tresorerie > 0 || stockTotal(b) > 0)) {
        // Pastille au-dessus du panneau : or à récolter (dorée) / caisse pleine (rouge).
        const pulse = 0.6 + 0.4 * Math.sin(p.t * (plein ? 9 : 4));
        ctx.fillStyle = plein ? `rgba(255, 90, 70, ${pulse})` : `rgba(255, 207, 87, ${pulse})`;
        ctx.beginPath(); ctx.arc(cx + 20, by - 48, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  const invite = document.getElementById("invite");
  const hudInfo = document.getElementById("hud-info");
  const hudEtage = document.getElementById("hud-etage");
  const veineLabel = document.getElementById("veine-label");

  // Parler au fanatique : un petit laïus, puis un choix (se faire soigner ou partir).
  // Posé par le choix « se faire soigner », consommé à la fermeture du dialogue.
  let soinDemande = false;
  function parlerAuFanatique() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(fanatique, heros); // il se tourne vers le héros PENDANT qu'on lui parle
    enPause = true;
    invite.hidden = true;
    ouvrirDialogue({
      nom: t("pnj.fanatic.nom"),
      texte: [t("pnj.fanatic.t1"), t("pnj.fanatic.t2")],
      choix: [
        {
          texte: t("pnj.fanatic.soin"),
          // On ne soigne PAS tout de suite : le dialogue est encore ouvert et le
          // monde figé, l'animation ne se verrait pas. On note l'intention, et
          // c'est la fermeture du dialogue (plus bas) qui joue la scène.
          action: () => { soinDemande = true; },
        },
        {
          texte: t("pnj.fanatic.refus"),
          action: () => afficherMessage(t("pnj.fanatic.refusMsg")),
        },
      ],
    }, () => {
      enPause = false;
      if (!soinDemande) return;
      soinDemande = false;
      // 1. Le moine bénit. Il se fige le temps de l'animation (mettreAJourPnj
      //    tient les animations jouées à la demande comme les passives).
      jouerAnimation(fanatique, "soin");
      // 2. Le soin part au PLUS LARGE DU GESTE (1,4 s : l'animation dure 3,4 s et
      //    les bras sont écartés entre 1,2 et 2,0 s), pas à la première image.
      //    C'est ce décalage qui fait croire que c'est LUI qui soigne.
      setTimeout(() => {
        if (combatEnCours) return;            // parti au combat entre-temps
        heros.pv = heros.pvMax;
        lancerAureSoin(heros.x + 32, heros.y + 44);
        lancerTexteFlottant(heros.x + 32, heros.y + 18, t("pnj.fanatic.soinFlottant"));
        jouerVariante("sortilege");
        afficherMessage(t("pnj.fanatic.soinMsg"));
      }, 1400);
    });
  }

  // Parler à Ferran le forgeron : mot de bienvenue, puis on peut ouvrir la FORGE
  // (espace plein écran). L'atelier lui-même est encore un placeholder.
  function parlerAuForgeron() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(forgeron, heros); // il se tourne vers le héros PENDANT qu'on lui parle
    enPause = true;
    invite.hidden = true;
    ouvrirDialogue({
      nom: t("pnj.ferran.nom"),
      texte: [t("pnj.ferran.t1"), t("pnj.ferran.t2")],
      choix: [
        { texte: t("pnj.ferran.forger"), action: () => ouvrirForge(inventaire, heros, () => { enPause = false; }, { surDecouverte: apprendreRecette, bibliotheque }) },
        { texte: t("pnj.ferran.plusTard"), action: () => {} },
      ],
    }, () => { if (!forgeActive()) enPause = false; });
  }

  // Parler à la fontaine (build de TEST) : monter d'un niveau d'un coup pour
  // essayer l'arbre de talents sans devoir farmer des combats.
  // Parler à Baldrik le courtier : mot d'accueil, puis on ouvre l'HÔTEL DES
  // VENTES (l'écran du pilier économie). S'il y a un événement de marché en
  // cours, son accueil GLISSE L'INDICE (cf. phraseCourtier dans ui/hv.js).
  function parlerAuCourtier() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(courtier, heros); // il se tourne vers le héros PENDANT qu'on lui parle
    enPause = true;
    invite.hidden = true;
    // Sans le titre de CITOYEN, le courtier refuse l'accès à l'Hôtel des ventes.
    if (!heros.citoyen) {
      ouvrirDialogue({
        nom: t("pnj.baldrik.nom"),
        texte: [t("pnj.baldrik.refus1"), t("pnj.baldrik.refus2")],
        choix: [{ texte: t("pnj.baldrik.partir"), action: () => {} }],
      }, () => { enPause = false; });
      return;
    }
    ouvrirDialogue({
      nom: t("pnj.baldrik.nom"),
      texte: phraseCourtier(marche),
      choix: [
        { texte: t("pnj.baldrik.trade"), action: () => ouvrirHV(inventaire, marche, () => { enPause = false; }) },
        { texte: t("pnj.baldrik.later"), action: () => {} },
      ],
    }, () => { if (!hvActive()) enPause = false; });
  }

  function parlerALaFontaine() {
    if (dialogueActif() || combatEnCours || enPause) return;
    enPause = true;
    invite.hidden = true;
    ouvrirDialogue({
      nom: t("pnj.fontaine.nom"),
      texte: [t("pnj.fontaine.t1"), t("pnj.fontaine.t2")],
      choix: [
        {
          texte: t("pnj.fontaine.boire"),
          action: () => {
            heros.niveau += 1;
            heros.pointsTalent += 1;
            afficherMessage(t("pnj.fontaine.boireMsg", { niveau: heros.niveau }));
          },
        },
        { texte: t("pnj.fontaine.partir"), action: () => {} },
      ],
    }, () => { enPause = false; });
  }

  // Lire le PANNEAU de la scierie : ouvre l'ÉCRAN BÂTIMENT (ui/batiment.js) —
  // la fiche claire du bâtiment (à vendre / possédé) avec ses jauges. Le MONDE
  // se fige (le héros ne bouge plus) mais l'horloge économie continue (comme
  // partout hors menu pause) — on regarde la production avancer en direct.
  function lirePanneauBatiment(batId) {
    if (dialogueActif() || combatEnCours || enPause) return;
    enPause = true;
    invite.hidden = true;
    ouvrirBatiment(batId, batiments, inventaire, () => { enPause = false; });
  }

  // ----- Magnar le commissaire-priseur (vente aux enchères du soir) ---------

  // Minutes de jeu lisibles (« 12 min » / « 1 h 05 »).
  function fmtTempsJeu(s) {
    if (s < 90) return t("pnj.temps.s", { n: Math.max(1, Math.round(s)) });
    const m = Math.ceil(s / 60);
    return m < 60
      ? t("pnj.temps.min", { n: m })
      : t("pnj.temps.h", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") });
  }

  function parlerAuCommissaire() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(commissaire, heros); // il se tourne vers le héros PENDANT qu'on lui parle
    enPause = true;
    invite.hidden = true;
    menuCommissaire();
  }

  // Le dialogue reste figé tant qu'un sous-menu ou l'écran d'enchères est ouvert.
  const finCommissaire = () => { if (!dialogueActif() && !enchereActive()) enPause = false; };

  function menuCommissaire() {
    // Sans titre de noblesse : la porte reste fermée (contenu tardif).
    if (!heros.noblesse) {
      ouvrirDialogue({
        nom: t("pnj.magnar.nom"),
        texte: [t("pnj.magnar.refus1"), t("pnj.magnar.refus2")],
        choix: [{ texte: t("pnj.magnar.partir"), action: () => {} }],
      }, finCommissaire);
      return;
    }
    const jour = numeroJour(temps);
    const nuit = phase(temps) === "nuit";
    const attente = tempsAvantSoir(temps);
    const porteOuverte = nuit && positionCycle(temps) < DUREE_JOUR + FENETRE_ENTREE &&
      aTicket(encheres, jour) && encheres.derniereVenteJouee < jour;

    const texte = [];
    if (porteOuverte) {
      texte.push(t("pnj.magnar.arrive"));
    } else if (nuit) {
      texte.push(encheres.derniereVenteJouee >= jour
        ? t("pnj.magnar.dejaJoue")
        : t("pnj.magnar.porteFermee"));
    } else if (enFenetreInscription(temps)) {
      texte.push(t("pnj.magnar.inscrOuverte", { temps: fmtTempsJeu(attente) }));
    } else {
      texte.push(t("pnj.magnar.inscrBientot", { temps: fmtTempsJeu(attente) }));
    }
    if (encheres.depots.length) {
      const noms = encheres.depots.map((d) => ITEMS[d.id].nom).join(", ");
      texte.push(t("pnj.magnar.deposes", { noms }));
    }

    const choix = [];
    // Gains / lots en attente (vente hors écran, sac plein…).
    const du = encheres.aRecuperer;
    if (du.or > 0 || du.objets.length) {
      const detail = [du.or > 0 ? `${du.or} [piece]` : null, du.objets.length ? `${du.objets.length} ${t(du.objets.length > 1 ? "pnj.magnar.itemN" : "pnj.magnar.item1")}` : null]
        .filter(Boolean).join(" + ");
      choix.push({ texte: t("pnj.magnar.collecter", { detail }), action: collecterDusEncheres });
    }
    if (porteOuverte) {
      choix.push({ texte: t("pnj.magnar.entrer"), action: () => entrerEnchere(jour) });
    }
    if (!nuit && enFenetreInscription(temps) && !aTicket(encheres, jour)) {
      choix.push({
        texte: t("pnj.magnar.ticket", { prix: TICKET }),
        action: () => {
          if (acheterTicket(encheres, inventaire, jour)) afficherMessage(t("pnj.magnar.ticketMsg"));
          else afficherMessage(t("pnj.magnar.ticketPasAssez", { prix: TICKET }));
        },
      });
    }
    // Dépôt d'objet : possible À TOUT MOMENT (jour, soir juste avant d'entrer =
    // « dernière minute », ou même après la vente pour la PROCHAINE) — jamais bloqué
    // par la nuit. Le lot rejoint la prochaine vente (cf. entrerEnchere : d.jour<=jour).
    if (encheres.depots.length < (heros.depotsEncheresMax ?? 1)) {
      const reste = (heros.depotsEncheresMax ?? 1) - encheres.depots.length;
      const slots = t(reste > 1 ? "pnj.magnar.slotN" : "pnj.magnar.slot1", { n: reste });
      choix.push({
        texte: porteOuverte
          ? t("pnj.magnar.deposDerniere", { slots })
          : t("pnj.magnar.deposConsigner", { slots }),
        action: () => menuDepotEnchere(),
      });
    }
    choix.push({ texte: t("pnj.magnar.partir"), action: () => {} });
    ouvrirDialogue({ nom: t("pnj.magnar.nom"), texte, choix }, finCommissaire);
  }

  // Sous-menu de DÉPÔT : les objets du sac dignes de la salle (équipement rare+).
  function menuDepotEnchere() {
    const eligibles = inventaire.objets.filter((o) => depotAcceptable(o.id));
    if (!eligibles.length) {
      ouvrirDialogue({
        nom: t("pnj.magnar.nom"),
        texte: [t("pnj.magnar.depRien")],
        choix: [{ texte: t("pnj.magnar.depRetour"), action: () => menuCommissaire() }],
      }, finCommissaire);
      return;
    }
    const choix = eligibles.map((o) => ({
      texte: t("pnj.magnar.depLigne", { nom: ITEMS[o.id].nom, val: valeurReelle(o.id, o.qualite ?? null) }),
      itemId: o.id,
      action: () => {
        jeterObjet(inventaire, o); // il quitte le sac (il est chez Magnar désormais)
        encheres.depots.push({ id: o.id, qualite: o.qualite ?? null, jour: numeroJour(temps) });
        afficherMessage(t("pnj.magnar.depMsg", { nom: ITEMS[o.id].nom }));
        inventaireUI.rendre();
        // S'il reste des emplacements de dépôt, on rouvre le menu pour en confier
        // un autre ; sinon retour au commissaire.
        if (encheres.depots.length < (heros.depotsEncheresMax ?? 1)) menuDepotEnchere();
        else menuCommissaire();
      },
    }));
    choix.push({ texte: t("pnj.magnar.depRetour"), action: () => menuCommissaire() });
    ouvrirDialogue({
      nom: t("pnj.magnar.depNom"),
      texte: [t("pnj.magnar.depNote")],
      choix,
    }, finCommissaire);
  }

  // Parler à Grimbrück le banquier : mot d'accueil, puis ouverture de la BANQUE
  // (coffre-fort sûr + investissements risqués). Accès libre (aucun titre requis).
  function parlerAuBanquier() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(banquier, heros); // il se tourne vers le héros pendant qu'on lui parle
    enPause = true;
    invite.hidden = true;
    ouvrirDialogue({
      nom: t("pnj.grimbruck.nom"),
      texte: [t("pnj.grimbruck.t1"), t("pnj.grimbruck.t2")],
      choix: [
        { texte: t("pnj.grimbruck.gerer"), action: () => ouvrirBanque() },
        { texte: t("pnj.grimbruck.partir"), action: () => {} },
      ],
    }, () => { if (!banqueActif()) enPause = false; });
  }

  function collecterDusEncheres() {
    const du = encheres.aRecuperer;
    const morceaux = [];
    if (du.or > 0) { ajouterOr(inventaire, du.or); morceaux.push(`+${du.or} [piece]`); du.or = 0; }
    const restent = [];
    for (const o of du.objets) {
      if (ajouterObjet(inventaire, o.id, o.quantite ?? 1, o.qualite ? { qualite: o.qualite } : null)) {
        morceaux.push(ITEMS[o.id].nom);
      } else {
        restent.push(o); // sac plein : ça reste chez Magnar
      }
    }
    du.objets = restent;
    let msg = morceaux.join(", ");
    if (restent.length) msg += t("pnj.magnar.reste", { n: restent.length, item: t(restent.length > 1 ? "pnj.magnar.itemN" : "pnj.magnar.item1") });
    afficherMessage(msg + ".");
    inventaireUI.rendre();
  }

  // Entrer dans la salle : lots de la maison + (en dernier) le dépôt du joueur.
  function entrerEnchere(jour) {
    const lots = genererLots();
    // Tous les dépôts du joueur mûrs pour ce soir passent sous le marteau. On
    // garde une référence au dépôt sur le lot pour le retirer une fois vendu.
    for (const d of encheres.depots) {
      if (d.jour <= jour) {
        const lot = lotDepot(d);
        lot.depotRef = d;
        lots.push(lot);
      }
    }
    encheres.derniereVenteJouee = jour;
    ouvrirEncheres({
      inv: inventaire, enc: encheres, lots, jour,
      surFin: () => { enPause = false; inventaireUI.rendre(); },
    });
  }

  // Marchand de TEST : propose TOUS les items du jeu, gratuits, rangés par
  // sous-catégories (armes / armures / bijoux / autres). On choisit ensuite quoi
  // équiper via l'inventaire (ouvert à côté). Échap ou « Leave » ferme la boutique.
  // `nom` reste la CLÉ INTERNE (anglais, testée dans le code) ; `cle`/`labelCle`
  // portent la traduction affichée (cf. systems/langue.js).
  const CATEGORIES_BOUTIQUE = [
    { nom: "Weapons", cle: "cat.armes", ico: "armes", cats: ["arme", "bouclier"], groupes: [
      { label: "Weapons — 1 hand",  labelCle: "cat.grp.armes1m", test: (it) => it.categorie === "arme" && it.mains !== 2 },
      { label: "Weapons — 2 hands", labelCle: "cat.grp.armes2m", test: (it) => it.categorie === "arme" && it.mains === 2 },
      { label: "Off-hand",          labelCle: "cat.grp.mainGauche", test: (it) => it.categorie === "bouclier" },
    ]},
    // Armor : la cuirasse MAIS AUSSI les gants et les bottes (ce sont des pièces
    // d'armure) — sous-groupés pour rester lisibles.
    { nom: "Armor",   cle: "cat.armures", ico: "armures", cats: ["armure", "gant", "botte"], groupes: [
      { label: "Body armor", labelCle: "cat.grp.armureCorps", test: (it) => it.categorie === "armure" },
      { label: "Gloves",     labelCle: "cat.grp.gants", test: (it) => it.categorie === "gant" },
      { label: "Boots",      labelCle: "cat.grp.bottes", test: (it) => it.categorie === "botte" },
    ]},
    { nom: "Jewelry", cle: "cat.bijoux", ico: "bijoux", cats: ["bague", "collier"], groupes: [
      { label: "Amulets", labelCle: "cat.grp.amulettes", test: (it) => it.categorie === "collier" },
      { label: "Rings",   labelCle: "cat.grp.bagues", test: (it) => it.categorie === "bague" },
    ]},
    { nom: "Bags",    cle: "cat.sacs", ico: "sacs", cats: ["sac"] },
    // Onglet de TEST pour le craft : toutes les ressources (minerais + bois),
    // GRATUITES, pour remplir le sac et essayer la forge (1 clic = +1, empilable).
    { nom: "Resources", cle: "cat.ressources", ico: "ressources", cats: ["ressource"], groupes: [
      { label: "Ores & stone", labelCle: "cat.grp.mineraisPierre", test: (it) => it.famille === "metal" || it.famille === "pierre" },
      { label: "Gems",         labelCle: "cat.grp.gemmes", test: (it) => it.famille === "gemme" },
      { label: "Wood & misc",  labelCle: "cat.grp.boisDivers", test: (it) => it.famille !== "metal" && it.famille !== "pierre" && it.famille !== "gemme" },
    ]},
    // Trésors : objets non-utilisables, juste à revendre (marchand / HV / test).
    { nom: "Valuables", cle: "cat.tresors", ico: "tresors", cats: ["tresor"] },
    // Parchemins de craft : à ouvrir (« Read ») pour découvrir une recette.
    { nom: "Scrolls", cle: "cat.parchemins", ico: "parchemins", cats: ["parchemin"] },
  ];

  function parlerAuMarchand() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(marchand, heros); // il se tourne vers le héros PENDANT qu'on lui parle
    enPause = true;
    invite.hidden = true;
    document.body.classList.add("en-boutique"); // inventaire à côté (feedback des achats)
    menuBoutique();         // dialogue d'abord → dialogueActif() = true
    inventaireUI.ouvrir(); // inventaire ensuite → kbFocus = false (focus sur le marchand)
  }

  // `prochainMenu` : ce qu'on rouvre après la fermeture du dialogue courant
  // (posé par l'action du choix). null = on quitte la boutique (Leave / Échap).
  let prochainMenu = null;
  // Quand l'inventaire change (équiper/déséquiper) pendant un menu marchand, on
  // rafraîchit la liste à chaud (utile dans « Sell items »). null = pas de refresh.
  let surChangementMenu = null;
  // `retour` (optionnel) : le menu parent à rouvrir sur Échap. Si fourni, Échap
  // revient à ce menu au lieu de quitter la boutique (cf. dialogue → surEchap).
  // Les menus RACINE (menuBoutique) ne le passent pas → Échap quitte la boutique.
  function ouvrirMenuMarchand(nom, choix, selInitial = 0, retour = null) {
    prochainMenu = null;
    surChangementMenu = null; // chaque menu repose son propre refresh (cf. menuVendre)
    const surEchap = retour ? () => { prochainMenu = retour; } : null;
    ouvrirDialogue({ nom, choix, selInitial, surEchap }, () => {
      const suite = prochainMenu;
      prochainMenu = null;
      if (suite) suite();
      else fermerBoutique();
    });
  }

  // Menu racine : choisir une catégorie (acheter) ou vendre. `selInitial` = ligne
  // présélectionnée, pour revenir sur la MÊME entrée au retour d'un sous-menu.
  function menuBoutique(selInitial = 0) {
    const choix = CATEGORIES_BOUTIQUE.map((c, i) => ({
      texte: t(c.cle), ico: c.ico,
      action: () => { prochainMenu = () => menuCategorie(c, 0, i); }, // i = position racine à retrouver
    }));
    const idxVente = choix.length; // position de « Sell items » (pour y revenir)
    choix.push({ texte: t("marchand.vendre"), ico: "or", action: () => { prochainMenu = () => menuVendre(0, idxVente); } });
    choix.push({ texte: t("commun.quitter"), action: () => { prochainMenu = null; } });
    ouvrirMenuMarchand(t("marchand.titre"), choix, selInitial);
  }

  // Les choix du menu de vente : un par objet du SAC + retour. Recalculé à chaque
  // changement d'inventaire pour rester à jour (déséquiper ajoute un objet).
  // `selRoot` = position de « Sell items » dans le menu racine, threadée pour que
  // le « Back » y revienne précisément. Chaque objet retient sa propre ligne `i`
  // → après une vente/confirmation, le curseur reste sur le même emplacement.
  function choixVente(selRoot = 0) {
    const choix = inventaire.objets.map((o, i) => ({
      texte: t("marchand.vendreLigne", { nom: ITEMS[o.id].nom, q: (o.quantite ?? 1) > 1 ? ` ×${o.quantite}` : "", prix: prixVente(o.id, o.qualite ?? null) * (o.quantite ?? 1) }),
      itemId: o.id, // survol → bulle (on voit ce qu'on vend)
      action: () => {
        const d = ITEMS[o.id];
        if (getPreference("confirmVente") && rareteAuMoins(o.id, "rare")) {
          prochainMenu = () => menuConfirmerVente(o, i, selRoot);
        } else {
          prochainMenu = () => menuVendre(i, selRoot);
          const prix = vendreObjet(inventaire, o);
          afficherMessage(t("marchand.msgVendu", { nom: d.nom, prix })); jouerSonOr();
          inventaireUI.rendre();
        }
      },
    }));
    // « Tout vendre » : proposé dès 2 objets et JAMAIS en 1re position (le défaut
    // du dialogue) — en plus, il passe par un sous-menu de confirmation.
    if (inventaire.objets.length > 1) {
      const idxToutVendre = choix.length;
      choix.push({ texte: t("marchand.vendreTout"), ico: "or", action: () => { prochainMenu = () => menuVendreTout(idxToutVendre, selRoot); } });
    }
    choix.push({ texte: t("commun.retour"), action: () => { prochainMenu = () => menuBoutique(selRoot); } });
    return choix;
  }

  // Menu de vente : les objets du SAC, chacun revendable contre de l'or. Se met à
  // jour à chaud si on (dés)équipe dans l'inventaire ouvert à côté. `selInitial` =
  // ligne présélectionnée (l'objet où on était) ; `selRoot` = retour au menu racine.
  function menuVendre(selInitial = 0, selRoot = 0) {
    if (!inventaire.objets.length) afficherMessage(t("marchand.sacVide"));
    ouvrirMenuMarchand(t("marchand.titreVente"), choixVente(selRoot), selInitial, () => menuBoutique(selRoot));
    surChangementMenu = () => rafraichirChoix(choixVente(selRoot));
  }

  // Confirmation « tout vendre » : le choix par DÉFAUT est « Non » (le choix
  // dangereux est en 2e position) → aucune vente massive par mégarde. `selVente` =
  // ligne à retrouver dans le menu de vente au retour ; `selRoot` = retour racine.
  function menuVendreTout(selVente = 0, selRoot = 0) {
    const objets = [...inventaire.objets];
    const total = objets.reduce((s, o) => s + prixVente(o.id, o.qualite ?? null) * (o.quantite ?? 1), 0);
    const retourVente = () => menuVendre(selVente, selRoot);
    ouvrirMenuMarchand(t("marchand.toutVendreTitre"), [
      { texte: t("marchand.toutVendreNon"), action: () => { prochainMenu = retourVente; } },
      { texte: t("marchand.toutVendreOui", { n: objets.length, prix: total }), action: () => {
          prochainMenu = retourVente; // on revient au menu de vente après coup
          const aVendre = [...inventaire.objets];
          let somme = 0;
          for (const o of aVendre) somme += vendreObjet(inventaire, o);
          afficherMessage(t("marchand.msgVenduN", { n: aVendre.length, prix: somme })); jouerSonOr();
          inventaireUI.rendre();
        } },
    ], 0, retourVente);
  }

  // Confirmation de vente pour un objet rare+ (sous-menu marchand). `selVente` =
  // ligne de l'objet à retrouver dans le menu de vente au retour.
  function menuConfirmerVente(o, selVente = 0, selRoot = 0) {
    const d = ITEMS[o.id];
    const prix = prixVente(o.id, o.qualite ?? null) * (o.quantite ?? 1);
    const retourVente = () => menuVendre(selVente, selRoot);
    ouvrirMenuMarchand(t("marchand.vendreConfTitre", { nom: d.nom, q: (o.quantite ?? 1) > 1 ? ` ×${o.quantite}` : "" }), [
      { texte: t("marchand.vendreConfNon"), action: () => { prochainMenu = retourVente; } },
      { texte: t("marchand.vendreConfOui", { prix }), action: () => {
          prochainMenu = retourVente;
          vendreObjet(inventaire, o);
          afficherMessage(t("marchand.msgVendu", { nom: d.nom, prix })); jouerSonOr();
          inventaireUI.rendre();
        } },
    ], 0, retourVente);
  }

  // Menu d'une catégorie : ses items (gratuits) + retour aux catégories.
  // `selInitial` = item présélectionné ; `selRoot` = position de la catégorie dans
  // le menu racine, pour y revenir au « Back » / Échap.
  function menuCategorie(c, selInitial = 0, selRoot = 0) {
    const tousItems = Object.values(ITEMS)
      .filter((it) => c.cats.includes(it.categorie))
      .sort((a, b) => (RARETES[a.rarete]?.rang ?? 0) - (RARETES[b.rarete]?.rang ?? 0));
    const groupes = c.groupes ?? [{ label: null, test: () => true }];
    // Séparateurs seulement si plusieurs sous-groupes sont non vides.
    const groupesPeuples = groupes.filter((g) => tousItems.some(g.test));
    const avecSep = groupesPeuples.length > 1;
    const choix = [];
    for (const g of groupesPeuples) {
      if (avecSep) choix.push({ texte: g.labelCle ? t(g.labelCle) : g.label, separateur: true });
      for (const it of tousItems.filter((x) => g.test(x))) {
        const fullIdx = choix.length; // position dans le tableau avec séparateurs
        const revenir = () => { prochainMenu = () => menuCategorie(c, fullIdx, selRoot); };
        choix.push({
          texte: t("marchand.gratuit", { nom: it.nom }),
          itemId: it.id,
          // Achat à la souris = DOUBLE-CLIC (anti-mégarde) : 1er clic sélectionne,
          // 2e clic achète. Sauf l'onglet de test « Resources » (remplissage rapide).
          confirmClic: c.nom !== "Resources",
          action: () => { revenir(); acheterSimple(it); },
          // CLIC DROIT (ou touche [E]) : petit MENU d'options, comme sur un objet du
          // sac. Un clic droit n'achète donc jamais tout seul — il faut choisir.
          // Pour un objet non équipable (consommable/ressource/trésor), une seule
          // entrée : « acheter ».
          menuContexte: [
            { label: t("marchand.acheter"), fn: () => { revenir(); acheterSimple(it); } },
            ...(estEquipable(it.id)
              ? [{ label: t("marchand.acheterEquiper"), fn: () => { revenir(); acheterEtEquiper(it); } }]
              : []),
          ],
        });
      }
    }
    choix.push({ texte: t("commun.retour"), action: () => { prochainMenu = () => menuBoutique(selRoot); } });
    ouvrirMenuMarchand(t("marchand.titreCat", { cat: t(c.cle) }), choix, selInitial, () => menuBoutique(selRoot));
  }

  // ACHETER & ÉQUIPER (clic droit / [E] chez le marchand). On équipe l'exemplaire
  // NEUF : si son slot est LIBRE, on l'y pose directement (marche même sac plein) ;
  // sinon on l'achète au sac puis on l'équipe (l'ancien repart au sac — échange).
  // ACHETER (au sac). Un SAC, lui, s'ÉQUIPE d'office dans un emplacement de sac
  // libre : il ne va pas DANS le sac, il EST le sac — sinon acheter un 2e sac pour
  // agrandir l'inventaire serait bloqué par « sac plein ».
  function acheterSimple(it) {
    jouerSonOr();   // l'or change de mains, quel que soit l'endroit où l'objet atterrit
    const slotSac = it.categorie === "sac" ? equiperNeuf(inventaire, it.id, heros) : null;
    if (slotSac) afficherMessage(t("marchand.msgSacEquipe", { nom: it.nom }));
    else if (ajouterObjet(inventaire, it.id)) afficherMessage(t("marchand.msgSacAjoute", { nom: it.nom }));
    else afficherMessage(t("marchand.msgSacPlein"));
    inventaireUI.rendre();
  }

  function acheterEtEquiper(it) {
    jouerSonOr();
    const slotLibre = equiperNeuf(inventaire, it.id, heros);
    if (slotLibre) {
      afficherMessage(t("marchand.msgEquipe", { nom: it.nom }));
      inventaireUI.rendre();
      return;
    }
    if (!ajouterObjet(inventaire, it.id)) {
      afficherMessage(t("marchand.msgSacPleinEquip"));
      return;
    }
    const objet = inventaire.objets[inventaire.objets.length - 1]; // l'exemplaire qu'on vient d'ajouter
    const res = equiper(inventaire, objet, heros);
    if (res === true) afficherMessage(t("marchand.msgEquipe", { nom: it.nom }));
    else if (res === "deux-mains") afficherMessage(t("marchand.msgDeuxMains", { nom: it.nom }));
    else if (res === "plein") afficherMessage(t("marchand.msgPasEchange", { nom: it.nom }));
    else afficherMessage(t("marchand.msgSacAjoute", { nom: it.nom }));
    inventaireUI.rendre();
  }

  function fermerBoutique() {
    document.body.classList.remove("en-boutique");
    surChangementMenu = null;
    fermerDialogue(); // ferme le menu marchand (dialogue)
    inventaireUI.fermer();
    enPause = false;
  }

  // L'état qu'un emplacement de sauvegarde retient.
  function obtenirEtat() {
    return {
      zone: zoneActuelle,
      x: heros.x,
      y: heros.y,
      pv: heros.pv,
      niveau: heros.niveau,
      xp: heros.xp,
      pointsTalent: heros.pointsTalent,
      talents: { ...heros.talents },
      direction: heros.direction,
      inventaire: etatInventaire(inventaire),
      coffre: etatCoffre(coffre),
      banque: etatBanque(banque),
      mort: etatMort(mort),
      maitrise: etatMaitrise(maitrise),
      marche: etatMarche(marche),
      batiments: etatBatiments(batiments),
      temps: etatTemps(temps),
      encheres: etatEncheres(encheres),
      fou: etatFou(fou),
      clochard: etatClochard(clochard),
      bibliotheque: etatBibliotheque(bibliotheque),
      armeNom: armeEquipee(inventaire)?.nom ?? "Unarmed",
      armureNom: armureEquipee(inventaire).nom,
    };
  }

  // L'état qu'on applique en chargeant (vérifié champ par champ : une
  // sauvegarde abîmée ne doit jamais casser le jeu).
  function appliquerEtat(donnees) {
    if (!donnees) return;
    if (donnees.inventaire) chargerInventaire(inventaire, donnees.inventaire);
    chargerCoffre(coffre, donnees.coffre); // coffre de ville (absent des vieilles saves = vide)
    chargerBanque(banque, donnees.banque); // banque (absent des vieilles saves = vide)
    chargerMort(mort, donnees.mort);       // caches de butin perdu (absent = aucune)
    // Recharger la bonne zone AVANT de valider la position
    if (donnees.zone && ZONES[donnees.zone] && donnees.zone !== zoneActuelle) {
      carte = creerCarte(ZONES[donnees.zone]);
      zoneActuelle = donnees.zone;
      // ⚠ `zoneCourante` AUSSI — c'est l'OBJET zone, celui qui porte les portes,
      // les monstres, les bâtiments et le drapeau `ville`. Il était oublié ici :
      // une partie reprise dans les souterrains gardait l'objet de la VILLE, donc
      // ses portails et ses PNJ.
      zoneCourante = ZONES[donnees.zone];
      prechargerBatiments(zoneCourante);
      rencontres = creerRencontres();
    }
    if (
      Number.isFinite(donnees.x) && Number.isFinite(donnees.y) &&
      piedsLibres(carte, donnees.x, donnees.y) // jamais dans un mur
    ) {
      heros.x = donnees.x;
      heros.y = donnees.y;
    }
    if (["bas", "gauche", "droite", "haut"].includes(donnees.direction)) {
      heros.direction = donnees.direction;
    }
    // Progression (validée champ par champ), PUIS on recalcule pvMax/vitesse
    // selon les talents AVANT de borner la vie.
    if (Number.isFinite(donnees.niveau) && donnees.niveau >= 1) heros.niveau = Math.floor(donnees.niveau);
    if (Number.isFinite(donnees.xp) && donnees.xp >= 0) heros.xp = Math.floor(donnees.xp);
    if (Number.isFinite(donnees.pointsTalent) && donnees.pointsTalent >= 0) heros.pointsTalent = Math.floor(donnees.pointsTalent);
    if (donnees.talents && typeof donnees.talents === "object") heros.talents = { ...donnees.talents };
    appliquerTalents(heros);
    inventaire.pileMax = heros.pileMax; // reporte la taille de pile (talent « Ore Hauler »)
    if (Number.isFinite(donnees.pv)) {
      heros.pv = Math.max(1, Math.min(heros.pvMax, donnees.pv)); // jamais 0 ni au-delà du max
    }
    if (donnees.maitrise) chargerMaitrise(maitrise, donnees.maitrise);
    if (donnees.marche) chargerMarche(marche, donnees.marche); // prix + annonces en cours
    if (donnees.batiments) chargerBatiments(batiments, donnees.batiments); // scierie & co
    if (donnees.temps) chargerTemps(temps, donnees.temps);                 // cycle jour/nuit
    if (donnees.encheres) chargerEncheres(encheres, donnees.encheres);     // ticket, dépôt, dus
    if (donnees.fou) chargerFou(fou, donnees.fou);                         // marché du Fou du roi
    if (donnees.clochard) chargerClochard(clochard, donnees.clochard);     // dons au vieux mendiant
    if (donnees.bibliotheque) chargerBibliotheque(bibliotheque, donnees.bibliotheque); // recettes apprises
    appliquerEquipement(heros, inventaire, planches);
    mettreAJourCamera(camera, heros, carte, VUE.l, VUE.h);
  }

  const menu = installerMenu({
    obtenirEtat,
    appliquerEtat,
    surChangementPause: (pause) => {
      menuPauseOuvert = pause;
      // En COMBAT, le monde est déjà figé (enPause global) : on fige/défige juste le
      // combat lui-même. Hors combat, on fige le monde comme avant.
      if (combatEnCours) combatEnCours.setPause(pause);
      else enPause = pause;
      if (pause) invite.hidden = true;
    },
  });

  appliquerEtat(donneesInitiales); // reprise choisie au démarrage (sinon null = neuf)
  if (!inventaire.slots.outil) inventaire.slots.outil = "vieille-pioche"; // garantit une pioche (test)
  majHudInfo(); // état initial du HUD (caché en ville)

  // L'inventaire (touche B) : équiper/déséquiper réapplique le skin + le HUD.
  const inventaireUI = installerInventaire({
    inventaire,
    heros,
    surChangement: () => {
      appliquerEquipement(heros, inventaire, planches);
      if (surChangementMenu) surChangementMenu(); // rafraîchit le menu marchand (vente)
    },
    surFermer: () => {
      if (document.body.classList.contains("en-boutique")) fermerBoutique();
      else basculerInventaire();
    },
    // Jeter un objet — du sac ({ objet }) ou d'un slot équipé ({ slot }). À partir
    // de « rare » → on confirme (pour ne pas perdre un objet de valeur par erreur).
    surJeter: (cible) => {
      const id = cible.objet ? cible.objet.id : inventaire.slots[cible.slot];
      if (!id) return;
      const d = ITEMS[id];
      const jeter = () => {
        if (cible.objet) jeterObjet(inventaire, cible.objet);
        else inventaire.slots[cible.slot] = null;
        appliquerEquipement(heros, inventaire, planches); // si c'était une arme/armure portée
        inventaireUI.rendre();
      };
      if (rareteAuMoins(id, "rare")) {
        demanderConfirmation({
          titre: t("inv.jeterTitre"),
          message: t("inv.jeterMsg", { nom: d.nom, rarete: RARETES[d.rarete]?.nom ?? d.rarete }),
          texteOui: t("inv.jeterOui"),
          texteNon: t("inv.garder"),
          danger: true,
        }, jeter);
      } else {
        jeter();
      }
    },
    // Vendre un objet par glisser-déposer hors du panneau (en boutique seulement).
    surVendre: (objet) => {
      const d = ITEMS[objet.id];
      const vendre = () => {
        const prix = vendreObjet(inventaire, objet);
        afficherMessage(t("inv.venduMsg", { nom: d.nom, prix }));
        inventaireUI.rendre();
        if (surChangementMenu) surChangementMenu();
      };
      if (getPreference("confirmVente") && rareteAuMoins(objet.id, "rare")) {
        demanderConfirmation({
          titre: t("inv.vendreTitre"),
          message: t("inv.vendreMsg", {
            nom: d.nom,
            q: (objet.quantite ?? 1) > 1 ? ` ×${objet.quantite}` : "",
            rarete: RARETES[d.rarete]?.nom ?? d.rarete,
            prix: prixVente(objet.id, objet.qualite ?? null) * (objet.quantite ?? 1),
          }),
          texteOui: t("inv.vendreOui"),
          texteNon: t("inv.garder"),
        }, vendre);
      } else {
        vendre();
      }
    },
    // Ouvrir un parchemin de craft (« Read ») : sa recette + son lore, par-dessus
    // l'inventaire (on y revient en fermant ; le monde reste figé).
    surLire: (objet) => {
      ouvrirParchemin(objet.id);
      apprendreRecette(itemDef(objet.id)?.revele); // lire un parchemin apprend sa recette
    },
  });
  let inventaireOuvert = false;
  function basculerInventaire() {
    if (combatEnCours || dialogueActif() || enTransition) return;
    if (inventaireOuvert) { inventaireOuvert = false; enPause = false; inventaireUI.fermer(); return; }
    // Pour ouvrir : soit rien d'autre n'est ouvert, soit on vient du deck (B
    // depuis le deck) — dans ce cas on referme le deck d'abord.
    if (enPause && !deckOuvert) return; // menu pause ou autre écran déjà ouvert
    if (deckOuvert) { deckOuvert = false; deckUI.fermer(); }
    inventaireOuvert = true; enPause = true; invite.hidden = true; inventaireUI.ouvrir();
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyB" && !e.repeat) { e.preventDefault(); basculerInventaire(); }
  });

  // La consultation du deck (touche N + bouton de l'inventaire). Le deck = miroir
  // de l'équipement ; on l'étudie ici, JAMAIS en combat (effort de mémoire voulu).
  const deckUI = installerDeck({
    inventaire,
    heros,
    maitrise,
    estEnVille: () => enVille(),   // n'importe quel quartier de la cité
    surFermer: () => basculerDeck(),
  });
  let deckOuvert = false;
  function basculerDeck() {
    if (combatEnCours || dialogueActif() || enTransition) return;
    if (deckOuvert) { deckOuvert = false; enPause = false; deckUI.fermer(); return; }
    // Pour ouvrir : soit rien d'autre n'est ouvert, soit on vient de l'inventaire
    // (le bouton 🃏) — dans ce cas on referme l'inventaire d'abord.
    if (enPause && !inventaireOuvert) return; // menu pause ou autre écran déjà ouvert
    if (inventaireOuvert) { inventaireOuvert = false; inventaireUI.fermer(); }
    deckOuvert = true; enPause = true; invite.hidden = true; deckUI.ouvrir();
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyN" && !e.repeat) { e.preventDefault(); basculerDeck(); }
  });
  document.getElementById("inv-deck").addEventListener("click", basculerDeck);

  // ⚠ TODO EXPORT FINAL — TALENT DE TEST « God Mode » à RETIRER avant le build Steam.
  // Action immédiate : on s'équipe du kit croisé complet (chaque pièce sur son slot),
  // +1 000 000 🪙, niveau 30 et 30 points de talent à dépenser. Ré-cliquable.
  const GODMODE_STUFF = {
    arme1: "epee-sacree",              // Holy Sword
    arme2: "bouclier-protecteur",      // Warding Shield (main seconde)
    armure: "plate-croise",            // Crusader Plate
    gant: "gants-croise",              // Crusader Gauntlets
    botte: "bottes-croise",            // Crusader Greaves
    collier: "collier-de-saphir-fin",  // Nice Sapphire Amulet
    bague1: "anneau-vigueur",          // Vigor Ring
    bague2: "anneau-force",            // Power Ring
    bague3: "bague-de-sang",           // Blood Ring
    bague4: "anneau-forge",            // Forge Ring
    bague5: "anneau-de-givre-parfait", // Perfect Frost Ring
    sac: "sac-a-dos",                  // Backpack
  };
  function activerGodmode() {
    for (const [slot, id] of Object.entries(GODMODE_STUFF)) {
      inventaire.slots[slot] = id;
      inventaire.qualites[slot] = null; // objets « lootés » : qualité normale
    }
    inventaire.or += 1_000_000;
    heros.niveau = 30;
    heros.xp = 0;
    heros.pointsTalent = 30;
    appliquerTalents(heros);
    appliquerEquipement(heros, inventaire, planches);
    heros.pv = heros.pvMax; // soigné à fond
    majHudInfo();
    afficherMessage("GOD MODE : kit croisé équipé, +1 000 000 [piece], niveau 30 (+30 points de talent).");
  }

  // L'arbre de talents (touche T) : on y dépense les points gagnés en niveau.
  const talentsUI = installerTalents({
    heros,
    // debloquer() met le héros à jour ; on reporte juste la taille de pile (talent
    // « Ore Hauler ») sur l'inventaire pour que les nouveaux minerais s'empilent plus haut.
    surChangement: () => { inventaire.pileMax = heros.pileMax; },
    surFermer: () => basculerTalents(),
    surAction: (id) => { if (id === "godmode") activerGodmode(); },
  });

  // ⚠ À SUPPRIMER AVANT L'EXPORT FINAL (Electron/Steam) — raccourcis de TEST.
  //
  // Les deux talents de test ont quitté l'arbre (29/07/2026) : ils s'y voyaient,
  // s'y cliquaient, et le nœud God Mode chevauchait même un vrai talent de la
  // branche Forge au point de lui voler le survol. Ils restent atteignables ici,
  // depuis la console du navigateur — c'est ce que les scripts de test utilisent
  // (cf. docs/tests.md). Rien ne les expose au joueur.
  window.__godmode = () => { activerGodmode(); inventaireUI.rendre(); };
  // Équiper un objet d'un coup, sans passer par le marchand ni l'inventaire.
  // Sert surtout à regarder un SKIN : `__equiper("armure", "plate-sang")`.
  window.__equiper = (slot, id) => {
    inventaire.slots[slot] = id;
    inventaire.qualites[slot] = null;
    appliquerEquipement(heros, inventaire, planches);
    inventaireUI.rendre();
    return `${slot} = ${id}`;
  };
  window.__sansRencontre = (on = true) => {
    heros.talents = { ...heros.talents, noRencontre: on ? 1 : 0 };
    appliquerTalents(heros);
    return `rencontres ${on ? "coupées" : "rétablies"}`;
  };
  // Se TÉLÉPORTER dans un quartier, sans le traverser à pied. Depuis que la
  // ville est découpée, vérifier un bâtiment demandait de marcher d'un bout à
  // l'autre et de franchir une porte — c'est exactement le genre de voyage que
  // docs/tests.md interdit. `__allerZone("forges", 19, 22)`.
  window.__heros = heros;
  window.__allerZone = (id, colonne, ligne) => {
    const zone = ZONES[id];
    if (!zone) return `zone inconnue : ${id} (${Object.keys(ZONES).join(", ")})`;
    allerVersZone(id, { colonne: colonne ?? zone.depart.colonne, ligne: ligne ?? zone.depart.ligne });
    return `→ ${id}`;
  };
  let talentsOuvert = false;
  function basculerTalents() {
    if (combatEnCours || dialogueActif() || enTransition) return;
    if (talentsOuvert) { talentsOuvert = false; enPause = false; talentsUI.fermer(); return; }
    if (enPause) return; // un autre écran est déjà ouvert
    talentsOuvert = true; enPause = true; invite.hidden = true; talentsUI.ouvrir();
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyT" && !e.repeat) { e.preventDefault(); basculerTalents(); }
  });

  // ⚠ TODO EXPORT FINAL — RACCOURCI DE TEST à RETIRER avant le build Steam.
  // Touche K : « saut au crépuscule » pour essayer les enchères sans attendre
  // 1 h 30 de jeu. Elle t'octroie le titre de noblesse + un ticket gratuit et
  // avance le temps juste après la tombée du soir de la prochaine vente non
  // jouée → tu vas voir Magnar et « Enter the auction hall » tout de suite.
  window.addEventListener("keydown", (e) => {
    if (e.code !== "KeyK" || e.repeat) return;
    if (combatEnCours || dialogueActif() || enPause) return;
    e.preventDefault();
    heros.talents = heros.talents || {};
    heros.talents.citoyen = 1;    // titre de citoyen (accès à l'HV) — pour tester
    heros.talents.noblesse = 1;   // titre de noblesse (accès aux enchères)
    appliquerTalents(heros);
    // Avance jusqu'au prochain soir dont la vente n'a pas encore été jouée.
    temps.total += tempsAvantSoir(temps) + 1; // 1 s DANS la nuit
    if (encheres.derniereVenteJouee >= numeroJour(temps)) temps.total += DUREE_JOUR; // déjà vue → soir suivant
    encheres.ticketPour = numeroJour(temps);  // ticket gratuit du soir
    afficherMessage(t("testeur.soir"));
  });

  // La fenêtre de butin (fin de combat gagné) : on récupère le loot d'un clic / Espace.
  const butinUI = installerButin();
  installerClicUI();       // le tintement des boutons (un seul écouteur pour tout le jeu)
  prechargerBruitages();   // va chercher les prises MAINTENANT, pas à l'ouverture de la page
  installerForge();    // la forge plein écran (ouverte via le forgeron)
  installerHV();       // l'hôtel des ventes plein écran (ouvert via le courtier)
  installerBatiment(); // l'écran bâtiment (ouvert via le panneau de la scierie)
  installerEncheres(); // la salle des ventes du soir (ouverte via Magnar)

  // LE COFFRE DE VILLE : écran de rangement (sac ↔ coffre). Ouvert en marchant
  // sur le coffre + Action. Le contenu est sauvegardé à la fermeture (slot auto).
  const coffreUI = installerCoffre();
  function ouvrirCoffreVille() {
    if (combatEnCours || dialogueActif() || enTransition || enPause) return;
    enPause = true; invite.hidden = true;
    coffreUI.ouvrir({
      inventaire, coffre,
      surChangement: () => {},
      surFermer: () => {
        enPause = false;
        // Persiste tout de suite (le coffre est précieux → pas de perte au refresh).
        if (enVille()) ecrireSlot(SLOT_AUTO, obtenirEtat());
      },
    });
  }
  // LA BANQUE : écran plein écran (coffre-fort + investissements), ouvert via
  // Grimbrück le banquier. Les rendements sont rattrapés à l'ouverture (jours écoulés).
  const banqueUI = installerBanque();
  function ouvrirBanque() {
    enPause = true; invite.hidden = true;
    banqueUI.ouvrir({
      inventaire, banque,
      jour: numeroJour(temps),
      secret: heros.secretInvestisseur,
      surFermer: () => {
        enPause = false;
        // Persiste tout de suite (l'or confié est précieux → pas de perte au refresh).
        if (enVille()) ecrireSlot(SLOT_AUTO, obtenirEtat());
      },
    });
  }

  // ⚠ SIMULATEUR DE COMBAT (Maître d'arène, PNJ de test). On choisit jusqu'à 5 places
  // de monstres puis on lance un combat SANS enjeu (ni butin, ni XP, ni mort).
  const testeurUI = installerTesteur();
  function parlerAuMaitreArene() {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(maitreArene, heros); // il se tourne vers le héros pendant qu'on lui parle
    enPause = true; invite.hidden = true;
    testeurUI.ouvrir({
      surLancer: (ids) => lancerCombatTest(ids),
      surFermer: () => { if (!testeurActif() && !combatEnCours) enPause = false; },
    });
  }
  // Combat SIMULÉ (test) : mêmes rouages que declencherRencontre mais sans conséquence.
  // On utilise les fonds de combat de la CITÉ (on est en ville). À la fin : soin complet.
  async function lancerCombatTest(mobIds) {
    // Le FOU DU ROI a un déroulé à lui (marché → dialogue → combat d'un tour) : on
    // le rejoue tel quel, pour que l'arène serve aussi à TESTER cette rencontre.
    if ((mobIds ?? []).includes("fou-du-roi")) { await rencontrerFouDuRoi(); return; }
    let ennemis = (mobIds ?? []).map(ennemiParId).filter(Boolean);
    // Sécurité : un monstre SOLO-UNIQUEMENT (Tour de siège) part TOUJOURS seul, même en test.
    const solo = ennemis.find((e) => e.soloUniquement);
    if (solo) ennemis = [solo];
    if (ennemis.length === 0) { enPause = false; return; }
    enPause = true; invite.hidden = true;
    const mc = musiqueCombat(zoneActuelle);
    if (mc) jouerMusiqueFichier(mc);
    await flashCombat();
    combatEnCours = demarrerCombat({
      ctx, heros, inventaire, planches, ennemis, maitrise,
      bonusRun: bonusCombatRun(runProfondeur),
      fond: fondCombat(zoneActuelle, zoneCourante), // ville → fonds « brutal-* »
      surPause: () => menu.ouvrir({ sansSauvegarde: true }),
      surFin: (resultat) => {
        combatEnCours = null;
        const ambiance = zoneCourante?.musique ?? null;
        if (ambiance) jouerMusique(ambiance); else arreterMusique();
        heros.pv = heros.pvMax; // test : soigné à fond, aucun enjeu
        enPause = false;
        afficherMessage(
          resultat === "victoire" ? t("testeur.gagne")
          : resultat === "fuite"  ? t("testeur.fui")
          : t("testeur.perdu"));
      },
    });
  }

  installerHorloge();  // le cadran jour/nuit (HUD haut-droite)
  installerParchemin(); // l'écran de lecture des parchemins de craft
  installerLivre();     // le Livre d'artisanat (recettes apprises, touche L)
  installerChoixProfondeur(); // l'écran de choix de buff à chaque étage de mine

  // Le LIVRE D'ARTISANAT (touche L + bouton 📖 de la barre). Le livre gère sa
  // propre fermeture (L / Esc, en capture) ; on ne fait qu'ouvrir ici.
  function basculerLivre() {
    if (livreActif()) return;
    if (combatEnCours || dialogueActif() || enTransition) return;
    if (enPause) return; // un autre écran est déjà ouvert
    enPause = true; invite.hidden = true;
    ouvrirLivre(bibliotheque, { surFermer: () => { enPause = false; } });
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyL" && !e.repeat) { e.preventDefault(); basculerLivre(); }
  });
  document.getElementById("barre-livre").addEventListener("click", basculerLivre);

  // Échap : ferme d'abord l'écran ouvert (inventaire, deck, talents, menu pause) ;
  // si rien n'est ouvert, ouvre le menu pause (sauvegarder / quitter).
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Escape" || e.repeat) return;
    // Le menu pause se ferme avec Échap MÊME en combat (le combat a laissé filer la
    // touche). À placer avant le verrou « combat » ci-dessous.
    if (menuPauseOuvert) { e.preventDefault(); menu.fermer(); return; }
    if (combatEnCours || dialogueActif()) return; // sinon le combat capte Échap (ouvre le menu)
    e.preventDefault();
    if (inventaireOuvert) { basculerInventaire(); return; }
    if (deckOuvert) { basculerDeck(); return; }
    if (talentsOuvert) { basculerTalents(); return; }
    if (enPause) return;          // état transitoire (transition de zone, flash) : on ignore
    // En mine, la sauvegarde est INTERDITE (l'état généré n'est pas sérialisé) :
    // on ouvre le menu sans Save/Load, comme en combat.
    menu.ouvrir(zoneCourante.estMine ? { sansSauvegarde: true } : undefined);
  });

  // PARLER À UN GARDE. Les deux puisent dans le MÊME sac de répliques : c'est la
  // même consigne et le même ennui, rien ne les distingue. Deux précautions pour
  // que quatre lignes ne sentent pas la boucle :
  //   · jamais deux fois la même d'affilée (sur quatre, la répétition saute aux
  //     yeux dès le deuxième clic) ;
  //   · à la ONZIÈME conversation, celui qu'on embête craque et sort la longue.
  // Le compteur est COMMUN aux deux gardes (on les embête, pas l'un d'eux) et vit
  // le temps de la partie : il n'est pas sauvegardé, la blague se remérite.
  const GARDE_REPLIQUES = 4;
  const GARDE_BLAGUE_A = 11;
  let gardeCompte = 0, gardeDerniere = 0;
  function parlerAuGarde(garde) {
    if (dialogueActif() || combatEnCours || enPause) return;
    regarderHeros(garde, heros);
    enPause = true;
    invite.hidden = true;
    gardeCompte++;
    let texte;
    if (gardeCompte === GARDE_BLAGUE_A) {
      texte = t("pnj.garde.blague");
    } else {
      let i;
      do { i = 1 + Math.floor(Math.random() * GARDE_REPLIQUES); } while (i === gardeDerniere);
      gardeDerniere = i;
      texte = t(`pnj.garde.r${i}`);
    }
    ouvrirDialogue({ nom: t("pnj.garde.nom"), texte: [texte] }, () => { enPause = false; });
  }

  // PARLER AU CLOCHARD. Trois choses s'enchaînent ici :
  //   · s'il a une demande en cours, il la pose, avec le OUI/NON ;
  //   · sinon il sort une réplique au hasard, jamais deux fois la même d'affilée ;
  //   · et si on le harcèle (ZOGZOG fois de suite sans rien lui donner), il
  //     craque et dit ce qu'on veut l'entendre dire.
  // ⚠ Pas de `regarderHeros` ici, contrairement à tous les autres PNJ : il est
  // ASSIS. Son modèle porte `regardFixe`, qui bloquerait le pivot de toute façon.
  const BLAS = 4;        // nombre de répliques ordinaires
  const RALES = 3;       // nombre de ronchonnements
  const ZOGZOG = 6;      // à la 6e réplique ordinaire d'affilée, il craque
  let clochardBla = 0, clochardSuite = 0, clochardRefus = false;
  function parlerAuClochard() {
    if (dialogueActif() || combatEnCours || enPause) return;
    enPause = true;
    invite.hidden = true;
    const demande = demandeDuJour(clochard, numeroJour(temps));
    const palier = clochard.dons + 1;      // 1, 2 ou 3 — pour choisir le bon texte

    // ---- Il n'a rien à demander : il bavarde. Il bavarde AUSSI juste après un
    //      refus : un mendiant qui repose la même question au mot près à chaque
    //      fois qu'on repasse devient une machine. Là, il encaisse, il raconte
    //      autre chose, et il retente au tour suivant.
    if (!demande || clochardRefus) {
      clochardRefus = false;
      clochardSuite++;
      let texte;
      if (clochardSuite >= ZOGZOG) { texte = t("pnj.clochard.zogzog"); clochardSuite = 0; }
      else {
        let i; do { i = 1 + Math.floor(Math.random() * BLAS); } while (i === clochardBla);
        clochardBla = i;
        texte = t(`pnj.clochard.bla${i}`);
      }
      ouvrirDialogue({ nom: t("pnj.clochard.nom"), texte: [texte] }, () => { enPause = false; });
      return;
    }

    // ---- Il demande. Le OUI n'est proposé QUE si la bourse suit : un bouton
    //      qui échoue au clic est une promesse cassée, mieux vaut ne pas le mettre.
    clochardSuite = 0;
    const assez = inventaire.or >= demande.prix;
    const choix = [];
    if (assez) {
      choix.push({
        texte: t("pnj.clochard.oui", { prix: demande.prix }),
        action: () => { clochardDonne(demande, palier); },
      });
    }
    choix.push({
      texte: t("pnj.clochard.non"),
      action: () => {
        const i = 1 + Math.floor(Math.random() * RALES);
        prochainTexteClochard = t(`pnj.clochard.rale${i}`);
        clochardRefus = true;      // au prochain passage il parlera d'autre chose
      },
    });
    ouvrirDialogue({
      nom: t("pnj.clochard.nom"),
      texte: [t(`pnj.clochard.dem${palier}`), ...(assez ? [] : [t("pnj.clochard.pasAssez")])],
      choix,
    }, () => {
      enPause = false;
      const suite = prochainTexteClochard;
      prochainTexteClochard = null;
      if (suite) afficherMessage(suite, 3200);
    });
  }
  let prochainTexteClochard = null;

  // Le don lui-même. Le dernier palier rend un PARCHEMIN DE RECETTE : s'il n'y a
  // pas la place dans le sac, on NE PREND PAS l'or — sinon le joueur paierait
  // pour rien, et c'est exactement le genre de chose qu'on ne pardonne pas.
  function clochardDonne(demande, palier) {
    // Le parchemin est rangé D'ABORD : `ajouterObjet` renvoie false sans rien
    // toucher quand le sac est plein, et on sort AVANT de prendre l'or. Payer
    // mille pièces pour ne rien recevoir, c'est le genre de chose qu'un joueur
    // ne pardonne pas.
    if (demande.parchemin && !ajouterObjet(inventaire, demande.parchemin)) {
      prochainTexteClochard = t("pnj.clochard.sacPlein");
      return;
    }
    ajouterOr(inventaire, -demande.prix);
    enregistrerDon(clochard, numeroJour(temps));
    if (demande.parchemin) {
      afficherMessage(t("pnj.clochard.msgParchemin", { nom: itemDef(demande.parchemin).nom }), 3600);
    } else {
      afficherMessage(t("pnj.clochard.msgDon", { prix: demande.prix }));
    }
    prochainTexteClochard = t(`pnj.clochard.merci${palier}`);
    inventaireUI.rendre();
  }

  // Espace : parler au PNJ tout proche
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || e.repeat || enPause || combatEnCours || dialogueActif()) return;
    // Ramasser une cache de butin perdu à portée (en mine) — prioritaire sur le minage.
    if (cacheProche && !minage) { e.preventDefault(); ramasserCacheProche(); return; }
    // Miner une veine à portée (en mine, avec une pioche équipée).
    if (veineProche && !minage && aPioche()) { e.preventDefault(); commencerMinage(veineProche); return; }
    // ⚠ EN VILLE, pas « dans le quartier d'arrivée ». Depuis que la cité est
    // découpée, un `zoneActuelle !== "city"` ici rendait MUET tout PNJ d'un
    // autre quartier : l'invite « [Space] Talk » s'affichait, et Action ne
    // faisait rien. Le mobilier, lui, reste nommément attaché à "city".
    if (!enVille()) return;
    if (fanatique.proche) { e.preventDefault(); parlerAuFanatique(); }
    else if (marchand.proche) { e.preventDefault(); parlerAuMarchand(); }
    else if (forgeron.proche) { e.preventDefault(); parlerAuForgeron(); }
    else if (courtier.proche) { e.preventDefault(); parlerAuCourtier(); }
    else if (commissaire.proche) { e.preventDefault(); parlerAuCommissaire(); }
    else if (banquier.proche) { e.preventDefault(); parlerAuBanquier(); }
    else if (maitreArene.proche) { e.preventDefault(); parlerAuMaitreArene(); }
    else if (gardes.some((g) => g.proche)) {
      e.preventDefault(); parlerAuGarde(gardes.find((g) => g.proche));
    }
    else if (clochardPnj.proche) { e.preventDefault(); parlerAuClochard(); }
    else if (fontaine.proche) { e.preventDefault(); parlerALaFontaine(); }
    else if (coffreObjet.proche) { e.preventDefault(); ouvrirCoffreVille(); }
    else if (panneaux.some((p) => p.proche)) {
      e.preventDefault(); lirePanneauBatiment(panneaux.find((p) => p.proche).bat);
    }
  });

  // Les points d'intérêt : le message vient du catalogue (champ `interet`),
  // affiché une seule fois par passage (pas en boucle tant qu'on reste dessus).
  let surInteret = false;
  function verifierPointsInteret(tuile) {
    const message = tuileDef(tuile.caractere).interet;
    if (message && !surInteret) afficherMessage(message);
    surInteret = Boolean(message);
  }

  // HUD info (haut-gauche) : niveau des monstres de la zone + (en mine) les minerais
  // trouvables à l'étage avec leur % de pop. Caché là où il n'y a pas de monstres.
  // Titre + explication du TYPE d'étage de mine (biome/caverne), pour le HUD. La
  // caverne de chance prime sur le biome. Le survol du titre montre le bonus (data-tooltip).
  function infoZoneMine(z) {
    if (z.luck) return { titre: t("mine.luckTitre"), tip: t("mine.luckTip") };
    const T = {
      cristal: { titre: t("mine.cristalTitre"), tip: t("mine.cristalTip") },
      lave:    { titre: t("mine.laveTitre"),    tip: t("mine.laveTip") },
      glace:   { titre: t("mine.glaceTitre"),   tip: t("mine.glaceTip") },
      inondee: { titre: t("mine.inondeeTitre"), tip: t("mine.inondeeTip") },
    };
    return T[z.theme] ?? { titre: t("mine.deepTitre"), tip: t("mine.deepTip") };
  }

  function majHudInfo() {
    const z = zoneCourante;
    if (!Array.isArray(z.niveauMobs)) { hudInfo.hidden = true; return; }
    hudInfo.hidden = false;
    let html = "";
    // En mine : un TITRE de type de zone (biome/caverne), avec le bonus au survol.
    if (z.estMine) {
      const info = infoZoneMine(z);
      html += `<div class="hud-zone" data-tooltip="${info.tip}">${info.titre}</div>`;
    }
    // Fourchette de niveau RÉELLE : celle des monstres qui apparaissent VRAIMENT
    // (pool restreint par filtrerNiveau), pas la fourchette théorique. Honnête : si
    // l'étage ne peut sortir que du niveau 6 faute de contenu, on affiche « Lv 6 ».
    const poolNiv = filtrerNiveau((z.monstres ?? []).map(ennemiParId).filter(Boolean), z.niveauMobs);
    const nivs = poolNiv.map((d) => d.niveau ?? 1);
    const lo = nivs.length ? Math.min(...nivs) : z.niveauMobs[0];
    const hi = nivs.length ? Math.max(...nivs) : z.niveauMobs[1];
    const lvTxt = lo === hi ? t("mine.lv1", { n: lo }) : t("mine.lvRange", { lo, hi });
    html += `<div class="hud-ligne" data-tooltip="${t("mine.mobLevelTip")}">`
      + `<span class="hud-logo">${icone("armes")}</span> ${lvTxt}</div>`;
    if (z.estMine) {
      const dist = distributionMinerais(z.niveau ?? 1, z.materiaux, z.theme);
      // Liste des minerais REPLIABLE : un en-tête cliquable (⛏ Ores ▾/▸) cache ou
      // montre la liste. L'état est retenu dans les préférences (mineraisReplies).
      const replie = getPreference("mineraisReplies");
      const lignes = dist.map(e => {
        const d = itemDef(e.id);
        return `<div class="hud-min"><i class="hud-icone" style="background:${d.icone}"></i>${d.nom}<span class="hud-pct">${e.pct}%</span></div>`;
      }).join("");
      html += `<div class="hud-min-groupe${replie ? " hud-min--replie" : ""}">`
        + `<button type="button" class="hud-min-titre" id="hud-min-toggle" aria-expanded="${!replie}">`
        + `<span class="hud-min-fleche">▾</span> ${t("mine.ores")} <span class="hud-min-compte">${dist.length}</span></button>`
        + `<div class="hud-min-liste">${lignes}</div></div>`;
      // Bandeau des buffs de RUN actifs (accumulés en descendant).
      if (runActif(runProfondeur)) {
        html += `<div class="hud-run">` + resumeRun(runProfondeur)
          .map(b => `<span class="hud-run-buff" data-tooltip="${b.tip}">${b.icone}${b.texte}</span>`)
          .join("") + `</div>`;
      }
    }
    poserHtml(hudInfo, html);   // [ico:…] / [piece] → vrais dessins
    // (Re)brancher le bouton de repli après reconstruction du HTML.
    const toggle = hudInfo.querySelector("#hud-min-toggle");
    if (toggle) toggle.addEventListener("click", () => {
      setPreference("mineraisReplies", !getPreference("mineraisReplies"));
      majHudInfo();
    });
  }

  // Les portes : marcher sur une tuile-porte fait passer dans la zone reliée.
  let surPorte = false;
  let surEntreeMine = false; // idem pour l'entrée de mine `M` (évite la re-entrée immédiate)
  let surDescente = false;   // idem pour le passage de descente `>`
  function verifierPorte(tuile) {
    if (estPorte(tuile.caractere) && !surPorte && !enTransition) {
      const portail = (zoneCourante.portails || []).find(
        (p) => p.colonne === tuile.colonne && p.ligne === tuile.ligne
      );
      if (portail && zoneCourante.estMine) {
        // Sortie d'une mine : confirmation (l'étage courant n'est pas conservé).
        confirmerEnExploration(
          { titre: t("mine.leaveTitre"), message: t("mine.leaveMsg"), texteOui: t("mine.leaveOui"), texteNon: t("mine.leaveNon") },
          () => { finRunProfondeur({ vivant: true }); allerVersZone(portail.vers, portail.entree); },
        );
      } else if (portail) {
        allerVersZone(portail.vers, portail.entree);
      }
    }
    surPorte = estPorte(tuile.caractere);
  }

  // `zoneOuId` peut être un ID de zone STATIQUE (data/zones.js) OU un OBJET zone
  // déjà construit (ex. une mine générée). `assetZone` = l'id servant aux ASSETS
  // (fonds + musique de combat) ; pour une mine, c'est la zone d'origine.
  async function allerVersZone(zoneOuId, entree) {
    if (enTransition) return;
    enTransition = true;
    enPause = true;
    const villeAvant = enVille();  // pour détecter une entrée/sortie de la CITÉ
                                   // (et pas un simple passage entre deux quartiers)
    await fondu(1);                  // écran au noir
    const statique = typeof zoneOuId === "string";
    const zone = statique ? ZONES[zoneOuId] : zoneOuId;
    const assetZone = statique ? zoneOuId : (zone.assetZone ?? "city");
    carte = creerCarte(zone);
    zoneActuelle = assetZone;
    zoneCourante = zone;
    prechargerFonds(assetZone, zone);    // télécharge les fonds (biome/profondeur) pendant l'explo
    prechargerMusiquesCombat(assetZone); // idem pour les musiques de combat
    prechargerBatiments(zone);           // les grands dessins posés sur la carte
    poserHeros(heros, entree.colonne, entree.ligne);
    revelerAutour(carte, entree.colonne, entree.ligne, RAYON_VUE + (heros.visionMine ?? 0)); // découvre le point d'arrivée (mine)
    rencontres = creerRencontres();  // période de grâce fraîche dans la zone
    veines = zone.veines ?? [];      // veines minables (mine) ; vide ailleurs
    caches = zone.estMine ? spawnerCaches() : []; // caches de butin perdu (mine seulement)
    cacheProche = null;
    minage = null; veineProche = null;
    // ⚠ On RANGE les PNJ du quartier qu'on quitte. `proche` n'est remis à jour
    // que pour les PNJ du quartier où l'on est : sans ce coup de torchon, un
    // forgeron qu'on vient de quitter resterait « à portée » pour toujours, et
    // Action lui parlerait depuis l'autre bout de la ville.
    for (const p of pnjsVille) p.proche = false;
    surPorte = true;                 // on arrive : ne pas re-déclencher une porte…
    surEntreeMine = true;            // … ni une entrée de mine si on atterrit dessus
    surDescente = true;              // … ni un passage de descente
    mettreAJourCamera(camera, heros, carte, VUE.l, VUE.h);
    afficherMessage(carte.nom ? tr(`zone.${carte.nom}`, carte.nom) : carte.nom);
    majHudInfo();                    // HUD : niveau des mobs + minerais de l'étage
    const musique = zone.musique ?? null;
    if (musique) jouerMusique(musique); else arreterMusique();
    await fondu(0);                  // on rouvre l'écran
    enPause = false;
    enTransition = false;

    // SAUVEGARDE AUTO : à chaque fois qu'on ENTRE ou qu'on SORT de la cité, on
    // écrit dans le slot spécial « auto » — un filet de sécurité si le joueur
    // oublie de sauvegarder. On sauvegarde APRÈS la transition (état cohérent) et
    // seulement vers/depuis une zone STATIQUE (jamais en mine, non sérialisable ;
    // or une entrée/sortie de cité va toujours ville ↔ zone statique).
    // ⚠ On compare l'APPARTENANCE À LA CITÉ, pas l'id de zone : depuis qu'elle
    // est découpée en quartiers, aller de la Grand-Rue aux Forges ne doit PAS
    // écraser la sauvegarde auto — on n'a rien quitté.
    if (villeAvant !== enVille() && statique) {
      ecrireSlot(SLOT_AUTO, obtenirEtat());
    }
  }

  // Entrée de mine : marcher sur une tuile `M` GÉNÈRE une mine et y descend.
  // (Comme une porte, mais vers une zone FABRIQUÉE au lieu d'une zone statique.)
  function verifierEntreeMine(tuile) {
    if (tuile.caractere === "M" && !surEntreeMine && !enTransition && !zoneCourante.estMine) {
      entrerEnMine(tuile);
    }
    surEntreeMine = tuile.caractere === "M";
  }
  async function entrerEnMine(tuile) {
    const mine = genererMine({
      monstres: zoneCourante.monstres ?? ["gobelin", "gobelin-vif", "gobelin-chaman"],
      monstresProfonds: zoneCourante.monstresProfonds ?? [], // orcs/blobs : dès l'étage 2
      musique: zoneCourante.musique,   // ambiance d'explo réutilisée (Phase 1)
      assetZone: zoneActuelle,         // fonds + musique de combat de la zone d'origine
      // Sortie : on revient SUR l'entrée `M` (le garde `surEntreeMine` posé à
      // l'arrivée évite de re-rentrer aussitôt, comme pour les portes).
      retour: { vers: zoneActuelle, entree: { colonne: tuile.colonne, ligne: tuile.ligne } },
      bonusDescente: heros.descenteBonus ?? 0, // talent « Deep Experience »
    });
    runProfondeur = creerRunProfondeur(); // nouveau run : les buffs repartent de zéro
    await allerVersZone(mine, mine.depart);
    // PAS de butin à l'ENTRÉE (étage 1) : le run démarre « vide ». Le premier
    // choix de bonus arrive à la 1re DESCENTE (passage `>`), puis à chaque étage.
  }

  // Confirmation EN EXPLORATION : fige le monde le temps de répondre (sinon on
  // continuerait à marcher derrière la modale).
  function confirmerEnExploration(opts, surOui) {
    enPause = true;
    demanderConfirmation(opts, () => { enPause = false; surOui(); }, () => { enPause = false; });
  }

  // Passage de descente `>` : marcher dessus propose de descendre d'un étage
  // (plus profond = minerais plus rares). Descente IRRÉVERSIBLE (on ne remonte pas).
  function verifierDescente(tuile) {
    if (tuile.caractere === ">" && !surDescente && !enTransition && zoneCourante.estMine) {
      confirmerEnExploration(
        {
          titre: t("mine.deeperTitre"),
          message: t("mine.deeperMsg"),
          texteOui: t("mine.deeperOui"), texteNon: t("mine.leaveNon"), danger: true,
        },
        descendre,
      );
    }
    surDescente = tuile.caractere === ">";
  }
  // Caverne de chance (talent « Lucky Delver ») : proba par descente éligible +
  // options de génération (quasi aucune rencontre, énormément de minerais).
  const CHANCE_LUCK = 0.22;
  const OPTS_LUCK = { luck: true, tauxRencontre: 0.05, bonusMineraisPct: 220 };
  function descendre() {
    if (!runProfondeur) runProfondeur = creerRunProfondeur(); // filet (ne devrait pas arriver)
    // NOUVEAU FLUX (16/07/2026) : on valide la descente → on CHOISIT le butin → PUIS
    // le jeu génère l'étage suivant EN FONCTION du choix (certains butins agissent à
    // la génération : pas de monstres / plus de minerais / porte garantie).
    offrirChoixProfondeur(async (genOpts) => {
      const niveauSuivant = (zoneCourante.niveau ?? 1) + 1;
      // CAVERNE DE CHANCE (talent « Lucky Delver ») : à partir de la profondeur 3,
      // chaque descente peut (aléatoirement) tomber sur un étage LUCK — bourré de
      // minerais et quasiment sans monstres. On fusionne ses options par-dessus le
      // butin choisi (elles priment). CHANCE_LUCK = proba par descente éligible.
      const luck = heros.etageChance && niveauSuivant >= 3 && Math.random() < CHANCE_LUCK;
      const mine = genererMine({
        niveau: niveauSuivant,
        monstres: zoneCourante.monstresBase ?? zoneCourante.monstres, // base seule (pas le pool effectif)
        monstresProfonds: zoneCourante.monstresProfonds ?? [],
        musique: zoneCourante.musique,
        assetZone: zoneActuelle,
        retour: zoneCourante.retour,        // la sortie ramène toujours à l'ENTRÉE DU MONDE
        materiaux: zoneCourante.materiaux,  // même table de drop (même grotte)
        bonusDescente: heros.descenteBonus ?? 0, // talent « Deep Experience »
        ...genOpts,                          // effets du butin sur la génération
        ...(luck ? OPTS_LUCK : {}),          // caverne de chance : prime sur le reste
      });
      await allerVersZone(mine, mine.depart);
      if (luck) afficherMessage(t("mine.luckMsg"));
    });
  }

  // Propose le choix de butin AVANT de générer l'étage suivant. Modale OBLIGATOIRE :
  // le monde reste figé tant qu'on n'a pas choisi. `surGenerer(genOpts)` est appelé
  // avec les options de génération dérivées du butin (pop-monstre, chance-minerais,
  // porte). Nombre de choix = 2 + rang de « Deep Prospector » (jusqu'à 4).
  function offrirChoixProfondeur(surGenerer) {
    if (!runProfondeur) { surGenerer?.({}); return; }
    const nbChoix = heros.choixLootProfondeur ?? 2;
    const choix = tirerChoix(nbChoix);
    enPause = true; invite.hidden = true;
    ouvrirChoixProfondeur(choix, {
      surChoisir: (loot) => {
        const genOpts = {};
        if (loot.effet === "porte") {
          // « Depth Portal » : garantit une porte de descente sur l'étage à venir.
          genOpts.porteGarantie = true;
          afficherMessage(t("boon.portail"));
        } else if (loot.effet === "soin") {
          // « Ruby Dust » : soigne le héros IMMÉDIATEMENT (effet ponctuel).
          const soigne = Math.min(loot.valeur, heros.pvMax - heros.pv);
          heros.pv = Math.min(heros.pvMax, heros.pv + loot.valeur);
          afficherMessage(t("boon.rubis", { n: soigne }));
        } else if (loot.effet === "pop-monstre") {
          // « Wave of Calm » : aucun monstre sur l'étage à venir.
          genOpts.sansMonstres = true;
          afficherMessage(t("boon.calme"));
        } else if (loot.effet === "chance-minerais") {
          // « Lucky Stone » : +valeur% de minerais sur l'étage à venir.
          genOpts.bonusMineraisPct = loot.valeur;
          afficherMessage(t("boon.pierreChance", { n: loot.valeur }));
        } else {
          appliquerLoot(runProfondeur, loot);
          afficherMessage(t("boon.faveur", { nom: loot.nom, effet: etiquetteLoot(loot) }));
        }
        etageSuivant(runProfondeur);
        majHudInfo();                     // le bandeau des buffs actifs se met à jour
        enPause = false;
        surGenerer?.(genOpts);            // génère l'étage APRÈS le choix
      },
    });
  }

  // Garantit une PORTE de descente `>` sur l'étage courant (loot « Depth Portal ») :
  // si aucune n'existe, on en pose une sur une case sol d'exploration, loin du départ
  // (le sol de mine est entièrement connexe → toujours atteignable).
  function garantirPorteCourante() {
    if (!zoneCourante?.estMine || !carte) return false;
    if (carte.lignes.some((l) => l.includes(">"))) return true; // déjà une porte
    const dCol = zoneCourante.depart?.colonne ?? 2, dLig = zoneCourante.depart?.ligne ?? 2;
    const cands = [];
    for (let y = 0; y < carte.hauteur; y++) {
      for (let x = 0; x < carte.largeur; x++) {
        if (carte.lignes[y][x] !== ",") continue;          // sol d'exploration uniquement
        if (Math.hypot(x - dCol, y - dLig) < 6) continue;  // pas collé au départ
        cands.push([x, y]);
      }
    }
    if (!cands.length) return false;
    const [x, y] = cands[Math.floor(Math.random() * cands.length)];
    carte.lignes[y] = carte.lignes[y].slice(0, x) + ">" + carte.lignes[y].slice(x + 1);
    return true;
  }

  // Petite étiquette lisible de l'effet d'un loot (pour le message).
  function etiquetteLoot(loot) {
    const cles = {
      force: "boon.lblForce", gold: "boon.lblGold",
      celerite: "boon.lblCelerite", armure: "boon.lblArmure",
      agilite: "boon.lblAgilite", soin: "boon.lblSoin",
      porte: "boon.lblPorte",
    };
    return cles[loot.effet] ? t(cles[loot.effet], { v: loot.valeur }) : t("boon.lblDefaut", { v: loot.valeur });
  }

  // Fin d'un run de profondeur : verse l'or accumulé SI on sort vivant, puis
  // jette les buffs. Appelé à la sortie volontaire (porte) et — sans or — à la mort.
  function finRunProfondeur({ vivant }) {
    if (!runProfondeur) return;
    if (vivant && runProfondeur.gold > 0) {
      ajouterOr(inventaire, runProfondeur.gold);
      afficherMessage(t("mine.resurface", { n: runProfondeur.gold }));
    }
    runProfondeur = null;
    majHudInfo();
  }

  // --- Caches de butin perdu (mémoire des morts) ---------------------------
  // Où le héros se réveille après une mort : à côté du Fanatique (colonne 42,
  // rangée 15 dans le plan de la ville → on le pose deux cases à sa gauche, sur le
  // dallage). Le Fanatique le soigne (voir le handler de défaite).
  function pointReveilFanatique() {
    return { colonne: 40, ligne: 15 };
  }
  // Fait resurgir (aléatoirement) des caches de butin perdu sur l'étage de mine
  // qu'on vient de générer : chaque cache mémorisée a 1% de refaire surface, sur
  // une case de sol au hasard, loin du point d'arrivée. Renvoie les objets « cache »
  // posés sur la carte (col, lig, cacheId).
  function spawnerCaches() {
    const ids = tirerCachesEtage(mort);
    if (!ids.length || !carte) return [];
    const dCol = zoneCourante?.depart?.colonne ?? 2, dLig = zoneCourante?.depart?.ligne ?? 2;
    const cands = [];
    for (let y = 0; y < carte.hauteur; y++) {
      for (let x = 0; x < carte.largeur; x++) {
        if (carte.lignes[y][x] !== ",") continue;         // sol d'exploration uniquement
        if (Math.hypot(x - dCol, y - dLig) < 5) continue;  // pas collé au départ
        cands.push([x, y]);
      }
    }
    if (!cands.length) return [];
    return ids.map((id) => {
      const [cx, cy] = cands[Math.floor(Math.random() * cands.length)];
      return { col: cx, lig: cy, cacheId: id, t: 0 };
    });
  }
  // La cache à portée de ramassage (en mine) : la plus proche parmi les visibles.
  function cacheLaPlusProche() {
    const hx = heros.x + 32, hy = heros.y + 54;
    let best = null, bestD = 42; // même portée que le minage
    for (const c of caches) {
      if (!estVu(carte, c.col, c.lig)) continue;
      const vx = c.col * TUILE + TUILE / 2, vy = c.lig * TUILE + TUILE / 2;
      const d = Math.hypot(hx - vx, hy - vy);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  // Ramasse la cache la plus proche : rend le butin, l'efface de la mémoire (si le
  // sac a tout accueilli), l'enlève du sol. Sac plein → l'or/l'XP sont rendus mais
  // le reste des objets attend (la cache reste, on peut revenir après avoir fait de la place).
  function ramasserCacheProche() {
    const c = cacheProche;
    if (!c) return;
    const resume = ramasserCache(mort, c.cacheId, heros, inventaire);
    if (!resume) { caches = caches.filter((x) => x !== c); cacheProche = null; return; }
    const bouts = [];
    if (resume.or > 0) bouts.push(`${resume.or} [piece]`);
    if (resume.xp > 0) bouts.push(`${resume.xp} XP`);
    if (resume.objets.length) bouts.push(`${resume.objets.length} ${t(resume.objets.length > 1 ? "mine.objN" : "mine.obj1")}`);
    if (resume.complet) {
      caches = caches.filter((x) => x !== c); // butin entièrement rendu → cache disparue
      cacheProche = null;
      afficherMessage(bouts.length ? t("mine.cacheRecup", { bouts: bouts.join(", ") }) : t("mine.cacheVide"));
    } else {
      // Sac plein : le reste des objets attend dans la cache (elle reste au sol).
      afficherMessage(t("mine.cachePartiel", { detail: bouts.length ? " — " + bouts.join(", ") : "" }));
    }
    majHudInfo();
    inventaireUI.rendre();
  }
  // Dessin d'une cache : un petit sac de jute débordant de pièces, avec un halo doré
  // (plus vif à portée). Posé au centre de sa case, ses « pieds » au bas de la case.
  function dessinerCacheMine(ctx, c) {
    const cx = c.col * TUILE + TUILE / 2;
    const by = c.lig * TUILE + TUILE - 4;
    ctx.fillStyle = "rgba(0, 0, 0, 0.30)"; // ombre au sol
    ctx.beginPath(); ctx.ellipse(cx, by + 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    const proche = c === cacheProche;
    const p = (proche ? 0.55 : 0.28) + 0.18 * Math.sin((c.t || 0) * 4);
    ctx.save();
    ctx.shadowColor = `rgba(255, 207, 87, ${p})`;
    ctx.shadowBlur = proche ? 15 : 8;
    ctx.fillStyle = "#7a5a32";               // sac de jute
    ctx.beginPath();
    ctx.moveTo(cx - 11, by);
    ctx.quadraticCurveTo(cx - 15, by - 14, cx - 6, by - 17);
    ctx.lineTo(cx + 6, by - 17);
    ctx.quadraticCurveTo(cx + 15, by - 14, cx + 11, by);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#8a683c";               // col du sac
    ctx.fillRect(cx - 6, by - 22, 12, 6);
    ctx.strokeStyle = "#3a2c18"; ctx.lineWidth = 2; // lien
    ctx.beginPath(); ctx.moveTo(cx - 6, by - 16); ctx.lineTo(cx + 6, by - 16); ctx.stroke();
    ctx.fillStyle = "#f2c94c";               // pièces qui débordent
    ctx.beginPath(); ctx.arc(cx - 3, by - 23, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3, by - 24, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 1, by - 26, 2.0, 0, Math.PI * 2); ctx.fill();
  }

  // --- Minage des veines (en mine) -----------------------------------------
  function aPioche() { return Boolean(inventaire.slots.outil); }
  function veineLaPlusProche() {
    const hx = heros.x + 32, hy = heros.y + 54;
    let best = null, bestD = 42; // portée ≈ 1,3 tuile
    for (const v of veines) {
      if (!estVu(carte, v.col, v.lig)) continue; // une veine encore dans le noir n'est pas ciblable
      const vx = v.col * TUILE + TUILE / 2, vy = v.lig * TUILE + TUILE / 2;
      const d = Math.hypot(hx - vx, hy - vy);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }
  // Durée de RÉFÉRENCE d'un coup de pioche, avant la dureté du minerai et la
  // vitesse de l'outil (onglet « Général » de l'Excel).
  // Durée d'un coup de pioche à la vitesse de référence, en secondes. DOUBLÉE le
  // 09/12/2026 (elle valait 0,55) : avec une vraie animation de pioche, une
  // demi-seconde ne laissait pas le temps de VOIR le geste — le nain donnait un
  // coup de nerf. À 1,10 s les deux frappes se détachent, et le minerai a l'air
  // d'opposer une résistance. C'est un réglage d'ÉQUILIBRAGE : il allonge
  // d'autant le temps passé sur une veine (onglet « Général » de l'Excel).
  const DUREE_COUP_BASE = 1.10;

  function commencerMinage(v) {
    // VERROU DE RARETÉ : une pioche ne casse que sa rareté et une au-dessus. On
    // refuse AVANT de lancer l'animation, avec un message qui dit quoi forger —
    // sinon on frappe dans le vide sans comprendre.
    const pioche = inventaire.slots.outil;
    if (!peutMiner(pioche, v.type)) {
      afficherMessage(t("mine.tropDur", {
        minerai: itemDef(v.type)?.nom ?? v.type,
        pioche: itemDef(pioche)?.nom ?? "—",
      }));
      return;
    }
    // ⚠ `slots.outil` est un ID (une chaîne), pas un objet : le `?.id` qui traînait
    // ici valait undefined, donc la vitesse de la pioche n'était JAMAIS lue et tout
    // le monde minait à la vitesse de repli. Corrigé le 28/07/2026.
    // Il FAIT FACE à la veine qu'il attaque : frapper une paroi en regardant
    // ailleurs se voit immédiatement.
    const dxv = (v.col * TUILE + TUILE / 2) - (heros.x + 32);
    const dyv = (v.lig * TUILE + TUILE / 2) - (heros.y + 48);
    heros.direction = Math.abs(dxv) >= Math.abs(dyv) ? (dxv < 0 ? "gauche" : "droite")
                                                     : (dyv < 0 ? "haut" : "bas");
    const duree = dureeCoup(DUREE_COUP_BASE, v.type, heros.vitesseMinage);
    // LE SON SUIT L'IMAGE, et non l'inverse. Avant, une « volée » de 3 coups
    // partait en aveugle au début du minage (130 ms d'écart, décision du
    // 29/07/2026) : elle sonnait toujours pareil, que le coup dure un quart de
    // seconde ou une seconde, et ne tombait jamais sur l'image où la pioche
    // mordait. Maintenant c'est l'animation qui déclenche chaque coup, à
    // l'image près — et comme le nombre de frappes s'adapte à la durée, un
    // minerai dur résonne plus de fois qu'un minerai tendre.
    minage = { veine: v, t: 0, duree, rang: -1,
               sequence: construireSequenceMinage(heros.direction, duree) };
  }
  function avancerMinage(dt) {
    minage.t += dt;
    // L'image courante de l'animation. Quand on entre sur une image de CHOC, la
    // pioche mord : c'est là, et seulement là, qu'on joue le son.
    const seq = minage.sequence;
    const rang = Math.min(seq.images.length - 1, Math.floor(minage.t / seq.dureeImage));
    if (rang !== minage.rang) {
      minage.rang = rang;
      if (seq.impacts.has(rang)) jouerSonMinage();
    }
    if (minage.t < minage.duree) return; // encore en train de frapper
    const v = minage.veine;
    const nom = itemDef(v.type)?.nom ?? v.type;
    // Le minerai va dans le SAC (objet empilable). Sac plein → le coup ne compte pas.
    if (!ajouterObjet(inventaire, v.type, 1)) {
      afficherMessage(t("inv.sacPlein"));
      minage = null;
      return;
    }
    // COMBIEN de minerai tombe : uniquement l'EFFICACITÉ du héros (sa pioche,
    // son bonus de forge, ses bijoux). Cf. systems/minage.js. À 0 d'efficacité on
    // repart avec exactement 1 minerai — l'ancien « bonus par rareté » (10 à 35 %
    // offerts à tout le monde) et le doublement de l'Anneau de chance ont fusionné
    // dans cette stat unique, pour que la pioche soit ce qui décide du rendement.
    let qty = 1;
    const vise = minerauxParCoup(heros.efficacite || 0);
    for (let k = 1; k < vise; k++) {
      if (!ajouterObjet(inventaire, v.type, 1)) break; // sac plein : on s'arrête là
      qty++;
    }
    jouerSonMinerai();                       // le minerai tombe dans le sac
    v.coups--;
    if (v.coups <= 0) {                      // filon épuisé → il disparaît
      veines = veines.filter((x) => x !== v);
      afficherMessage(qty > 1 ? t("mine.veineEpN", { n: qty, nom }) : t("mine.veineEp1", { nom }));
    } else {
      afficherMessage(qty > 1 ? t("mine.veineN", { n: qty, nom }) : t("mine.veine1", { nom }));
    }
    minage = null;
  }

  // Le héros : en train de miner (planche et case à part) ou non.
  function dessinerLeHeros() {
    if (minage) dessinerHerosMinage(ctx, heros, minage.sequence, minage.rang);
    else dessinerHeros(ctx, heros);
  }

  // Brouillard de guerre LISSE (mine) : on peint un masque 1 px = 1 case (peindre…
  // dans carte.js) puis on l'ÉTIRE sur la carte avec le lissage → dégradés doux au
  // lieu de gros carrés noirs. Dessiné en DERNIER (par-dessus tuiles + veines + héros)
  // pour assombrir tout ce qui est loin ; le héros, lui, est toujours en pleine lumière.
  function dessinerBrouillard() {
    if (!carte.vu) return;
    const W = carte.largeur, H = carte.hauteur;
    if (!fogCanvas || fogCanvas.width !== W || fogCanvas.height !== H) {
      fogCanvas = document.createElement("canvas");
      fogCanvas.width = W; fogCanvas.height = H;
      fogCtx = fogCanvas.getContext("2d");
    }
    const ht = tuileSousLesPieds(carte, heros);
    peindreMasqueBrouillard(fogCtx, carte, ht.colonne, ht.ligne);
    const liss = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;                          // le masque, lui, est lissé…
    ctx.drawImage(fogCanvas, 0, 0, W, H, 0, 0, W * TUILE, H * TUILE);
    ctx.imageSmoothingEnabled = liss;                          // … on rend le réglage d'origine (sprites nets)
  }

  // LE LAPIN BLANC (rencontre spéciale rare) : en mine, à partir de la profondeur
  // LAPIN_PROF_MIN, chaque rencontre a LAPIN_CHANCE de se transformer en une
  // rencontre de LAPINS SEULS (jamais mêlés à d'autres créatures). Ils apparaissent
  // TOUS au stade 1 (gentil, 1 PV) ; le combat les fait évoluer (cf. systems/combat.js).
  const LAPIN_CHANCE = 0.04;   // ~4% des rencontres éligibles
  const LAPIN_PROF_MIN = 4;    // dès l'étage 4 (le lapin est de niveau 7)
  const TOUR_CHANCE = 0.03;    // ~3% des rencontres éligibles (boss rare)
  const TOUR_PROF_MIN = 5;     // dès l'étage 5 (la tour de siège est de niveau 8)
  // Taille du groupe de lapins : surtout 1, parfois 2, rarement 3.
  function composerLapins() {
    const r = Math.random();
    const n = r < 0.70 ? 1 : r < 0.92 ? 2 : 3;
    return Array.from({ length: n }, () => ennemiParId("lapin-stage1"));
  }

  // Les rencontres : sur les tuiles de souterrain, un monstre invisible surgit.
  // Butin de fin de combat : on CALCULE tout (or, XP, objets) sans l'appliquer, puis
  // on l'affiche dans la fenêtre centrée ; le joueur ramasse (clic / Espace). Le monde
  // reste figé (enPause) tant qu'il n'a pas fini. Partagé par toutes les victoires.
  function ouvrirFenetreButin(defs) {
    let or = 0, xp = 0;
    const items = [];
    for (const e of defs) {
      const butin = tirerButin(e);
      or += butin.or;
      xp += e.xp || 0;
      items.push(...butin.objets);
    }
    ouvrirButin({ or, xp, items });
  }

  // XP des ennemis ABATTUS, même si le combat ne s'est pas terminé par une victoire :
  // on a tué, on garde l'expérience. Les définitions finales (`defs`) et l'instantané
  // d'état (`infos.ennemis`) sont deux listes PARALLÈLES — même index = même ennemi —,
  // donc un mort est simplement une case dont les PV sont tombés à 0 ou moins.
  function xpDesTues(defs, infos) {
    const etats = infos?.ennemis ?? [];
    let xp = 0;
    defs.forEach((d, i) => { if ((etats[i]?.pv ?? 1) <= 0) xp += d?.xp || 0; });
    return xp;
  }

  // Même fenêtre, mais avec un butin DÉJÀ CONNU. Sert à tout gain qui ne vient pas
  // d'un combat gagné — le cadeau du Fou du roi, par exemple : il n'y a pas eu un
  // seul coup échangé, mais on doit quand même VOIR ce qu'on empoche.
  function ouvrirButin({ or = 0, xp = 0, items = [], titreCle = "combat.victoire" }) {
    // L'XP est appliquée TOUT DE SUITE (le héros est à jour pour la suite) ; on
    // mémorise l'état d'avant pour que la fenêtre REJOUE la montée animée (barre
    // d'XP qui se remplit + éclats dorés au passage de niveau).
    const xpAvant = heros.xp, niveauAvant = heros.niveau;
    const niveaux = gagnerXp(heros, xp);
    // On ouvre l'inventaire À CÔTÉ du butin (place restante + organisation).
    document.body.classList.add("en-butin");
    inventaireUI.ouvrir();
    butinUI.ouvrir({ or, xp, items, titreCle, xpAnim: { niveauDepart: niveauAvant, xpDepart: xpAvant, gain: xp } }, {
      // Range JUSQU'À `n` exemplaires et dit combien sont entrés. Un rangement
      // partiel est normal : la fenêtre de butin garde le reste en attente (on
      // peut faire de la place dans le sac ouvert à côté, puis reprendre).
      prendre: (id, n = 1) => {
        const mis = rangerObjets(inventaire, id, n);
        if (mis > 0) inventaireUI.rendre();       // les objets apparaissent tout de suite
        return mis;
      },
      surFin: () => {
        ajouterOr(inventaire, or); // l'XP, elle, a déjà été appliquée (montée animée)
        if (niveaux > 0) afficherMessage(t("msg.niveauGagne", { niveau: heros.niveau, n: niveaux }));
        document.body.classList.remove("en-butin");
        inventaireUI.fermer();
        enPause = false;
      },
    });
  }

  // LA MORT : on se réveille en ville, PRÈS DU FANATIQUE, qui nous soigne. La Mort
  // prélève son tribut (½ XP en cours, ½ du sac au hasard, 30 % de l'or) → une CACHE
  // de butin perdu qui pourra resurgir dans les profondeurs (systems/mort.js).
  // L'équipement porté est épargné. Commun à tous les combats.
  function finirSurDefaite() {
    const cache = appliquerMort(mort, heros, inventaire);
    finRunProfondeur({ vivant: false }); // buffs + or de run PERDUS
    heros.pv = heros.pvMax;              // le Fanatique nous soigne (pour l'instant)
    const bouts = [];
    if (cache) {
      if (cache.or > 0) bouts.push(`${cache.or} [piece]`);
      if (cache.xp > 0) bouts.push(`${cache.xp} XP`);
      if (cache.objets.length) bouts.push(`${cache.objets.length} ${t(cache.objets.length > 1 ? "mine.objN" : "mine.obj1")}`);
    }
    afficherMessage(cache && bouts.length
      ? t("mine.mortCache", { bouts: bouts.join(", ") })
      : t("mine.mortVide"));
    allerVersZone("city", pointReveilFanatique()); // réveil près du Fanatique
  }

  // ----- LE FOU DU ROI ------------------------------------------------------
  //
  // Le COMBAT COMMENCE D'ABORD, comme n'importe quelle rencontre : on voit contre
  // qui on se bat. Une seconde plus tard, le Fou coupe la bagarre pour proposer son
  // marché (500 🪙, puis 2 000, puis 10 000) : le dialogue s'affiche PAR-DESSUS le
  // combat, qui reste GELÉ — aucune action possible tant qu'on n'a pas répondu.
  //   • ACCEPTER (et avoir la somme) → il empoche, le combat se termine sans coup
  //     férir. Au 3e paiement seulement, il récompense la crédulité (XP + gemmes).
  //   • REFUSER, ou NE PAS AVOIR LA SOMME → le combat reprend, avec UN SEUL tour
  //     pour l'abattre (fuiteApresToursHeros). Touché sans être tué, il file en
  //     volant 200 🪙 ; intact, il s'éclipse sans rien. Abattu, il lâche son trésor
  //     et ne revient plus.
  // Une fois qu'il a récompensé, il ne propose plus rien : il annonce sa rancune et
  // le combat reprend — mais cette fois il reste, et il cogne à 60.
  const DELAI_MARCHE_FOU = 1000; // ms de combat visible avant que le marché s'invite

  async function rencontrerFouDuRoi() {
    enPause = true;
    invite.hidden = true;
    await lancerCombatDuFou();
    combatEnCours?.setPause(true);   // gelé dès la 1re image : on regarde, on ne joue pas
    await new Promise((r) => setTimeout(r, DELAI_MARCHE_FOU));
    if (combatEnCours) ouvrirMarcheDuFou();
  }

  // Le marché, joué par-dessus le combat gelé.
  function ouvrirMarcheDuFou() {
    const prix = prixFou(fou);
    if (!fouProposeMarche(fou)) {           // il a déjà donné son cadeau : plus de marché
      ouvrirDialogue({
        nom: t("fou.nom"),
        texte: [t("fou.rancune")],
        choix: [{ texte: t("fou.refuser"), action: () => {} }],
      }, () => reprendreCombatDuFou());
      return;
    }
    ouvrirDialogue({
      nom: t("fou.nom"),
      texte: [t("fou.offre1"), t("fou.offre2", { prix })],
      choix: [
        { texte: t("fou.accepter", { prix }), action: () => payerLeFou(prix) },
        { texte: t("fou.refuser"), action: () => reprendreCombatDuFou() },
      ],
    }, () => {});
  }

  // Le marché a échoué (refus, ou bourse trop légère) : le combat gelé repart.
  function reprendreCombatDuFou() {
    if (!combatEnCours) return;
    afficherMessage(t(fou.recompense ? "fou.duelRancune" : "fou.duel"));
    combatEnCours.setPause(false);
  }
  // Le marché est conclu : il empoche et s'en va, il n'y a plus rien à combattre.
  // `cadeau` (optionnel) : le butin à MONTRER une fois le combat refermé. Il ne peut
  // pas s'afficher tout de suite — l'écran de combat est encore là — donc on le met
  // de côté et surFin ouvre la fenêtre de butin quand la scène est rendue.
  let cadeauDuFou = null;
  function finirMarcheDuFou(cadeau = null) {
    cadeauDuFou = cadeau;
    combatEnCours?.conclure("depart-monstre");
  }

  // On accepte le marché : l'or part VRAIMENT. Sans la somme, il n'attend pas —
  // c'est exactement comme un refus, le combat reprend.
  function payerLeFou(prix) {
    if (inventaire.or < prix) {
      ouvrirDialogue({
        nom: t("fou.nom"),
        texte: [t("fou.pasAssez", { prix })],
        choix: [{ texte: t("pnj.magnar.partir"), action: () => {} }],
      }, () => reprendreCombatDuFou());
      return;
    }
    inventaire.or -= prix;
    inventaireUI.rendre();
    const cadeau = payerFou(fou); // true si c'était le 3e paiement → il récompense
    if (!cadeau) {
      afficherMessage(t("fou.moqueMsg", { prix }));
      ouvrirDialogue({
        nom: t("fou.nom"),
        texte: [t("fou.moque")],
        choix: [{ texte: t("pnj.magnar.partir"), action: () => {} }],
      }, () => finirMarcheDuFou());
      return;
    }
    // 3e paiement : LE CADEAU. Il passe par la FENÊTRE DE BUTIN, comme après une
    // victoire : il n'y a pas eu un seul coup échangé, mais 50 000 XP et quatre piles
    // de ressources rares méritent d'être VUES (et ramassées une par une, ce qui laisse
    // au joueur le temps de faire de la place dans son sac).
    afficherMessage(t("fou.cadeauMsg", { xp: CADEAU_FOU.xp }));
    const objets = [];
    for (const o of CADEAU_FOU.objets) {
      for (let i = 0; i < o.n; i++) objets.push(o.id);
    }
    ouvrirDialogue({
      nom: t("fou.nom"),
      texte: [t("fou.cadeau1"), t("fou.cadeau2"), t("fou.adieu")],
      choix: [{ texte: t("pnj.magnar.partir"), action: () => {} }],
    }, () => finirMarcheDuFou({ xp: CADEAU_FOU.xp, items: objets }));
  }

  // Le combat lui-même, avec sa règle du tour unique.
  async function lancerCombatDuFou() {
    // Deux combats très différents selon le moment de l'histoire :
    //  • tant qu'il marchandait → il FUIT au 2e tour et n'a même pas le temps de
    //    frapper (attaque 0) : c'est une course contre la montre, pas une bagarre ;
    //  • après le cadeau (la RANCUNE) → il reste, et il cogne à 60 par attaque.
    const base = ennemiParId("fou-du-roi");
    const rancune = fou.recompense;
    const def = rancune
      ? { ...base, attaque: ATTAQUE_RANCUNE, fuiteApresToursHeros: 0 }
      : base;
    await flashCombat();
    // Pas de message de duel ici : il n'a de sens qu'au moment où la bagarre
    // DÉMARRE VRAIMENT, c'est-à-dire quand le marché a échoué (reprendreCombatDuFou).
    combatEnCours = demarrerCombat({
      ctx, heros, inventaire, planches, ennemis: [def], maitrise,
      bonusRun: bonusCombatRun(runProfondeur),
      fond: fondCombat(zoneActuelle, zoneCourante),
      surPause: () => menu.ouvrir({ sansSauvegarde: true }),
      surFin: (resultat, ennemisFinaux, infos) => {
        combatEnCours = null;
        const ambiance = zoneCourante?.musique ?? null;
        if (ambiance) jouerMusique(ambiance); else arreterMusique();
        if (resultat === "defaite") {
          finirSurDefaite();
          return;
        }
        if (resultat === "depart-monstre") {
          // Marché conclu : il repart avec l'or, sans un coup échangé.
          rencontres = creerRencontres(); // pas de re-rencontre immédiate
          // Au 3e paiement il a laissé un cadeau : on l'ouvre comme un butin de
          // victoire (c'est ce qui rend enPause à false une fois le sac rempli).
          if (cadeauDuFou) { const c = cadeauDuFou; cadeauDuFou = null; ouvrirButin(c); return; }
          enPause = false;
          return;
        }
        if (resultat === "fuite-monstre") {
          // Il s'échappe. L'a-t-on entamé ? Alors il se paie sur la bête.
          const lui = infos?.ennemis?.find((e) => e.id === "fou-du-roi");
          const touche = lui && lui.pv < lui.pvMax;
          if (touche) {
            const vole = Math.min(VOL_FOU, inventaire.or);
            inventaire.or -= vole;
            inventaireUI.rendre();
            afficherMessage(t("fou.fuiteVol", { vol: vole }));
          } else {
            afficherMessage(t("fou.fuiteRien"));
          }
          rencontres = creerRencontres(); // pas de re-rencontre immédiate
          enPause = false;
          return;
        }
        if (resultat === "fuite") {        // c'est le HÉROS qui a fui
          rencontres = creerRencontres();
          afficherMessage(t("msg.fui"));
          enPause = false;
          return;
        }
        // VICTOIRE : il ne reviendra plus, et son trésor est garanti (butinFixe).
        tuerFou(fou);
        afficherMessage(t("fou.tue"));
        ouvrirFenetreButin(ennemisFinaux ?? [def]);
      },
    });
  }

  // Flash façon FF9, puis bascule sur l'écran de combat.
  async function declencherRencontre() {
    // Le groupe est composé à partir des monstres de la ZONE courante : taille
    // (30/30/20/15/5) et types tirés au sort, range placés à l'arrière. Si la
    // zone n'a aucun monstre déclaré, pas de combat.
    // Tirage prioritaire du Lapin blanc (rencontre dédiée, jamais mélangée). Dans une
    // CAVERNE DE CHANCE, sa probabilité est TRIPLÉE (on y croise le lapin bien plus souvent).
    // LE FOU DU ROI passe AVANT tout le reste : il peut surgir à n'importe quelle
    // profondeur (aucun plancher, contrairement au lapin et à la tour), tant qu'il
    // est en vie. Sa rencontre a son propre déroulé (marché, puis éventuel combat).
    if (zoneCourante?.estMine && fouDisponible(fou) && Math.random() < CHANCE_FOU) {
      await rencontrerFouDuRoi();
      return;
    }
    const chanceLapin = LAPIN_CHANCE * (zoneCourante?.luck ? 3 : 1);
    const lapin = zoneCourante?.estMine && (zoneCourante.niveau ?? 1) >= LAPIN_PROF_MIN
      && Math.random() < chanceLapin;
    // Tour de siège gobeline (boss rare, TOUJOURS seule) : dès l'étage 5.
    const tour = !lapin && zoneCourante?.estMine && (zoneCourante.niveau ?? 1) >= TOUR_PROF_MIN
      && Math.random() < TOUR_CHANCE;
    // Le pool de monstres est restreint au niveau AFFICHÉ (filtrerNiveau, via opts).
    const ennemis = tour
      ? [ennemiParId("tour-de-siege-gobeline")]
      : lapin
      ? composerLapins()
      : composerGroupe(zoneCourante?.monstres, { niveauMobs: zoneCourante?.niveauMobs });
    if (ennemis.length === 0) return;
    enPause = true;                 // le monde se fige pendant le flash
    await flashCombat();
    combatEnCours = demarrerCombat({
      ctx, heros, inventaire, planches, ennemis, maitrise,
      bonusRun: bonusCombatRun(runProfondeur), // buffs de run (force/célérité/armure)
      fond: fondCombat(zoneActuelle, zoneCourante), // fond tiré selon le biome/la profondeur
      // Échap en combat : ouvre le menu pause (réglages son), SANS Save/Load.
      surPause: () => menu.ouvrir({ sansSauvegarde: true }),
      surFin: (resultat, ennemisFinaux, infos) => {
        combatEnCours = null;
        if (resultat === "defaite") {
          finirSurDefaite();
        } else if (resultat === "fuite") {
          // Fuite réussie : ni or ni butin — on a détalé sans fouiller les corps.
          // Mais l'XP des ennemis qu'on a ABATTUS avant de filer est acquise : ces
          // monstres-là sont bien morts de notre main. Si on n'en a tué aucun, rien
          // ne s'affiche. On restaure l'ambiance de la zone et on rafraîchit la
          // période de grâce des rencontres pour ne pas être re-happé aussitôt.
          const ambiance = zoneCourante?.musique ?? null;
          if (ambiance) jouerMusique(ambiance); else arreterMusique();
          rencontres = creerRencontres();
          afficherMessage(t("msg.fui"));
          const xpTues = xpDesTues(ennemisFinaux ?? ennemis, infos);
          if (xpTues > 0) {
            // Même fenêtre que la victoire (barre d'XP animée), titrée « Repli ».
            // C'est elle qui rendra la main au monde (enPause) à la fermeture.
            ouvrirButin({ xp: xpTues, titreCle: "combat.repli" });
          } else {
            enPause = false; // IMPORTANT : le monde était figé (ligne ~655) → on le relance
          }
        } else {
          // Fin de la baston : on quitte la musique de combat pour revenir à
          // l'ambiance d'exploration de la zone (silence si elle n'en a pas).
          const ambiance = zoneCourante?.musique ?? null;
          if (ambiance) jouerMusique(ambiance); else arreterMusique();
          // Victoire : butin + XP dans la fenêtre centrée (cf. ouvrirFenetreButin).
          // Butin/XP calculés sur les définitions FINALES (après évolutions — ex. le
          // Lapin blanc arrivé au stade 3 lâche le gros or + la chance de Ring of Luck).
          ouvrirFenetreButin(ennemisFinaux ?? ennemis);
        }
      },
    });
  }

  // La barre de menu (bas-droite, façon RPG) : raccourcis vers les écrans. Chaque
  // bascule vérifie elle-même si l'action est possible (combat, etc.). Sa
  // visibilité est gérée par image dans la boucle (cachée en combat / écran ouvert).
  const barreMenu = document.getElementById("barre-menu");
  document.getElementById("barre-inv").addEventListener("click", basculerInventaire);
  document.getElementById("barre-talents").addEventListener("click", basculerTalents);
  document.getElementById("barre-deck").addEventListener("click", basculerDeck);
  document.getElementById("barre-menu-pause").addEventListener("click", () => {
    if (combatEnCours || dialogueActif() || enPause) return;
    menu.ouvrir();
  });

  lancerBoucle({
    mettreAJour(dt) {
      // L'HORLOGE ÉCONOMIE (marché + bâtiments + cycle jour/nuit) tourne EN
      // PERMANENCE — le temps de Brütàl s'écoule toujours. SEULE la mise en PAUSE
      // (menu Échap) la fige : c'est LE bouton « stop » quand on s'absente.
      // Dialogues, inventaire, Forge, HV, enchères, écran bâtiment : le temps y
      // continue d'avancer. Pas d'abus d'AFK possible : la trésorerie des
      // bâtiments est PLAFONNÉE, le marché est anti-exploit AU MOMENT de l'échange,
      // et une annonce vendue ne PAIE PAS toute seule (on va la récolter à l'HV).
      if (!menuPauseOuvert) {
        for (const v of tickMarche(marche, dt)) {
          afficherMessage(t("msg.venteHV", { nom: itemDef(v.id)?.nom ?? v.id, prix: v.prix }));
        }
        // Les BÂTIMENTS produisent sur la MÊME horloge de jeu actif que le marché.
        // Le talent « Tax Collector » encaisse l'or automatiquement (coffre plein).
        for (const e of tickBatiments(batiments, dt, { collecteurImpot: heros.collecteurImpot, inv: inventaire })) {
          const nom = BATIMENTS[e.id]?.nom ?? e.id;
          if (e.type === "impot") afficherMessage(t("msg.impot", { nom, montant: e.montant }));
          else if (e.type === "versement" && !heros.collecteurImpot) afficherMessage(t("msg.versement", { nom, montant: e.montant }));
          else if (e.type === "plein") afficherMessage(t("msg.tresorPlein", { nom }));
        }
        // Le CYCLE JOUR/NUIT avance aussi en jeu actif. À la tombée du soir, la
        // cloche des enchères sonne (elle ne parle qu'aux nobles).
        for (const e of tickTemps(temps, dt)) {
          if (e.type === "soir") {
            afficherMessage(heros.noblesse ? t("msg.soirCloche") : t("msg.soir"));
          } else if (e.type === "aube") {
            afficherMessage(t("msg.aube", { n: numeroJour(temps) }));
          }
        }
        // Dépôt du joueur non assisté : quand la fenêtre d'entrée de SA vente est
        // passée sans qu'il soit venu, l'objet est vendu HORS ÉCRAN (même modèle
        // de salle) et l'or attend chez Magnar.
        if (encheres.depots.length && !enchereActive()) {
          const jour = numeroJour(temps);
          const restants = [];
          for (const d of encheres.depots) {
            const rate = jour > d.jour ||
              (jour === d.jour && positionCycle(temps) >= DUREE_JOUR + FENETRE_ENTREE && encheres.derniereVenteJouee < jour);
            if (rate) {
              const resultat = resoudreHorsEcran(lotDepot(d));
              encheres.aRecuperer.or += resultat.prix;
              afficherMessage(t("msg.venteAuto", { nom: itemDef(d.id)?.nom ?? d.id, prix: resultat.prix }));
            } else {
              restants.push(d);
            }
          }
          encheres.depots = restants;
        }
      }
      // La barre de menu n'est visible qu'en exploration libre (pas en combat,
      // pas quand un écran/menu est ouvert).
      barreMenu.hidden = Boolean(combatEnCours) || enPause;
      hudInfo.hidden = Boolean(combatEnCours) || enPause || !Array.isArray(zoneCourante.niveauMobs);
      // Le cadran jour/nuit : visible en exploration libre (comme la barre de menu),
      // redessiné à l'heure courante (le cycle avance en jeu actif).
      const horlogeVisible = !combatEnCours && !enPause;
      montrerHorloge(horlogeVisible);
      if (horlogeVisible) dessinerHorloge(temps);
      const enMine = Boolean(zoneCourante.estMine);
      hudEtage.hidden = Boolean(combatEnCours) || enPause || !enMine;
      if (enMine) hudEtage.textContent = t("mine.etage", { n: zoneCourante.niveau ?? 1 });
      // Bulle de minerai masquée hors mine / en combat / en pause
      if (Boolean(combatEnCours) || enPause || !enMine) veineLabel.hidden = true;
      // Pendant un combat, c'est lui qui pilote tout (le monde est figé)
      if (combatEnCours) { combatEnCours.mettreAJour(dt); return; }
      if (enPause) return;          // figé : menu ouvert ou transition en cours
      majEffetsCarte(dt);           // aure de soin, textes flottants
      avancerLueurs(dt);            // battement des lueurs de minerai
      // Minage en cours : le héros est FIGÉ le temps du coup de pioche.
      if (minage) avancerMinage(dt);
      else mettreAJourHeros(heros, clavier, dt, carte, obstaclesVille());
      const tuile = tuileSousLesPieds(carte, heros);
      revelerAutour(carte, tuile.colonne, tuile.ligne, RAYON_VUE + (heros.visionMine ?? 0)); // brouillard : on éclaire autour de soi (+ talent Miner's Sight)
      verifierPointsInteret(tuile);
      verifierPorte(tuile);
      verifierEntreeMine(tuile); // marcher sur `M` descend dans une mine générée
      verifierDescente(tuile);   // marcher sur `>` descend d'un étage (en mine)
      if (!minage && !heros.sansRencontre && avancerRencontres(rencontres, tuile, heros.evasionRencontre || 0, zoneCourante.tauxRencontre ?? 1)) {
        // Musique lancée immédiatement — au tout premier instant où le jeu sait
        // qu'une rencontre a lieu, avant même le flash ou la composition du groupe.
        const mc = musiqueCombat(zoneActuelle);
        if (mc) jouerMusiqueFichier(mc);
        declencherRencontre();
      }
      // Les PNJ du quartier où l'on est — dans N'IMPORTE quel quartier. Seul le
      // moine erre : les autres sont plantés, d'où le terrain en plus pour lui.
      for (const p of pnjsIci()) {
        mettreAJourPnj(p, dt, heros, p.errance ? terrainLibrePour(p) : null);
      }
      // ⚠ LE `proche` SE REMET À FAUX QUAND ON CHANGE DE QUARTIER. Il ne se
      // recalculait QUE dans la Grand-Rue : en sortant, le coffre restait
      // « proche » pour toujours, et l'invite affichait « Open » devant le
      // panneau d'un commerce à l'autre bout de la ville.
      for (const o of [fontaine, coffreObjet]) {
        o.proche = zoneActuelle === "city"
          && Math.abs((heros.x + 32) - o.cx) < 46
          && Math.abs((heros.y + 54) - o.solY) < 46;
        if (zoneActuelle === "city") o.t += dt;
      }
      for (const pan of panneaux) {
        pan.proche = pan.zone === zoneActuelle
          && Math.abs((heros.x + 32) - pan.cx) < 46
          && Math.abs((heros.y + 54) - pan.solY) < 46;
        if (pan.zone === zoneActuelle) pan.t += dt;
      }
      // Veine minable la plus proche (en mine) → surbrillée en doré (dessinerVeine).
      veineProche = (zoneCourante.estMine && !minage) ? veineLaPlusProche() : null;
      // Caches de butin perdu (en mine) : anime leur halo + repère la plus proche.
      if (zoneActuelle !== "city") for (const c of caches) c.t += dt;
      cacheProche = (zoneCourante.estMine && !minage) ? cacheLaPlusProche() : null;
      // L'invite « parler » s'affiche quand on est à portée d'un PNJ / de la
      // fontaine / du panneau de la scierie (où « Read » remplace « Talk »). En mine,
      // elle s'affiche aussi à portée d'une cache de butin perdu (« Take »).
      const presPnj = pnjsIci().some((p) => p.proche)
        || (zoneActuelle === "city" && fontaine.proche);
      const panneauProche = panneaux.some((p) => p.proche);
      const inviteVille = enVille()
        && (presPnj || panneauProche
            || (zoneActuelle === "city" && coffreObjet.proche));
      invite.hidden = !(inviteVille || cacheProche);
      if (!invite.hidden) {
        invite.textContent = cacheProche ? "[Space] Take"
          : presPnj ? "[Space] Talk"
          : coffreObjet.proche ? "[Space] Open" : "[Space] Read";
      }
      mettreAJourCamera(camera, heros, carte, VUE.l, VUE.h);
      // Bulle flottante du minerai : positionnée en CSS au-dessus de la veine
      if (veineProche) {
        const wx = veineProche.col * TUILE + TUILE / 2;
        const wy = veineProche.lig * TUILE;
        const rect = canvas.getBoundingClientRect();
        const sx = rect.left + (wx - camera.x) * (rect.width / VUE.l);  // VUE = repère logique
        const sy = rect.top  + (wy - camera.y) * (rect.height / VUE.h);
        veineLabel.textContent = itemDef(veineProche.type)?.nom ?? veineProche.type;
        veineLabel.style.left = sx + "px";
        veineLabel.style.top  = sy + "px";
        veineLabel.hidden = false;
      } else {
        veineLabel.hidden = true;
      }
      alerteVie(heros.pv / heros.pvMax); // liseré rouge si la vie est basse
    },
    dessiner() {
      if (combatEnCours) { combatEnCours.dessiner(); return; } // la scène de combat (gère son propre repère)
      ctx.setTransform(RES, 0, 0, RES, 0, 0); // repère logique 960×540, rendu à RES×
      ctx.fillStyle = "#0b0a08";
      ctx.fillRect(0, 0, VUE.l, VUE.h);
      ctx.save();
      // Tout est dessiné dans le repère du monde, décalé par la caméra
      ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
      dessinerCarte(ctx, carte, camera, VUE.l, VUE.h);
      // En VILLE (n'importe quel quartier). Profondeur : on dessine du plus
      // « haut » (pieds les plus en arrière) au plus « bas ».
      if (enVille()) {
        const acteurs = [
          // Les grands dessins posés sur la carte (images/batiments/) : ils
          // entrent dans le MÊME tri que les PNJ, c'est ce qui permet de passer
          // derrière eux. Cf. jeu/world/batiments.js.
          // (la nuit, leurs feux éclairent plus fort)
          ...acteursBatiments(ctx, zoneCourante, phase(temps) === "nuit", carte),
          ...pnjsIci().map((p) => ({ pieds: piedsPnj(p), dessiner: () => dessinerPnj(ctx, p) })),
          { pieds: heros.y + 54, dessiner: () => dessinerLeHeros() },
        ];
        // Le panneau d'un commerce à vendre, devant son bâtiment, dans SON
        // quartier. Il entre dans le tri comme tout le reste.
        for (const pan of panneauxIci()) acteurs.push(
          { pieds: pan.solY, dessiner: () => dessinerPanneauBatiment(ctx, pan, pan.bat, pan.label) });
        // Le mobilier du quartier d'arrivée : il n'existe que là.
        if (zoneActuelle === "city") acteurs.push(
          { pieds: fontaine.solY, dessiner: () => dessinerFontaine(ctx, fontaine) },
          { pieds: coffreObjet.solY, dessiner: () => dessinerCoffre(ctx, coffreObjet) },
        );
        // D'ABORD LA COUCHE, ENSUITE LA PROFONDEUR. Le héros, les PNJ et le
        // mobilier n'ont pas de couche : ils sont donc en 0, et un décor posé
        // en −1 passe toujours derrière eux, en +1 toujours devant (cf.
        // jeu/world/batiments.js).
        acteurs.sort((a, b) => (a.couche ?? 0) - (b.couche ?? 0) || a.pieds - b.pieds);
        for (const a of acteurs) a.dessiner();
        // Le SEUIL des portes, EN DERNIER et en transparence : il doit se voir
        // par-dessus le corps de garde qui recouvre la case (cf. world/carte.js).
        dessinerSeuils(ctx, carte, camera, VUE.l, VUE.h,
                       { x: heros.x + 32, y: heros.y + 54 });
      } else if (veines.length || caches.length) {
        // En mine : veines + caches + héros, triés par profondeur (pieds) pour le
        // chevauchement. Un élément encore sous le brouillard n'est pas dessiné
        // (on le découvre en explorant).
        // ⚠ PENDANT LE MINAGE, LE HÉROS PASSE AU-DESSUS DE TOUT. Le tri par
        // profondeur est la bonne règle quand on se promène — ce qui est plus bas
        // à l'écran est plus près, donc devant. Mais en minant un filon situé
        // SOUS le héros, cette règle dessinait le caillou PAR-DESSUS le coup de
        // pioche : on voyait le rocher recouvrir l'élan, les éclats et la pioche.
        // Or l'animation EST l'action du moment, c'est elle qu'on regarde. On lui
        // donne donc une profondeur infinie le temps du coup : elle passe devant.
        const acteurs = [
          ...veines.filter((v) => estVu(carte, v.col, v.lig))
            .map((v) => ({ pieds: v.lig * TUILE + TUILE, dessiner: () => dessinerVeine(ctx, v, v === veineProche) })),
          ...caches.filter((c) => estVu(carte, c.col, c.lig))
            .map((c) => ({ pieds: c.lig * TUILE + TUILE, dessiner: () => dessinerCacheMine(ctx, c) })),
          { pieds: minage ? Infinity : heros.y + 54, dessiner: () => dessinerLeHeros() },
        ];
        acteurs.sort((a, b) => a.pieds - b.pieds);
        for (const a of acteurs) a.dessiner();
      } else {
        dessinerLeHeros();
      }
      dessinerEffetsCarte(ctx); // aure de soin, textes flottants — repère MONDE
      dessinerBrouillard(); // par-dessus tout : assombrit le lointain en dégradé (mine)
      // Barre de minage sous les pieds du héros — toujours visible, par-dessus brouillard et décors
      if (minage) {
        const prog = Math.min(1, minage.t / minage.duree);
        const bw = 40, bh = 4;
        const bx = heros.x + 32 - bw / 2;
        const by = heros.y + 66; // 2 px sous le sprite (64 px de hauteur)
        ctx.fillStyle = "#120f0c"; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = "#2d2620"; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "#ffcf57"; ctx.fillRect(bx, by, Math.round(bw * prog), bh);
      }
      ctx.restore();
    },
  });
}

// L'écran de combat : la mise en scène (dessinée dans le canvas) + les cartes
// et boutons (en HTML, par-dessus). La logique pure est dans systems/combat.js.
//
// Combat à PLUSIEURS ennemis : chacun a son sprite, sa barre de vie (chiffrée),
// ses états et son intention. Les cartes d'attaque visent UNE cible :
//   - au clavier : on « arme » la carte (Espace), puis on choisit la cible avec
//     les flèches (une flèche rouge animée pointe la cible), Espace confirme,
//     Échap annule.
//   - à la souris : on tire la carte vers le monstre. Un RÉTICULE rouge (croix +
//     rond) suit le pointeur ; le monstre visé s'illumine en jaune et sa barre de
//     vie clignote. On lâche sur lui pour jouer la carte.
//
// On renvoie { mettreAJour(dt), dessiner() } : la boucle principale appelle ces
// deux fonctions tant que le combat est actif.

import {
  creerCombat, jouerCarte, degatsSurchauffe, necessiteCiblage,
  ennemiVivant, agirEnnemi, commencerTourHeros, finirTourHeros, avancerInitiative,
  simulerFile, ratioInitiativeHeros, ratioInitiativeEnnemi, cibleSoinVerrou,
  appliquerResultatAleatoire, fuirCombat, GEL_EXPLOSION,
} from "../systems/combat.js";
import { poserTexte, dessinerTexteIcone, largeurTexteIcone } from "./icones.js";

// Taille des icônes DESSINÉES AU CANVAS pendant le combat (intentions des
// monstres, nombres flottants) : celle du texte qu'elles accompagnent, pour
// qu'elles se posent dans la phrase comme un caractère de plus.
const TAILLE_ICO_COMBAT = 11;
// Les PASTILLES d'état sont minuscules (17×10 px, police 7) : l'icône y descend
// à 8 px. En dessous elle n'est plus qu'une tache — c'est la limite basse.
const TAILLE_ICO_ETAT = 8;
import { cartesEquipees, slotsOccupes } from "../systems/inventaire.js";
import { setsActifs, bonusSet, texteBonusSet, itemDef, comboArmeActif } from "../data/items.js";
import { forceQualite } from "../data/recettes.js";
import { bonusTalents } from "../systems/talents.js";
import { STATS_HEROS_BASE } from "../data/heros_base.js"; // agilité de base (échelle des vitesses)
import { incrementerMaitrise } from "../systems/maitrise.js";
import { dessinerCaseEchelle } from "../core/sprites.js";
import { police } from "../core/texte.js"; // polices centrales (cf. core/texte.js)
import { cheminArrondi, RAYON } from "../core/style.js"; // coins arrondis centraux (cf. core/style.js)
import { garnirCarte } from "./carte.js";
import { t } from "../systems/langue.js";
import { alerteVie } from "./effets.js";
import { getPreference } from "../systems/preferences.js";
import { demanderConfirmation, confirmationActive } from "./confirmation.js";
import {
  jouerSonCoup, jouerSonCoupArmure, jouerSonSortilege, jouerSonPierre, jouerSonPioche,
  jouerSonCarteJouee, jouerSonHerosTouche, jouerSonMonstreMort,
  jouerSonNegatif, jouerSon,
} from "../core/sons.js";

// ----- Placement sur la scène (canvas 640×360) -----------------------------
const ECHELLE_HEROS = 3;            // 64×64 → 192×192 (avant dézoom de scène)
const SOL_Y = 224;                  // pieds des sprites (abaissés : bien sur la zone de combat)
const SOL_FOND = 268;               // séparateur visuel fond PNG / interface
const ECHELLE_SCENE = 0.36;          // dézoom de référence (avant-plan)
const ECHELLE_AVANT   = ECHELLE_SCENE;        // rang avant  : taille normale
const ECHELLE_ARRIERE = ECHELLE_SCENE * 0.85; // rang arrière : 15 % plus petit
const RATIO_ARRIERE   = ECHELLE_ARRIERE / ECHELLE_AVANT; // facteur UI arrière (0.85)
const SOL_ARRIERE = SOL_Y - 18;              // pieds des ennemis arrière, 18 px plus hauts
const PIVOT_SCENE = { x: 320, y: SOL_Y };
const HEROS_ECRAN_CX = 140;         // centre du héros à l'écran (scène)
// Le nain est REMONTÉ de quelques px pour se placer EN HAUTEUR entre les deux rangs
// de mobs (avant SOL_Y=224, arrière SOL_ARRIERE=206) → ses pieds visent ~213.
const DECAL_HEROS = 11;             // remontée du nain à l'écran (px)
const ECHELLE_HEROS_ILLU = 1.30;   // illustration du nain agrandie de 30 %
// Le groupe d'ennemis est centré à droite ; ils s'étalent autour de ce centre.
const ENNEMIS_CX = 425;
const ENNEMIS_ESPACE = 78;          // écart horizontal entre deux ennemis (scène)
function versOrigine(cxEcran) {
  return PIVOT_SCENE.x + (cxEcran - PIVOT_SCENE.x) / ECHELLE_SCENE;
}
// Centres horizontaux (écran) de N ennemis, centrés sur ENNEMIS_CX.
// Au-delà de 3 monstres, on RESSERRE l'écart pour que 4-5 sprites tiennent dans
// le cadre (640 px) sans déborder à droite. À 1-3 monstres, l'écart est inchangé.
const ENNEMIS_LARGEUR = 205;        // largeur max occupée par le groupe (écran)
// BANDE utilisable par le groupe : à droite du héros, sans toucher le bord du
// cadre. Aucun monstre ne doit JAMAIS être coupé par un bord.
const ENNEMIS_BORD_G = 232, ENNEMIS_BORD_D = 632;
const MARGE_GRAND = 8;              // air laissé autour d'un grand dans ses 2 places

// Centres horizontaux des EMPLACEMENTS (un normal en occupe 1, un grand 2).
//   `spans`     : nombre d'emplacements de chaque monstre, dans l'ordre ;
//   `largeurs`  : largeur DESSINÉE de chaque monstre (sprite × son échelle).
// L'écart entre emplacements résulte de trois contraintes, dans cet ordre :
//   1. l'écart historique (78, resserré dès qu'il y a du monde) ;
//   2. un GRAND doit TENIR dans ses 2 places — sinon deux colosses se chevauchent ;
//   3. …mais le groupe doit rester ENTIÈREMENT visible : cette dernière l'emporte.
// Enfin, si le groupe déborde malgré tout d'un côté, on le DÉCALE en bloc (le
// centrage habituel sur ENNEMIS_CX est conservé tant que rien ne dépasse).
function poserEnnemis(spans, largeurs) {
  const n = spans.reduce((a, b) => a + b, 0);
  const pas = Math.max(1, n - 1);
  const dernier = spans.length - 1;
  // Un monstre est centré sur SES places : les demi-places des extrémités ne
  // comptent donc pas dans la portée entre le 1er et le dernier CENTRE.
  const portee = Math.max(0, (n - 1) - (spans[0] - 1) / 2 - (spans[dernier] - 1) / 2);
  const bords = (largeurs[0] + largeurs[dernier]) / 2;

  const serre = Math.min(ENNEMIS_ESPACE, ENNEMIS_LARGEUR / pas);
  const besoin = Math.max(0, ...spans.map((s, i) => (s > 1 ? (largeurs[i] + MARGE_GRAND) / s : 0)));
  const plafond = portee > 0
    ? Math.max(0, ENNEMIS_BORD_D - ENNEMIS_BORD_G - bords) / portee
    : Infinity;
  const espace = Math.min(Math.max(serre, besoin), plafond);

  let x0 = ENNEMIS_CX - ((n - 1) * espace) / 2;
  // Décalage en bloc si un bout dépasse (jamais les deux : `plafond` l'a évité).
  const gauche = x0 + ((spans[0] - 1) / 2) * espace - largeurs[0] / 2;
  const droite = x0 + ((n - 1) - (spans[dernier] - 1) / 2) * espace + largeurs[dernier] / 2;
  if (droite > ENNEMIS_BORD_D) x0 -= droite - ENNEMIS_BORD_D;
  else if (gauche < ENNEMIS_BORD_G) x0 += ENNEMIS_BORD_G - gauche;
  return Array.from({ length: n }, (_, i) => x0 + i * espace);
}
// Barre de vie sous chaque perso (unités SCÈNE, taille réelle, PV chiffrés dedans).
// Volontairement DISCRÈTE : l'info utile est le chiffre au centre, pas la longueur
// de la barre. (Anciennement 56×8 — rétrécie d'1/3 en largeur et d'1/4 en épaisseur ;
// la barre d'initiative orange, calée sur ces valeurs, suit automatiquement.)
const BAR_L = 37, BAR_H = 6;
const VIE_SOUS = 11;           // écart pieds (sol) → haut de la barre (loge la rangée de BONUS au-dessus de la barre, sous les pieds)
const ETATS_SOUS = 10;         // écart bas de la barre → rangée d'états (laisse place à l'init)
// File d'ordre des tours (en haut) : carrés-portraits des prochains acteurs.
const FILE_N = 5, FILE_TAILLE = 40, FILE_ESPACE = 8, FILE_Y = 12;
// Portrait du héros dans la file des tours : on découpe la TÊTE dans l'illustration
// de combat (images/heros/nain-combat.png) — même image que le héros affiché en
// scène, donc plus cohérent que l'ancienne vignette pixel-art de la planche.
// Découpage exprimé en FRACTIONS DU GABARIT (et non en pixels de l'image) : la
// même fenêtre marche pour la planche par défaut (140×210) comme pour les planches
// d'armure, plus définies ET parfois plus grandes que le gabarit (cf. `marge`).
// Valeurs = l'ancien cadre {sx:72, sy:2, sw:60, sh:60} rapporté au 140×210 d'origine.
const TETE_HEROS_COMBAT = { fx: 72 / 140, fy: 2 / 210, fw: 60 / 140, fh: 60 / 210 };
// Repli : ancienne zone de tête dans la planche du nain (si l'illustration n'est
// pas encore chargée au tout premier rendu).
const PORTRAIT_HEROS = { sx: 17, sy: 4, sw: 30, sh: 30 };
// ---------------------------------------------------------------------------

// `ennemis` : tableau de définitions d'ennemis (data/ennemis.js).
export function demarrerCombat({ ctx, heros, inventaire, planches, ennemis, maitrise, fond, surFin, surPause, bonusRun }) {
  // Buffs de RUN de profondeur (accumulés en descendant, cf. systems/profondeur.js) :
  // s'ajoutent à l'équipement pour ce combat. Nuls hors mine.
  const run = bonusRun ?? { forcePerm: 0, celeritePct: 0, armureDepart: 0, agilite: 0 };
  const fondCombat = document.getElementById("fond-combat");
  // Fond de la zone (tiré dans sa bibliothèque) ; sinon dégradé de secours (none).
  fondCombat.style.setProperty("--fond-url", fond ? `url("${fond}")` : "none");
  fondCombat.hidden = false;

  // Items équipés (slots armure, bottes, gants… + armes, bijoux).
  const itemsEquipes = Object.values(inventaire.slots ?? {}).filter(Boolean).map(itemDef).filter(Boolean);
  // Arme à DEUX MAINS équipée ? → choisit l'illustration « poings tendus » du héros.
  const armeDeuxMains = itemDef(inventaire.slots?.arme1)?.mains === 2;
  // SET D'ARMURE COMPLET → planche d'illustration dédiée (le nain porte l'armure).
  // On prend le premier set actif qui a des planches ; sinon les planches par défaut.
  const setPlanches = setsActifs(inventaire.slots)
    .map((s) => PLANCHES_SET[s.id]).find(Boolean) ?? null;
  // Skin d'arme à poser dans les mains. Une arme SANS skin dédié retombe sur le skin
  // PAR DÉFAUT de sa posture (épée 1 main / masse 2 mains). Sans arme équipée → aucun skin.
  const arme1Equipee = inventaire.slots?.arme1;
  const skinArme = !arme1Equipee
    ? null
    : armeDeuxMains
      ? (SKINS_ARME_2M[arme1Equipee] ?? SKIN_DEFAUT_2M)
      : (SKINS_ARME_1M[arme1Equipee] ?? SKIN_DEFAUT_1M);
  // Armure de départ : somme des armureDepart de tous les items équipés (+ run).
  const armureDepart = itemsEquipes.reduce((s, d) => s + (d.armureDepart ?? 0), 0) + (run.armureDepart ?? 0);
  // Célérité passive (% d'initiative de combat) des items (+ run). Le « move speed »
  // des bottes, lui, agit en EXPLORATION (cf. appliquerEquipement), pas en combat.
  const celeritePct = itemsEquipes.reduce((s, d) => s + (d.celeritePct ?? 0), 0) + (run.celeritePct ?? 0);
  // Force permanente : bonus de dégâts fixe pour TOUT le combat (déclaré par items),
  // + le combo d'arme actif (ex. Twin Daggers en double, Basilisk Fang + dague off-hand).
  const forcePerm = itemsEquipes.reduce((s, d) => s + (d.forcePerm ?? 0), 0)
    + (comboArmeActif(inventaire.slots)?.forcePerm ?? 0)
    + (run.forcePerm ?? 0); // buff de run « Pierre de force »
  // Force de QUALITÉ de forge : chaque équipement FORGÉ ajoute la Force de sa
  // qualité, MODULÉE par la rareté de l'objet (cf. FORCE_QUALITE) — un épique
  // Master rapporte bien plus qu'un commun. Les loots = normale (0).
  // ⚠ On saute le slot « outil » : une PIOCHE bien forgée donne de l'EFFICACITÉ de
  // minage, pas de la Force au combat (cf. ui/forge.js). Sans cette exclusion, une
  // pioche épique Exceptionnelle offrait 10 de Force à un nain qui ne s'en sert
  // jamais pour taper.
  const forceQualiteTotale = Object.entries(inventaire.qualites ?? {})
    .filter(([slot]) => slot !== "outil")
    .reduce((s, [slot, q]) => s + forceQualite(itemDef(inventaire.slots?.[slot])?.rarete, q), 0);
  // Pierre permanente par tour : passif des armures lourdes (Blood/Crusader/Mail/Onyx)
  // et du Siege Maul. +N Pierre au début de CHAQUE tour, tant que l'item est équipé.
  const pierreParTour = itemsEquipes.reduce((s, d) => s + (d.pierreParTour ?? 0), 0);
  // Agilité (vitesse d'attaque ATB) donnée par les items (surtout les bottes) :
  // s'ajoute à l'agilité des talents (base 10).
  const agiliteItems = itemsEquipes.reduce((s, d) => s + (d.agilite ?? 0), 0);
  // Passifs individuels (ex. Tower Shield : +2 Pierre par frappe).
  const passifsItems = itemsEquipes.flatMap((d) => d.passifPropre ? [d.passifPropre] : []);

  const bt = bonusTalents(heros);
  // Infinity Gauntlet : 5 slots de bague remplis ET tous différents (pas de doublon).
  // Les slots contiennent des IDS (chaînes), pas des objets → on déduplique les ids
  // directement (avant, `.map(b => b.id)` donnait 5× undefined → jamais activé).
  const _bagues5 = ["bague1","bague2","bague3","bague4","bague5"]
    .map(s => inventaire.slots?.[s]).filter(Boolean);
  const toutesBagues = _bagues5.length === 5 && new Set(_bagues5).size === 5;
  const combat = creerCombat(ennemis, {
    pv: heros.pv, pvMax: heros.pvMax,
    cartes: cartesEquipees(inventaire),
    cartesSupp: maitrise?.choisies ?? [],
    slots: slotsOccupes(inventaire), // cartes de suppléance pour les slots vides (mains + armure)
    stats: {
      ...bt,
      agilite:  (bt.agilite  ?? 0) + agiliteItems + (toutesBagues ? 5 : 0) + (run.agilite || 0),
      armureDepart,
      celeritePct,
      forcePerm: forcePerm + forceQualiteTotale + (toutesBagues ? 4 : 0),
      pierreParTour,
      pioche:   (bt.pioche   ?? 0) + (toutesBagues ? 1 : 0),
      infinityGauntlet: toutesBagues,
    },
    passifs: [...setsActifs(inventaire.slots).flatMap(bonusSet), ...passifsItems],
  });

  // Héros : coin haut-gauche du sprite (pieds sur le sol) + repère écran.
  const HEROS = { x: versOrigine(HEROS_ECRAN_CX) - (64 * ECHELLE_HEROS) / 2, y: SOL_Y - 64 * ECHELLE_HEROS };
  const heroEcran = { cx: HEROS_ECRAN_CX, sol: SOL_Y - DECAL_HEROS, haut: SOL_Y - DECAL_HEROS - 64 * ECHELLE_HEROS * ECHELLE_SCENE };
  heroEcran.milieu = (heroEcran.haut + heroEcran.sol) / 2;
  heroEcran.sommet = heroEcran.haut - 10; // au-dessus de la tête du héros (nombres flottants)

  // RYTHME DU COMBAT : par défaut posé/lisible ; l'option « Fast gameplay »
  // (menu → Interface) rétablit le rythme rapide (×1). `lenteur` multiplie TOUTES
  // les pauses (entre actions ennemies, entre dégâts, durées d'animation) → au
  // combat de groupe, on suit mieux ce qui se passe.
  const lenteur = getPreference("gameplayRapide") ? 1.0 : 1.8;
  // Petit délai entre « carte jouée » et l'apparition de son effet (dégâts/statuts) :
  // le temps que la carte agrandie s'écarte, pour qu'on VOIE ce qui se passe.
  const DELAI_CARTE = Math.round(220 * lenteur);

  // État d'AFFICHAGE de chaque ennemi (le moteur tient l'état de jeu dans
  // combat.ennemis ; ici on tient le sprite, la position, les animations).
  // Quinconce STRICT par position : indices pairs = avant-plan, impairs =
  // arrière-plan (1 devant, 1 derrière, 1 devant…), quel que soit l'affixe.
  // Placement par EMPLACEMENTS : un GRAND monstre (def.grand) occupe 2 places et se
  // CENTRE dessus ; un normal, 1 place. On assigne chaque monstre à ses places.
  // Construit (ou RECONSTRUIT) la liste des unités d'affichage à partir de combat.ennemis.
  // Rappelée après une DISLOCATION (Tour de siège → équipage) pour replacer la scène.
  function construireUnitesUI() {
    const spans = combat.ennemis.map((e) => (e.def.grand ? 2 : 1));
    // Largeur RÉELLEMENT DESSINÉE de chaque monstre : c'est elle qui décide de
    // l'écartement (occuper 2 places ne sert à rien si les places sont trop étroites).
    const largeurs = combat.ennemis.map((e, i) => {
      const enAvant = (i % 2 === 0) || !!e.def.grand;
      const ech = (enAvant ? ECHELLE_AVANT : ECHELLE_ARRIERE) * (e.def.tailleRel ?? 1);
      return e.def.sprite.caseL * ech;
    });
    const placeCx = poserEnnemis(spans, largeurs);
    let _place = 0;
    const cxs = spans.map((span) => {
      const c = (placeCx[_place] + placeCx[_place + span - 1]) / 2;
      _place += span;
      return c;
    });
    return combat.ennemis.map((e, i) => {
      const spr = e.def.sprite;
      const avant   = (i % 2 === 0) || !!e.def.grand; // un GRAND monstre est toujours à l'AVANT
      // `tailleRel` (défaut 1) permet d'ajuster la taille d'un TYPE de monstre sans
      // toucher aux autres. Multiplié dans l'échelle → le sprite reste calé au sol et
      // centré (l'ombre, la barre de vie et le niveau suivent automatiquement).
      const echelle = (avant ? ECHELLE_AVANT : ECHELLE_ARRIERE) * (e.def.tailleRel ?? 1);
      const solEcran = avant ? SOL_Y : SOL_ARRIERE;
      // Calcul en coordonnées monde à partir de l'échelle propre à cet ennemi.
      const solMonde = PIVOT_SCENE.y + (solEcran - PIVOT_SCENE.y) / echelle;
      const ecran = { cx: cxs[i], sol: solEcran, haut: solEcran - spr.caseH * echelle };
      ecran.milieu = (ecran.haut + ecran.sol) / 2;
      ecran.sommet = ecran.haut - 22;
      return {
        e, spr, avant, echelle,
        cx: cxs[i], // colonne écran (fixe) : sert à recalculer la pose après une évolution
        planche: planches?.get(e.def.planche) ?? null,
        localX: PIVOT_SCENE.x + (cxs[i] - PIVOT_SCENE.x) / echelle - spr.caseL / 2,
        localY: solMonde - spr.caseH,
        ecran,
        vitAnim: facteurAnimVitesse(e.def.vitesse ?? 10) * lenteur, // rythme ∝ vitesse × lenteur
        anim: { nom: "debout", t: 0 },
        secousse: 0,
        affPv: e.pv,
        // Même principe que pour le héros : la barre glisse vers `pvCible`, qui
        // attend le CONTACT quand un coup lui est destiné (riposte du héros).
        pvCible: e.pv,
        coupsEnVol: 0,
        affInit: 0,
        mort: { actif: false, t: 0 },
        // Un ennemi DÉJÀ mort au moment d'une reconstruction (dislocation d'un GRAND
        // au milieu d'autres monstres, dont certains déjà tués) : sa mort a déjà été
        // jouée avant — on le marque « parti » pour qu'il ne RÉAPPARAISSE pas à l'écran.
        partis: e.pv <= 0,
        defId: e.def.id,        // stade courant (détecte une évolution : def.id change)
        evoCount: e.evolue || 0, // pouls d'évolution vu par l'UI
        flashEvo: 0,            // flash blanc en cours (décroît) lors d'une évolution/apparition
      };
    });
  }
  let ennemisUI = construireUnitesUI();
  let vuSplitPulse = combat.splitPulse || 0; // dernière dislocation VUE par l'UI
  let vuForceChampi = -1;                    // dernière Force collective des champignons AFFICHÉE

  // ÉVOLUTION (Lapin blanc) : quand le moteur transforme un ennemi (nouveau stade,
  // cf. evoluerEnnemis), on RECALCULE toute sa pose visuelle (sprite plus grand,
  // recentré, pieds au sol) en gardant sa colonne et sa rangée (avant/arrière) — il ne
  // saute pas d'un côté à l'autre de la scène. On garde la même formule qu'à la création.
  function reconstruireVisuelEnnemi(u) {
    const e = u.e;
    const spr = e.def.sprite;
    const echelle = (u.avant ? ECHELLE_AVANT : ECHELLE_ARRIERE) * (e.def.tailleRel ?? 1);
    const solEcran = u.avant ? SOL_Y : SOL_ARRIERE;
    const solMonde = PIVOT_SCENE.y + (solEcran - PIVOT_SCENE.y) / echelle;
    const ecran = { cx: u.cx, sol: solEcran, haut: solEcran - spr.caseH * echelle };
    ecran.milieu = (ecran.haut + ecran.sol) / 2;
    ecran.sommet = ecran.haut - 22;
    u.spr = spr;
    u.echelle = echelle;
    u.planche = planches?.get(e.def.planche) ?? null;
    u.localX = PIVOT_SCENE.x + (u.cx - PIVOT_SCENE.x) / echelle - spr.caseL / 2;
    u.localY = solMonde - spr.caseH;
    u.ecran = ecran;
    u.vitAnim = facteurAnimVitesse(e.def.vitesse ?? 10) * lenteur;
    u.mort.actif = false; u.partis = false;
    u.anim = { nom: "debout", t: 0 };
    u.affPv = e.pv;
    u.flashEvo = 1;          // déclenche le flash blanc
    u.defId = e.def.id;
    u.evoCount = e.evolue || 0;
  }

  // DISLOCATION (Tour de siège) : le moteur a remplacé la tour morte par son équipage
  // (combat.ennemis a changé, combat.splitPulse a bougé). On fait EXPLOSER la tour à sa
  // place, puis on RECONSTRUIT la scène avec les gobelins (qui « apparaissent »).
  function reconstruireApresSplit() {
    vuSplitPulse = combat.splitPulse || 0;
    const tour = ennemisUI.find((u) => u.e.def?.splitEnMort && u.e.pv <= 0 && !u.partis);
    if (tour) {
      exploser(tour); // grande détonation + son + braises
      const e = tour.echelle;
      const wx = tour.localX + tour.spr.caseL / 2, wy = tour.localY + tour.spr.caseH * 0.5;
      const ox = PIVOT_SCENE.x + (wx - PIVOT_SCENE.x) * e, oy = PIVOT_SCENE.y + (wy - PIVOT_SCENE.y) * e;
      for (let k = 0; k < 30; k++) { // éclats de bois/braises en plus (la tour se disloque)
        const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 200) * e;
        particules.push({ type: "braise", x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * e,
          taille: (2 + Math.random() * 3) * e, g: 90 * e, vie: 0.5 + Math.random() * 0.7, vieMax: 1.2 });
      }
      jouerSonCoup();
    }
    ennemisUI = construireUnitesUI();          // la scène montre l'équipage
    for (const u of ennemisUI) u.flashEvo = 1; // ils apparaissent (petit flash)
    combat.cible = Math.max(0, combat.ennemis.findIndex(ennemiVivant));
    selection = -1; drag = null;
    rafraichir();
  }

  // Éléments d'interface (présents dans index.html)
  const overlay = document.getElementById("combat");
  const conteneurMain = document.getElementById("combat-main");
  // Souris : quand le pointeur QUITTE la main, on RANGE la carte survolée (elle ne
  // reste plus agrandie en permanence). N'affecte pas un bouton sélectionné (End
  // Turn / Flee, hors de la main) ni un drag en cours. (Retiré dans fermer() :
  // conteneurMain est PERSISTANT — sinon un écouteur s'empilerait par combat.)
  function surSortieMain() {
    if (!drag && selection >= 0 && selection < combat.main.length) { selection = -1; majSelection(); }
  }
  conteneurMain.addEventListener("pointerleave", surSortieMain);
  const overlayPioche = document.getElementById("combat-pioche-anim");
  // CLIC (souris) pendant une animation de pioche/défausse : passe l'animation, comme
  // Espace au clavier. On écoute pointerdown (plus fiable que click, non « mangé » par
  // la gestion pointer du drag de cartes) et on déclenche le saut posé sur `onclick`.
  overlayPioche.addEventListener("pointerdown", (e) => { e.preventDefault(); overlayPioche.onclick?.(); });
  const boutonFin = document.getElementById("combat-fin");
  const boutonFuite = document.getElementById("combat-fuite");
  const panneauResultat = document.getElementById("combat-resultat");
  const texteResultat = document.getElementById("combat-resultat-texte");
  const elPermBuff = document.getElementById("combat-permanents");
  const elPermMonstres = document.getElementById("combat-permanents-monstres"); // bonus permanents CÔTÉ MONSTRES (miroir, en haut à droite)
  const boutonContinuer = document.getElementById("combat-continuer");
  // La jauge de Chaleur (barre HTML horizontale)
  const jauge = document.getElementById("combat-jauge");
  const jaugeBar = document.getElementById("combat-jauge-bar");
  const jaugeFill = document.getElementById("combat-jauge-fill");
  const jaugeSeuil = document.getElementById("combat-jauge-seuil");
  const jaugeValeur = document.getElementById("combat-jauge-valeur");
  const jaugeBrulure = document.getElementById("combat-jauge-brulure");
  const jaugeDivisions = document.getElementById("combat-jauge-divisions");
  const elPiocheNb = document.getElementById("combat-pioche-nb");
  const elDefausseNb = document.getElementById("combat-defausse-nb");
  jaugeSeuil.style.left = (combat.chaleurSeuil / combat.chaleurMax) * 100 + "%";
  // Divisions : un trait vertical par cran d'énergie (le nombre suit le max
  // courant ; un item qui monte le max ajoute des crans, sans changer la taille).
  jaugeDivisions.replaceChildren();
  for (let k = 1; k < combat.chaleurMax; k++) {
    const trait = document.createElement("div");
    trait.className = "combat-jauge-div";
    trait.style.left = (k / combat.chaleurMax) * 100 + "%";
    jaugeDivisions.append(trait);
  }

  // Valeurs « affichées » côté héros (glissent vers les vraies)
  // AFFICHAGE des jauges. `pvHeros`/`pierre` sont ce qu'on VOIT ; elles glissent
  // vers `pvCible`/`pierreCible`, qui suivent le modèle… sauf pendant qu'un coup
  // est EN VOL (cf. `coupsEnVol`).
  //
  // ⚠ POURQUOI DEUX NIVEAUX. Le moteur applique les dégâts d'un monstre dès que
  // son action est résolue, mais son BOND dure encore une demi-seconde. Sans ce
  // décalage, la vie et l'armure tombaient AVANT que le coup soit porté : on
  // voyait la barre descendre, puis le monstre sauter. Avec plusieurs monstres
  // à la suite, on ne savait même plus qui avait frappé quoi. Maintenant les
  // jauges attendent le CONTACT — exactement comme le chiffre rouge et la
  // secousse, qui étaient déjà synchronisés, eux.
  const aff = {
    pvHeros: combat.pvHeros, pierre: 0, chaleur: combat.chaleur, initHeros: 0,
    pvCible: combat.pvHeros, pierreCible: 0,
    coupsEnVol: 0,            // frappes ennemies résolues mais pas encore portées
  };
  // Un coup vient d'être PORTÉ : les jauges peuvent rattraper le modèle.
  function impactSurHeros() {
    aff.coupsEnVol = Math.max(0, aff.coupsEnVol - 1);
    aff.pvCible = combat.pvHeros;
    aff.pierreCible = combat.pierre;
  }
  // Filet de sécurité : si un coup en vol se perd (monstre qui meurt, combat qui
  // s'arrête au milieu), les jauges resteraient figées. On relâche tout au début
  // de chaque tour du héros.
  function relacherJauges() {
    aff.coupsEnVol = 0;
    for (const u of ennemisUI) if (u) u.coupsEnVol = 0;
  }
  let animAttaque = 0;   // le nain pousse son arme vers l'avant
  let secousseHeros = 0;
  let temps = 0;         // horloge (animation de la flèche de cible)
  const flottants = [];  // nombres de dégâts qui montent et s'estompent
  const particules = []; // braises de mort (partagées, positionnées par ennemi)
  let delaiFin = -1, termine = false;
  let minuterie = 0;          // compte à rebours entre les pas de la timeline (ATB)
  let acteurCourant = null;   // qui agit en ce moment (pour la file des tours)
  // Fil de sort CONFUS : animation où le trait part vers la cible AFFICHÉE puis DÉVIE
  // vers la cible réelle (montre clairement que la confusion a redirigé l'action).
  let lienConfus = null;      // { casterIdx, src, locked, real, couleur, t0 } ou null
  const LC_VISE = 0.35, LC_DEVIE = 0.30, LC_TIENT = 0.35; // durées (s) : vise → dévie → tient
  const LC_TOTAL = LC_VISE + LC_DEVIE + LC_TIENT;
  function lancerLienConfus(casterIdx, src, locked, real, couleur) {
    lienConfus = { casterIdx, src, locked: locked ?? real, real, couleur, t0: temps };
  }

  // Ciblage clavier : carte « armée » en attente de cible.
  let phaseCiblage = false;
  let carteEnAttente = -1;

  // Menu pause ouvert (Échap) : fige les animations (mettreAJour) et neutralise le
  // clavier du combat. Piloté depuis principal.js via setPause() (voir le return).
  let enPause = false;

  function ajouterFlottant(texte, x, y, couleur) {
    flottants.push({ texte, x, y, couleur, t: 1 });
  }
  const jouerAnim = (u, nom) => { u.anim = { nom, t: 0 }; };

  // -- Ennemis : vivants, cible, animations -------------------------------
  function indicesVivants() {
    return combat.ennemis.map((_, i) => i).filter((i) => combat.ennemis[i].pv > 0);
  }
  // Si la cible est morte, on revient sur le premier ennemi vivant.
  function recalerCible() {
    if (combat.ennemis[combat.cible]?.pv > 0) return;
    const v = indicesVivants();
    if (v.length) combat.cible = v[0];
  }
  // Déplace la cible au prochain ennemi vivant (dir = -1 gauche, +1 droite).
  function cycleCible(dir) {
    const v = indicesVivants();
    if (v.length === 0) return;
    const pos = v.indexOf(combat.cible);
    combat.cible = v[(pos < 0 ? 0 : pos + dir + v.length) % v.length];
  }

  // Explosion de braises quand un ennemi meurt (positionnée à son sprite).
  function exploser(u) {
    u.mort.actif = true;
    u.mort.t = 0;
    jouerAnim(u, "ko");
    jouerSonMonstreMort();
    // Conversion centre du sprite : coords monde → coords écran (espace virtuel 640×360).
    const e = u.echelle;
    const wx = u.localX + u.spr.caseL / 2, wy = u.localY + u.spr.caseH * 0.5;
    const ox = PIVOT_SCENE.x + (wx - PIVOT_SCENE.x) * e;
    const oy = PIVOT_SCENE.y + (wy - PIVOT_SCENE.y) * e;
    particules.push({ type: "flash", x: ox, y: oy, vx: 0, vy: 0,
      taille: 12 * e, g: 180 * e, vie: 0.18, vieMax: 0.18 });
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (40 + Math.random() * 130) * e;
      particules.push({
        type: "braise",
        x: ox + (Math.random() - 0.5) * 40 * e, y: oy + (Math.random() - 0.5) * 50 * e,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50 * e,
        taille: (2 + Math.random() * 2) * e, g: 90 * e, vie: 0.5 + Math.random() * 0.6, vieMax: 1.1,
      });
    }
    for (let i = 0; i < 8; i++) {
      particules.push({
        type: "fumee",
        x: ox + (Math.random() - 0.5) * 30 * e, y: oy + (Math.random() - 0.5) * 40 * e,
        vx: (Math.random() - 0.5) * 24 * e, vy: (-22 - Math.random() * 28) * e,
        taille: (8 + Math.random() * 10) * e, g: 6 * e, gs: 14 * e,
        vie: 0.7 + Math.random() * 0.5, vieMax: 1.2,
      });
    }
  }

  // Petit nuage de POUSSIÈRE d'impact (au point de contact d'un coup). Réutilise
  // les particules « fumée » (grises). Sert à « claquer » le coup reçu.
  function poufImpact(cx, sol) {
    for (let i = 0; i < 7; i++) {
      particules.push({
        type: "fumee",
        x: cx + (Math.random() - 0.5) * 42, y: sol - 8 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 80, vy: -18 - Math.random() * 26,
        taille: 4 + Math.random() * 6, g: 8, gs: 12,
        vie: 0.3 + Math.random() * 0.25, vieMax: 0.55,
      });
    }
  }

  // Barre de vie + états + bouclier de chaque ennemi vivant. (Le NIVEAU du monstre
  // n'est plus affiché : il prenait de la place à l'écran sans rien apporter au
  // joueur. Il reste dans les données — c'est lui qui classe les monstres par
  // difficulté dans l'Excel et qui décide de leur profondeur d'apparition.)
  // Appelée AVANT les sprites (les barres passent donc derrière eux), en ORDRE DE
  // PROFONDEUR : entre deux barres qui se chevauchent, c'est celle du monstre de
  // DEVANT qui l'emporte. Les ennemis « arrière » reçoivent le même léger zoom-out
  // (RATIO_ARRIERE) que leur sprite, pivoté au centre de leurs pieds.
  function dessinerBarresEnnemis(ordre) {
    for (const u of ordre) {
      if (u.e.pv <= 0 || u.mort.actif) continue;
      ctx.save();
      if (!u.avant) {
        ctx.translate(u.ecran.cx, u.ecran.sol);
        ctx.scale(RATIO_ARRIERE, RATIO_ARRIERE);
        ctx.translate(-u.ecran.cx, -u.ecran.sol);
      }
      // La barre de vie de la cible survolée à la souris CLIGNOTE (indique la cible).
      const estCibleSouris = drag && drag.vise && drag.cibleSurvol === ennemisUI.indexOf(u);
      const alphaAvantBarre = ctx.globalAlpha;
      if (estCibleSouris)
        ctx.globalAlpha = alphaAvantBarre * (0.28 + 0.72 * (0.5 + 0.5 * Math.sin(temps * 11)));
      barreVieAuSol(ctx, u.ecran, u.affPv / u.e.pvMax,
        `${Math.round(u.e.pv)}/${u.e.pvMax}`, "#c0392b", etatsEnnemi(u.e), u.e.bouclier || 0, u.affInit);
      ctx.globalAlpha = alphaAvantBarre;
      ctx.restore();
    }
  }

  // Programme l'écran de fin après un court délai (laisse jouer le poof / coup fatal)
  function verifierFin() {
    if (combat.fini && delaiFin < 0) {
      delaiFin = combat.resultat === "victoire" ? 0.7 : 0.45;
      if (combat.resultat === "victoire") jouerSon("victoire"); // jingle de victoire (une fois)
    }
  }

  // -- La jauge de Chaleur (barre HTML) -------------------------------------
  function majJauge() {
    const pct = Math.max(0, Math.min(1, aff.chaleur / combat.chaleurMax)) * 100;
    jaugeFill.style.width = pct + "%";
    jaugeBar.classList.toggle("surchauffe", combat.chaleur > combat.chaleurSeuil);
    jaugeValeur.textContent = combat.chaleur;
    const brulure = degatsSurchauffe(combat);
    jaugeBrulure.textContent = brulure > 0 ? t("combat.brulureTour", { n: brulure }) : "";
  }
  function pulserJauge() {
    jauge.classList.remove("brule");
    void jauge.offsetWidth;
    jauge.classList.add("brule");
  }

  // -- Main + sélection clavier ---------------------------------------------
  let selection = 0; // index dans [cartes…, bouton Fin du tour], ou -1 = rien
  let enAnimPioche = false; // bloque jouer/finDeTour + masque la surbrillance pendant l'animation de pioche
  let premiereMainCombat = true; // 1re main du combat : petite pause avant la pioche (ouverture moins abrupte)
  let carteJouee = false; // a-t-on joué une carte CE tour ? (si oui : fuite interdite, bouton grisé)

  function elementsNavigables() {
    return [...conteneurMain.children, boutonFin, boutonFuite];
  }
  function majSelection() {
    const els = elementsNavigables();
    if (selection >= els.length) selection = els.length - 1;
    // Pendant une animation de pioche : aucune carte surlignée, pour garder le
    // regard sur la pioche au centre (le deck est de toute façon verrouillé).
    // Pendant le CIBLAGE : pas de carte agrandie (.sel) non plus — on veut voir
    // les monstres. La carte armée est juste RANGÉE + surlignée (classe .armee).
    els.forEach((el, i) =>
      el.classList.toggle("sel", i === selection && !enAnimPioche && !phaseCiblage));
    [...conteneurMain.children].forEach((el, i) =>
      el.classList.toggle("armee", phaseCiblage && i === carteEnAttente));
  }
  function rafraichir() {
    conteneurMain.replaceChildren();
    combat.main.forEach((carte, i) => {
      const el = creerCarteDOM(carte, combat);
      el.addEventListener("pointerdown", (ev) => debutDrag(i, el, ev));
      // Survol souris : la surbrillance « clavier » saute sur cette carte.
      el.addEventListener("pointerenter", () => { if (!drag) { selection = i; majSelection(); } });
      conteneurMain.append(el);
    });
    disposerEventail();
    boutonFin.disabled = combat.fini || !combat.tourJoueur;
    // Fuite possible seulement si AUCUNE carte n'a été jouée ce tour (sinon grisé).
    boutonFuite.disabled = combat.fini || !combat.tourJoueur || carteJouee;
    elPiocheNb.textContent = combat.pioche.length;
    elDefausseNb.textContent = combat.defausse.length;
    majSelection();
    rendrePermanents();
    rendrePermanentsMonstres();
  }

  // Affiche les bonus PERMANENTS (tout le combat) en haut à gauche de l'écran.
  // Chaque entrée est un bouton avec un tooltip au survol.
  function rendrePermanents() {
    elPermBuff.replaceChildren();
    // Bonus de SET actif (armure complète) : nom + effet en info-bulle. En haut à
    // gauche, avec les autres bonus permanents.
    for (const s of setsActifs(inventaire.slots)) {
      const el = document.createElement("div");
      el.className = "combat-perm-buff combat-perm-buff--set";
      poserTexte(el, `[ico:etoile] ${s.nom}`);
      el.dataset.tooltip = texteBonusSet(s);
      elPermBuff.append(el);
    }
    if (combat.forcePerm > 0) {
      const el = document.createElement("div");
      el.className = "combat-perm-buff";
      poserTexte(el, `[ico:force] +${combat.forcePerm}`);
      el.dataset.tooltip = t("combat.permForce", { n: combat.forcePerm });
      elPermBuff.append(el);
    }
    if (combat.pierreParTour > 0) {
      const el = document.createElement("div");
      el.className = "combat-perm-buff combat-perm-buff--armure";
      poserTexte(el, `[ico:armures] +${combat.pierreParTour}`);
      el.dataset.tooltip = t("combat.permArmure", { n: combat.pierreParTour });
      elPermBuff.append(el);
    }
    if (combat.infinityGauntlet) {
      const el = document.createElement("div");
      el.className = "combat-perm-buff combat-perm-buff--infinity";
      el.textContent = t("combat.infinityNom");
      el.dataset.tooltip = t("combat.infinityTip");
      elPermBuff.append(el);
    }
    elPermBuff.hidden = elPermBuff.childElementCount === 0;
  }

  // Miroir CÔTÉ MONSTRES (en haut à droite) : les bonus permanents du camp ennemi.
  // Pour l'instant : la FORCE COLLECTIVE des champignons (passif de famille). Recalculée
  // par le moteur (`combat.forceChampi`) à chaque mort ; on ne redessine que si elle change.
  function rendrePermanentsMonstres() {
    vuForceChampi = combat.forceChampi || 0;
    elPermMonstres.replaceChildren();
    if (combat.forceChampi > 0) {
      const el = document.createElement("div");
      el.className = "combat-perm-buff combat-perm-buff--champi";
      poserTexte(el, `[ico:champignon] +${combat.forceChampi}`);
      el.dataset.tooltip = t("combat.forceChampi", { n: combat.forceChampi });
      elPermMonstres.append(el);
    }
    elPermMonstres.hidden = elPermMonstres.childElementCount === 0;
  }

  function disposerEventail() {
    const cartes = [...conteneurMain.children];
    resserrerMain(cartes);
    const milieu = (cartes.length - 1) / 2;
    cartes.forEach((el, i) => {
      const ecart = i - milieu;
      el.style.setProperty("--rot", (ecart * 4).toFixed(2) + "deg");
      el.style.setProperty("--dy", (ecart * ecart * 5).toFixed(1) + "px");
    });
  }

  // Resserre les cartes (chevauchement adaptatif) pour que la main, CENTRÉE, ne
  // déborde JAMAIS sur la jauge de Chaleur — quel que soit le nombre de cartes.
  function resserrerMain(cartes) {
    const n = cartes.length;
    if (n === 0) return;
    const carteL = cartes[0].offsetWidth || 150;
    const zone = conteneurMain.parentElement.getBoundingClientRect();
    const jaugeR = jauge.getBoundingClientRect();
    const centre = zone.left + zone.width / 2;
    // Demi-largeur max : le bord gauche de la main doit rester à droite de la jauge.
    const demiMax = Math.max(carteL / 2, centre - jaugeR.right - 20);
    let avance = carteL * 0.82; // pas par défaut (léger chevauchement)
    if (n > 1) {
      avance = Math.min(avance, (2 * demiMax - carteL) / (n - 1));
      avance = Math.max(avance, carteL * 0.2); // garde au moins le coin (le coût) visible
    }
    const margeH = (avance - carteL) / 2; // négatif = chevauchement
    for (const el of cartes) el.style.margin = `0 ${margeH.toFixed(1)}px`;
  }

  // Navigation clavier (phase capture + stopPropagation : pas de menu/déplacement).
  function surTouche(e) {
    // Menu pause ouvert : le combat laisse FILER le clavier (sans preventDefault ni
    // stopPropagation) → les touches vont au menu (sliders, Échap pour fermer).
    if (enPause) return;
    // Modale de confirmation ouverte (ex. « Fuir ? ») : on laisse FILER le clavier
    // vers elle — sinon la navigation gauche/droite déplacerait les cartes derrière.
    if (confirmationActive()) return;
    if (!["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "Space", "Enter", "Escape", "KeyE", "KeyF"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!panneauResultat.hidden) {                 // écran de fin : Espace = Continue
      if (e.code === "Space" || e.code === "Enter") fermer();
      return;
    }

    // Échap : pendant le ciblage on ANNULE (retour à la main). Sinon, si on est SUR
    // UNE CARTE (tour du joueur), Échap la RANGE et pose le curseur sur « End Turn »
    // (sans l'activer) → on revoit toute la scène. Une 2e pression (curseur plus sur
    // une carte) ouvre le menu pause. Géré AVANT le verrou « tour du joueur » pour
    // qu'on puisse aussi mettre en pause pendant le tour ennemi (quand ça « gueule »).
    if (e.code === "Escape") {
      if (phaseCiblage) { phaseCiblage = false; majSelection(); return; }
      if (!combat.fini && combat.tourJoueur && !enAnimPioche &&
          selection >= 0 && selection < combat.main.length) {
        selection = combat.main.length; // index du bouton « End Turn » (juste surligné)
        majSelection();
        return;
      }
      surPause?.();
      return;
    }
    if (combat.fini || !combat.tourJoueur) return;

    // Pendant l'animation de pioche : Espace/Entrée PASSE l'animation, puis on ignore
    // les jeux pendant 0,5 s (évite de lancer une carte si Espace reste enfoncé).
    if (enAnimPioche) {
      if (e.code === "Space" || e.code === "Enter") {
        overlayPioche.onclick?.();               // passe l'animation en cours
        _blocageJusqu = performance.now() + 500; // 0,5 s sans jouer
      }
      return; // aucune autre action clavier pendant la pioche
    }

    // Phase CIBLAGE : on choisit l'ennemi visé par la carte armée.
    if (phaseCiblage) {
      if (e.code === "KeyA" || e.code === "ArrowLeft") cycleCible(-1);
      else if (e.code === "KeyD" || e.code === "ArrowRight") cycleCible(+1);
      else if (e.code === "Space" || e.code === "Enter") jouer(carteEnAttente, combat.cible);
      return;
    }

    // Phase MAIN : navigation de la main.
    const els = elementsNavigables();
    if (e.code === "KeyA" || e.code === "ArrowLeft") {
      selection = selection < 0 ? els.length - 1 : (selection - 1 + els.length) % els.length;
      majSelection();
    } else if (e.code === "KeyD" || e.code === "ArrowRight") {
      selection = selection < 0 ? 0 : (selection + 1) % els.length;
      majSelection();
    } else if (e.code === "Space" || e.code === "Enter") {
      if (selection < 0) return;
      if (selection < combat.main.length) tenterJouer(selection);
      else if (selection === combat.main.length) finDeTour();
      else tenterFuite();
    } else if (e.code === "KeyE") {
      finDeTour(); // raccourci direct : fin de tour sans naviguer jusqu'au bouton
    } else if (e.code === "KeyF") {
      tenterFuite(); // raccourci direct : tenter de fuir
    }
  }

  // -- Actions du joueur ----------------------------------------------------

  let _tsDerniereCarteJouee = 0; // anti-double-clic : 200 ms entre deux cartes
  let _blocageJusqu = 0;         // on ignore les jeux jusqu'à ce temps (anti-clic après skip de pioche)

  // Affiche chaque carte piochée en grand au centre pendant 800 ms.
  // `ajouterAMain` (optionnel) révèle les cartes une par une dans la main : chaque
  // carte ne rejoint la main qu'APRÈS son passage au centre (au moment où la
  // suivante s'affiche), pour un effet « la carte tombe dans la main ».
  // Cliquer l'overlay passe immédiatement à la fin.
  function animerPioche(cartes, callback, ajouterAMain = null) {
    if (!cartes || cartes.length === 0) { callback?.(); return; }
    enAnimPioche = true;
    let idx = 0, timer = 0, carteAuCentre = null;
    // La carte actuellement au centre rejoint la main (puis on l'oublie).
    function deposerAuCentre() {
      if (carteAuCentre && ajouterAMain) { ajouterAMain(carteAuCentre); rafraichir(); }
      carteAuCentre = null;
    }
    function suivante() {
      deposerAuCentre(); // la précédente tombe dans la main avant d'afficher la suivante
      if (idx >= cartes.length) {
        overlayPioche.onclick = null;
        overlayPioche.hidden = true;
        overlayPioche.innerHTML = "";
        enAnimPioche = false;
        majSelection(); // pioche finie : la surbrillance clavier réapparaît
        callback?.();
        return;
      }
      const carte = cartes[idx++];
      carteAuCentre = carte;
      overlayPioche.innerHTML = "";
      const el = document.createElement("div");
      el.className = "combat-carte";
      garnirCarte(el, carte);
      overlayPioche.appendChild(el);
      overlayPioche.hidden = false;
      jouerSonPioche();
      timer = setTimeout(suivante, 800);
    }
    overlayPioche.onclick = () => {
      clearTimeout(timer);
      deposerAuCentre(); // dépose la carte au centre, puis verse le reste d'un coup
      if (ajouterAMain) { while (idx < cartes.length) ajouterAMain(cartes[idx++]); rafraichir(); }
      else idx = cartes.length;
      overlayPioche.onclick = null;
      overlayPioche.hidden = true;
      overlayPioche.innerHTML = "";
      enAnimPioche = false;
      majSelection();
      callback?.();
    };
    suivante();
  }

  // Anime la DÉFAUSSE de cartes (Bare Hands) : chaque carte jetée s'affiche au centre,
  // puis glisse vers le bas en se ternissant (elle part à la pile de défausse). Rend
  // LISIBLE le « je jette une carte » avant la pioche qui suit. Même structure que
  // animerPioche : overlay central, clic pour accélérer, verrou `enAnimPioche`.
  function animerDefausse(cartes, callback) {
    if (!cartes || cartes.length === 0) { callback?.(); return; }
    enAnimPioche = true;
    let idx = 0, timer = 0;
    function suivante() {
      if (idx >= cartes.length) {
        overlayPioche.onclick = null;
        overlayPioche.hidden = true;
        overlayPioche.innerHTML = "";
        enAnimPioche = false;
        majSelection();
        callback?.();
        return;
      }
      const carte = cartes[idx++];
      overlayPioche.innerHTML = "";
      const el = document.createElement("div");
      el.className = "combat-carte combat-carte--defaussee";
      garnirCarte(el, carte);
      overlayPioche.appendChild(el);
      overlayPioche.hidden = false;
      jouerSonPioche();
      timer = setTimeout(suivante, 620);
    }
    overlayPioche.onclick = () => {
      clearTimeout(timer);
      idx = cartes.length;
      overlayPioche.onclick = null;
      overlayPioche.hidden = true;
      overlayPioche.innerHTML = "";
      enAnimPioche = false;
      majSelection();
      callback?.();
    };
    suivante();
  }

  // Anime Lucky Draw (pioche-filtre) : chaque carte apparaît au centre.
  // Retenues (garde=true) → glow vert + son de pioche, puis ajout à la main APRÈS
  //   le passage au centre (comme la pioche normale : la carte tombe dans la main).
  // Rejetées (garde=false) → animation de brûlure + son négatif (jamais dans la main).
  // `surGardee` = (carte) => void, appelé pour chaque carte retenue (ajoute à main + rafraichir).
  function animerPiocheFiltre(resultats, callback, surGardee) {
    if (!resultats || resultats.length === 0) { callback?.(); return; }
    enAnimPioche = true;
    let idx = 0, timer = 0, gardeeAuCentre = null;
    // La carte retenue affichée au centre rejoint la main (au passage à la suivante).
    function deposerGardee() {
      if (gardeeAuCentre && surGardee) surGardee(gardeeAuCentre);
      gardeeAuCentre = null;
    }
    function suivante() {
      deposerGardee(); // la retenue précédente tombe dans la main avant la suivante
      if (idx >= resultats.length) {
        overlayPioche.onclick = null;
        overlayPioche.hidden = true;
        overlayPioche.innerHTML = "";
        enAnimPioche = false;
        majSelection(); // pioche finie : la surbrillance clavier réapparaît
        callback?.();
        return;
      }
      const { carte, garde } = resultats[idx++];
      overlayPioche.innerHTML = "";
      const el = document.createElement("div");
      el.className = "combat-carte";
      garnirCarte(el, carte);
      overlayPioche.appendChild(el);
      overlayPioche.hidden = false;
      if (garde) {
        el.classList.add("combat-carte--filtre-ok");
        jouerSonPioche();
        gardeeAuCentre = carte; // rejoindra la main au passage à la suivante
        timer = setTimeout(suivante, 800);
      } else {
        // Court délai puis la carte brûle
        timer = setTimeout(() => {
          el.classList.add("combat-carte--brule");
          jouerSonNegatif();
          timer = setTimeout(suivante, 600);
        }, 350);
      }
    }
    overlayPioche.onclick = () => {
      clearTimeout(timer);
      deposerGardee(); // dépose la retenue au centre, puis verse le reste d'un coup
      while (idx < resultats.length) {
        const { carte: c, garde: g } = resultats[idx++];
        if (g) surGardee?.(c);
      }
      overlayPioche.onclick = null;
      overlayPioche.hidden = true;
      overlayPioche.innerHTML = "";
      enAnimPioche = false;
      majSelection();
      callback?.();
    };
    suivante();
  }

  // Anime le résultat d'un lancer de dés (effet chaleur-aleatoire).
  // Les chiffres défilent rapidement, puis ralentissent et s'arrêtent sur le résultat.
  // `mauvais` : le gain est inférieur au coût de la carte → son négatif joué APRÈS
  // que le résultat final s'affiche (pas au lancement, sinon on l'entend trop tôt).
  function animerDes({ min, max, gain, mauvais = false }) {
    enAnimPioche = true;
    const zone = overlay.querySelector(".combat-zone");
    const div = document.createElement("div");
    div.className = "combat-des-overlay";
    const emoji = document.createElement("div");
    emoji.className = "combat-des-emoji";
    poserTexte(emoji, "[ico:de]");
    const num = document.createElement("div");
    num.className = "combat-des-num";
    div.append(emoji, num);
    zone.appendChild(div);
    let frame = 0;
    const FRAMES = 10;
    function roll() {
      frame++;
      if (frame < FRAMES) {
        num.textContent = min + Math.floor(Math.random() * (max - min + 1));
        setTimeout(roll, 40 + frame * 16); // commence vite, ralentit
      } else {
        num.textContent = gain;
        num.classList.add("combat-des-num--final");
        // Le dé s'arrête : MAINTENANT seulement on applique le gain (la jauge monte
        // ici, pas pendant le roulement) et on sonne l'échec éventuel.
        appliquerResultatAleatoire(combat);
        majJauge();
        rafraichir(); // l'énergie a changé → recolorer les coûts (rouge ↔ jouable)
        if (mauvais) jouerSonNegatif();
        setTimeout(() => {
          div.remove();
          enAnimPioche = false;
          // Floater montrant le gain de Chaleur obtenu.
          ajouterFlottant(`[ico:flamme]+${gain}`, heroEcran.cx, heroEcran.sommet - 16, "#ffb454");
        }, 700);
      }
    }
    roll();
  }

  // Espace sur une carte : si plusieurs ennemis vivants ET carte ciblée (non-AOE)
  // → phase de ciblage. Sinon (1 ennemi, AOE, ou carte défensive) → joue directement.
  function tenterJouer(i) {
    const carte = combat.main[i];
    if (!carte || carte.cout > combat.chaleur) return; // injouable (coût en rouge)
    if (necessiteCiblage(carte, indicesVivants().length, getPreference("cibleAuto"))) {
      phaseCiblage = true;
      carteEnAttente = i;
      recalerCible();
      majSelection(); // range la carte armée dans la main + la surligne (.armee)
    } else {
      jouer(i);
    }
  }

  // Joue la carte `i` sur l'ennemi `cible` (par défaut : la cible courante).
  // Pour les cartes AOE, `cible` est ignoré : tous les ennemis vivants sont touchés.
  function jouer(i, cible = combat.cible) {
    const maintenant = performance.now();
    if (maintenant - _tsDerniereCarteJouee < 200) return; // anti-double-clic
    if (maintenant < _blocageJusqu) return;   // 0,5 s sans jouer après un skip de pioche
    if (enAnimPioche) return; // bloque pendant l'anim de pioche
    _tsDerniereCarteJouee = maintenant;
    const carte = combat.main[i];
    if (!carte) return;
    const elJouee = conteneurMain.children[i] || null; // carte à animer
    // Snapshot AVANT jouerCarte (pour calculer les deltas d'animation).
    const nbAvant = combat.main.length; // pour détecter les cartes piochées en cours de tour
    const pvAvants     = combat.ennemis.map((e) => e.pv);
    const stunAvants   = combat.ennemis.map((e) => e.stun);
    const gelAvants    = combat.ennemis.map((e) => e.gel);
    const confusAvants = combat.ennemis.map((e) => e.confusion);
    const feuAvants    = combat.ennemis.map((e) => e.feu);
    const poisonAvants = combat.ennemis.map((e) => e.poison);
    const sangAvants   = combat.ennemis.map((e) => e.sang);
    const pierreAvant = combat.pierre;
    const hateAvant = combat.hate;
    const pvHerosAvant = combat.pvHeros;
    // Réinitialiser les compteurs d'overkill/over-heal/chaîne avant la résolution.
    combat.ennemis.forEach(e => { e.dernierDegats = 0; e.hitLog = []; e.dernierBouclierAbsorbe = 0; });
    combat.dernierSoinCarte = 0;
    combat.dernierGainAleatoire = null;
    combat.dernieresPiochesFiltre = null; // Lucky Draw : réinitialisé aussi (sinon une valeur périmée faisait clignoter les cartes piochées 0,5 s)
    combat.dernierEchangeMain = null; // Bare Hands : échanges main à animer
    if (!jouerCarte(combat, i, cible)) return; // pas assez de Chaleur, etc.
    jouerSonCarteJouee();                      // la carte quitte la main
    carteJouee = true; // une carte a été jouée → on ne pourra plus fuir ce tour
    if (maitrise) incrementerMaitrise(maitrise, heros, carte.id);

    // Cartes PIOCHÉES par la carte jouée (QUELLE QUE SOIT la forme) : on les retire de
    // la main IMMÉDIATEMENT (synchrone), AVANT le rafraichir ci-dessous, et on verrouille
    // l'agrandissement. Sinon, pendant le délai carte→effet, ces cartes CLIGNOTENT dans
    // la main (~0,3 s) avant leur vraie révélation au centre. On les révèle plus bas.
    let piocheDifferee = null;
    if (combat.dernieresPiochesFiltre) {
      // Lucky Draw : retire tout de suite les cartes RETENUES (garde) de la main.
      for (const { carte: c, garde } of combat.dernieresPiochesFiltre) {
        if (!garde) continue;
        const k = combat.main.indexOf(c);
        if (k >= 0) combat.main.splice(k, 1);
      }
      enAnimPioche = true;
    } else if (combat.dernierEchangeMain) {
      // Échange (défausse + pioche) : retire tout de suite les cartes PIOCHÉES.
      for (const c of combat.dernierEchangeMain.piochees) {
        const k = combat.main.indexOf(c);
        if (k >= 0) combat.main.splice(k, 1);
      }
      enAnimPioche = true;
    } else if (!combat.dernierGainAleatoire) {
      const drawn = combat.main.length - nbAvant + 1;
      if (drawn > 0) {
        piocheDifferee = combat.main.splice(combat.main.length - drawn, drawn);
        enAnimPioche = true; // plus aucune carte de main agrandie pendant l'attente
      }
    }

    if (elJouee) animerCarteJouee(elJouee); // la carte sort, grandit, puis disparaît

    // Input réactivé TOUT DE SUITE (ciblage, main) ; la résolution VISUELLE des
    // effets, elle, est différée de DELAI_CARTE (le temps que la carte s'écarte).
    phaseCiblage = false;
    recalerCible();
    // Après avoir joué (clavier OU souris), on ne relève AUCUNE carte par défaut :
    // l'écran reste lisible pendant l'action. Une carte ne se relève qu'à une action
    // explicite du joueur — flèche clavier (surTouche) ou survol souris de la main
    // (pointerenter, ligne ~373). Même principe qu'après « Fin du tour ».
    selection = -1;
    rafraichir();

    setTimeout(() => {
    // Animer TOUS les ennemis touchés (fonctionne pour 1 cible ET pour AOE).
    // `sonJoue` : on ne joue qu'un son par carte (priorité : dégâts > pierre > buff).
    let quelquUnTouche = false;
    let sonJoue = false;

    // --- Effets non-dégâts (synchrones) : statuts, feu/poison/sang --------
    for (let idx = 0; idx < ennemisUI.length; idx++) {
      const u = ennemisUI[idx];
      const e = combat.ennemis[idx];
      if (!u || !e) continue;
      if (e.stun > stunAvants[idx]) {
        u.secousse = Math.max(u.secousse, 0.3);
        ajouterFlottant(`[ico:etourdi] ${e.stun}`, u.ecran.cx, u.ecran.sommet - 16, "#ffd966");
        if (!sonJoue) { jouerSonSortilege(); sonJoue = true; }
      }
      if (e.gel > gelAvants[idx]) {
        u.secousse = Math.max(u.secousse, 0.3);
        ajouterFlottant(`[ico:gel] ${e.gel}`, u.ecran.cx, u.ecran.sommet - 32, "#9fdfff");
        if (!sonJoue) { jouerSonSortilege(); sonJoue = true; }
      }
      if (e.confusion > confusAvants[idx]) {
        u.secousse = Math.max(u.secousse, 0.3);
        ajouterFlottant(`[ico:etoile] ${e.confusion}`, u.ecran.cx, u.ecran.sommet - 48, "#ffe9a8");
        if (!sonJoue) { jouerSonSortilege(); sonJoue = true; }
      }
      if (!sonJoue && (e.feu > feuAvants[idx] || e.poison > poisonAvants[idx] || e.sang > sangAvants[idx])) {
        jouerSonSortilege(); sonJoue = true;
      }
    }

    // --- Dégâts : staggerés si plusieurs coups (non-AOE), sinon immédiats --
    // Cartes comme Double Strike, Rusty Cleave, Frost Cascade → délai de 120 ms
    // entre chaque coup pour lire ce qui se passe.
    const totalHits = combat.ennemis.reduce((s, e) => s + (e.hitLog?.length || 0), 0);
    const useStagger = !carte.aoe && totalHits > 1;
    if (useStagger) {
      let delay = 0;
      let firstHit = true;
      for (let idx = 0; idx < ennemisUI.length; idx++) {
        const u = ennemisUI[idx];
        const e = combat.ennemis[idx];
        if (!u || !e || !e.hitLog?.length) continue;
        for (let h = 0; h < e.hitLog.length; h++) {
          const hitVal = e.hitLog[h];
          const isLastHitForEnemy = h === e.hitLog.length - 1;
          firstHit = false;
          const d = delay;
          setTimeout(() => {
            animAttaque = 0.25; // RELANCE le bond du héros à CHAQUE coup (multi-attaque)
            jouerSonCoup();
            u.secousse = 0.3;
            // hitVal = dégâts réellement portés aux PV (0 = coup absorbé par le BOUCLIER).
            if (hitVal > 0) ajouterFlottant(`-${hitVal}`, u.ecran.cx, u.ecran.sommet, "#ffe27a");
            else ajouterFlottant("[ico:armures]", u.ecran.cx, u.ecran.sommet, "#9cd3ff");
            if (isLastHitForEnemy) { if (e.pv <= 0) exploser(u); else jouerAnim(u, "touche"); }
            else jouerAnim(u, "touche");
          }, d);
          delay += 170 * lenteur; // coups espacés (un peu plus lents) pour bien les distinguer
        }
      }
      if (totalHits > 0) { quelquUnTouche = true; sonJoue = true; } // pour la logique pierre/hâte
    } else {
      for (let idx = 0; idx < ennemisUI.length; idx++) {
        const u = ennemisUI[idx];
        const e = combat.ennemis[idx];
        if (!u || !e) continue;
        // Part ABSORBÉE par le BOUCLIER (Gobelin blindé & Cie) ce coup-ci, et part
        // réellement portée aux PV (overkill inclus).
        const abs = e.dernierBouclierAbsorbe || 0;
        const dmgAffiche = Math.max(pvAvants[idx] - e.pv, (e.dernierDegats || 0) - abs);
        if (dmgAffiche > 0 || abs > 0) {
          if (!quelquUnTouche) { animAttaque = 0.25; quelquUnTouche = true; jouerSonCoup(); sonJoue = true; }
          u.secousse = 0.3;
          if (e.pv <= 0) exploser(u);
          else jouerAnim(u, "touche");
          if (abs > 0) ajouterFlottant(`[ico:armures]-${abs}`, u.ecran.cx, u.ecran.sommet - 16, "#9cd3ff"); // bouclier entamé
          if (dmgAffiche > 0) ajouterFlottant(`-${dmgAffiche}`, u.ecran.cx, u.ecran.sommet, "#ffe27a");
        }
      }
    }
    if (combat.pierre > pierreAvant) {
      ajouterFlottant(`+${combat.pierre - pierreAvant}`, heroEcran.cx, heroEcran.sommet, "#9cd3ff");
      if (!sonJoue) { jouerSonPierre(); sonJoue = true; }
    }
    if (combat.hate > hateAvant) {
      ajouterFlottant(`[ico:eclair] ${combat.hate}`, heroEcran.cx, heroEcran.sommet, "#dff4ff");
      if (!sonJoue) jouerSonSortilege();
    }
    // Soin : afficher le soin brut (over-heal inclus) s'il vient d'une carte.
    if (combat.dernierSoinCarte > 0) {
      ajouterFlottant(`[ico:coeur]+${combat.dernierSoinCarte}`, heroEcran.cx, heroEcran.sommet - 16, "#7edf82");
    } else if (combat.pvHeros > pvHerosAvant) { // soin induit (ex. set Sang vampirique via regen)
      ajouterFlottant(`[ico:coeur]+${combat.pvHeros - pvHerosAvant}`, heroEcran.cx, heroEcran.sommet - 16, "#7edf82");
    }
    // (Pas de rafraichir() ici : la main a déjà été re-rendue juste après le jeu de
    // la carte. Un 2e rafraichir recréerait le DOM → la carte survolée « resauterait ».)
    verifierFin();
    if (!combat.fini) {
      // Lancer de dés (chaleur-aleatoire) : animation qui roule avant de s'arrêter sur le résultat.
      // Le son négatif éventuel est joué PAR animerDes, à la révélation du résultat.
      if (combat.dernierGainAleatoire) {
        animerDes(combat.dernierGainAleatoire);
      } else if (combat.dernieresPiochesFiltre) {
        // Lucky Draw : les cartes retenues ont DÉJÀ été retirées de la main (plus haut,
        // dès le jeu de la carte) → aucun clignotement. On les révèle une à une au centre.
        const resultats = combat.dernieresPiochesFiltre;
        combat.dernieresPiochesFiltre = null;
        animerPiocheFiltre(resultats, null, (c) => { combat.main.push(c); rafraichir(); });
      } else if (combat.dernierEchangeMain) {
        // Défausse + pioche d'une même carte (Bare Hands, Forge from Ashes…). Les cartes
        // piochées ont DÉJÀ été retirées de la main (plus haut). On montre d'abord la/les
        // carte(s) JETÉE(s) partir, PUIS la/les nouvelle(s) arriver — défausse AVANT pioche.
        const { defaussees, piochees } = combat.dernierEchangeMain;
        combat.dernierEchangeMain = null;
        animerDefausse(defaussees, () =>
          animerPioche(piochees, null, (c) => combat.main.push(c))
        );
      } else if (piocheDifferee) {
        // Cartes piochées EN COURS DE TOUR, déjà retirées de la main plus haut (dès
        // le jeu de la carte). Petite PAUSE (~0,3 s) — piocher instantané est trop
        // sec — puis on les révèle EN GRAND une à une, comme la pioche de début de
        // tour. Le verrou enAnimPioche est déjà posé (aucune carte agrandie entre-temps).
        setTimeout(() => animerPioche(piocheDifferee, null, (c) => combat.main.push(c)), 300);
      }
    }
    }, DELAI_CARTE); // fin de la résolution visuelle différée (délai « carte → effet »)
  }

  // -- Ciblage SOURIS : on saisit une carte et on tire une flèche vers un monstre.
  let drag = null; // { i, el, vise, depart{x,y}, x, y (scène), cibleSurvol }

  // Convertit un point ÉCRAN (clientX/Y) en coords de la SCÈNE (640×360).
  function pointerVersScene(clientX, clientY) {
    const r = ctx.canvas.getBoundingClientRect();
    const bx = (clientX - r.left) * (ctx.canvas.width / r.width);
    const by = (clientY - r.top) * (ctx.canvas.height / r.height);
    const s = Math.min(ctx.canvas.width / 640, ctx.canvas.height / 360);
    const offX = (ctx.canvas.width - 640 * s) / 2;
    const offY = (ctx.canvas.height - 360 * s) / 2;
    return { x: (bx - offX) / s, y: (by - offY) / s };
  }
  function elementVersScene(el) {
    const r = el.getBoundingClientRect();
    return pointerVersScene(r.left + r.width / 2, r.top); // haut-centre de la carte
  }
  // Quel ennemi vivant est sous ce point (coords scène) ? -1 sinon.
  function ennemiSousPoint(sx, sy) {
    for (let i = 0; i < ennemisUI.length; i++) {
      const u = ennemisUI[i];
      if (u.e.pv <= 0 || u.partis) continue;
      const dl = (u.spr.caseL * u.echelle) / 2 + 8;
      if (Math.abs(sx - u.ecran.cx) <= dl && sy >= u.ecran.haut - 12 && sy <= u.ecran.sol + 12) return i;
    }
    return -1;
  }

  // SURVOL À LA SOURIS (hors ciblage) : le monstre pointé passe AU PREMIER PLAN,
  // halo doré compris, avec sa barre de vie et son intention par-dessus tout le
  // reste. Sert à LIRE une mêlée serrée sans avoir à sortir une carte.
  let survolEnnemi = -1;
  function surSurvolScene(ev) {
    if (drag || enPause) { survolEnnemi = -1; return; }
    const p = pointerVersScene(ev.clientX, ev.clientY);
    survolEnnemi = ennemiSousPoint(p.x, p.y);
  }
  function surSortieScene() { survolEnnemi = -1; }
  ctx.canvas.addEventListener("pointermove", surSurvolScene);
  ctx.canvas.addEventListener("pointerleave", surSortieScene);
  // L'unité survolée, si elle est toujours valable (elle a pu mourir depuis).
  function uniteSurvolee() {
    // Pendant qu'une carte est en main, c'est le CIBLAGE qui commande : deux halos
    // dorés à l'écran ne diraient plus qui va être frappé.
    if (drag || enPause) return null;
    const u = survolEnnemi >= 0 ? ennemisUI[survolEnnemi] : null;
    return u && u.e.pv > 0 && !u.partis && !u.mort.actif ? u : null;
  }

  function debutDrag(i, el, ev) {
    if (enPause) return; // combat gelé (menu pause, marché du Fou) : la souris non plus ne joue pas
    if (combat.fini || !combat.tourJoueur || phaseCiblage) return;
    const carte = combat.main[i];
    if (!carte || carte.cout > combat.chaleur) return; // injouable
    ev.preventDefault();
    const p = pointerVersScene(ev.clientX, ev.clientY);
    drag = {
      i, el,
      // Flèche de ciblage UNIQUEMENT si la carte est offensive, non-AOE, et que
      // plusieurs ennemis sont en vie (sinon un simple clic suffit).
      vise: necessiteCiblage(carte, indicesVivants().length, getPreference("cibleAuto")),
      depart: elementVersScene(el),
      x: p.x, y: p.y,
      cibleSurvol: -1,
    };
    if (drag.vise) {
      drag.cibleSurvol = ennemiSousPoint(p.x, p.y);
      ctx.canvas.style.cursor = "none"; // le réticule rouge dessiné REMPLACE le curseur
      el.classList.add("armee");        // la carte se RANGE (bas + surlignée) le temps du ciblage
    }
    window.addEventListener("pointermove", surDragMove);
    window.addEventListener("pointerup", surDragUp);
  }
  function surDragMove(ev) {
    if (!drag) return;
    const p = pointerVersScene(ev.clientX, ev.clientY);
    drag.x = p.x; drag.y = p.y;
    if (drag.vise) drag.cibleSurvol = ennemiSousPoint(p.x, p.y);
  }
  function surDragUp(ev) {
    window.removeEventListener("pointermove", surDragMove);
    window.removeEventListener("pointerup", surDragUp);
    ctx.canvas.style.cursor = ""; // fin du drag → on rend le vrai curseur
    const d = drag; drag = null;
    if (!d) return;
    d.el.classList.remove("armee"); // la carte revient en main (jouée ou annulée)
    if (d.vise) {
      if (d.cibleSurvol >= 0) jouer(d.i, d.cibleSurvol); // lâché SUR un ennemi → joue
      // lâché ailleurs → annulé (la carte reste en main)
    } else {
      // Carte sans cible (défense) : jouée si on RELÂCHE sur la carte elle-même (clic)
      // ou en la tirant vers le HAUT (dans la zone de jeu, au-dessus de la carte).
      // Relâcher À CÔTÉ (gauche/droite, au niveau de la main) ou EN DESSOUS = on a changé
      // d'avis → annulé, la carte reste en main.
      const r = d.el.getBoundingClientRect();
      const surLaCarte = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY <= r.bottom;
      const auDessus = ev.clientY < r.top;
      if (surLaCarte || auDessus) jouer(d.i);
    }
  }

  // Boucle de combat ATB : l'initiative (jauges de vitesse) désigne QUI agit.
  // Héros désigné → on attend qu'il joue (End Turn) ; ennemi désigné → il agit,
  // puis on enchaîne après une courte pause (lisibilité).
  const PAS_AVANT = 0.7 * lenteur;   // pause après End Turn AVANT le 1er ennemi (respire un peu)
  const PAS_ENNEMI = 0.55 * lenteur; // pause après CHAQUE action ennemie (× lenteur)
  const PAUSE_AVANT_PIOCHE = 500;    // pause (ms) après la fin des attaques ennemies AVANT la pioche du héros

  function finDeTour() {
    if (enPause) return; // combat gelé : ni le clavier ni le bouton ne passent
    if (phaseCiblage || combat.fini || !combat.tourJoueur) return;
    if (enAnimPioche) return;
    const feuAvants = combat.ennemis.map((e) => e.feu);
    finirTourHeros(combat); // défausse la main + propage le Feu → l'initiative reprend
    // Hâte à 10 : le héros rejoue tout de suite (tous ses stacks de Hâte consommés).
    if (combat.doubleTourHate) ajouterFlottant("⏩ Double turn!", heroEcran.cx, heroEcran.sommet - 64, "#ffe9a8");
    // Propagation du Feu (fin de tour) : un floater 🔥 sur chaque voisin qui en reçoit.
    let propage = false;
    combat.ennemis.forEach((e, idx) => {
      const u = ennemisUI[idx];
      if (!u || !e || e.pv <= 0) return;
      const gain = e.feu - feuAvants[idx];
      if (gain > 0) {
        u.secousse = 0.3;
        ajouterFlottant(`[ico:flamme]+${gain}`, u.ecran.cx, u.ecran.sommet - 16, "#ff8a2c");
        propage = true;
      }
    });
    if (propage) jouerSonSortilege();
    minuterie = PAS_AVANT;
    rafraichir();           // main vide, boutons grisés
  }

  // Tenter de FUIR. Confirmation d'abord (action sans retour : aucune récompense).
  // À la validation : 1 chance sur 5 d'ÉCHOUER → message « raté » + on passe juste
  // le tour (comme End Turn). Sinon la fuite réussit → fin du combat sans butin.
  function tenterFuite() {
    if (enPause) return; // combat gelé : ni le clavier ni le bouton ne passent
    if (phaseCiblage || combat.fini || !combat.tourJoueur || enAnimPioche) return;
    if (carteJouee) return; // déjà joué une carte ce tour → fuite interdite (raccourci clavier)
    if (confirmationActive()) return;
    // Plus il y a de monstres VIVANTS, plus la fuite est dure (chance de réussite).
    const vivants = combat.ennemis.filter(ennemiVivant);
    const nMobs = vivants.length;
    // LAPIN BLANC : la fuite dépend du STADE. Gentil (1) → on file toujours ; enragé
    // (2) → plus dur ; monstrueux (3) → on ne s'échappe presque plus. On prend le stade
    // le plus AVANCÉ présent (le pire cas). Ne s'applique QUE si TOUS les vivants sont des lapins.
    const lapins = vivants.filter((e) => e.def.famille === "lapin");
    let reussite;
    if (lapins.length && lapins.length === nMobs) {
      const stadeMax = Math.max(...lapins.map((e) => e.def.stade ?? 1));
      const CHANCE_LAPIN = { 1: 1.0, 2: 0.35, 3: 0.07 };
      reussite = CHANCE_LAPIN[stadeMax] ?? 0.35;
    } else {
      const CHANCE_FUITE = { 1: 1 / 2, 2: 1 / 3, 3: 1 / 4, 4: 1 / 4, 5: 1 / 5 };
      reussite = CHANCE_FUITE[nMobs] ?? 1 / 5;
    }
    demanderConfirmation(
      {
        titre: t("combat.fuiteConfTitre"),
        message: t("combat.fuiteConfMsg", { pct: Math.round(reussite * 100) }),
        texteOui: t("combat.fuiteOui"),
        texteNon: t("combat.fuiteNon"),
        danger: true,
      },
      () => {
        if (combat.fini || !combat.tourJoueur) return; // l'état a pu changer entre-temps
        if (Math.random() < reussite) {
          // Réussite : fin du combat sans vainqueur. Côté principal.js, surFin("fuite")
          // restaure l'exploration SANS butin et rafraîchit la grâce.
          fuirCombat(combat);
          jouerSonPioche();
          verifierFin(); // amorce le délai → la boucle ferme le combat (comme une victoire)
        } else {
          // Échec : on signale et on passe le tour comme un End Turn.
          ajouterFlottant(t("combat.fuiteRatee"), heroEcran.cx, heroEcran.sommet - 24, "#ff6a58");
          jouerSonNegatif();
          finDeTour();
        }
      },
    );
  }

  // Un pas de la timeline : désigne le prochain acteur et le fait agir.
  function traiterProchain() {
    if (combat.fini) { verifierFin(); return; }
    const acteur = avancerInitiative(combat);
    acteurCourant = acteur; // pour la file des tours (1re case = acteur courant)
    if (acteur.id === "heros") {
      const nbAvantTour = combat.main.length; // snapshot avant la pioche (= 0 normalement)
      carteJouee = false;         // nouveau tour du héros → la fuite redevient possible
      selection = -1;             // nouveau tour : AUCUNE carte levée par défaut
                                  // (sinon une carte reste en surbrillance même souris ailleurs)
      relacherJauges();           // plus aucun coup en vol : les jauges rattrapent
      commencerTourHeros(combat); // recharge Chaleur + statuts du héros + pioche
      // Un MONSTRE FUYARD a pu s'échapper à cet instant (cf. fuiteApresToursHeros) :
      // le combat est alors déjà fini, on n'ouvre pas le tour.
      if (combat.fini) { verifierFin(); return; }
      if (combat.tourSaute) {     // glace brisée : le héros est gelé solide, il saute son tour
        animerGelExplosionHeros();
        minuterie = PAS_ENNEMI;   // courte pause, puis l'initiative reprend
        rafraichir();
        if (combat.fini) verifierFin();
        return;
      }
      animerDebutTourHeros();
      recalerCible();
      // Extraire les nouvelles cartes pour les révéler une à une dans la main pendant
      // l'animation (avant rafraichir, la main ne les contient pas encore).
      const cartesAReveler = combat.main.splice(nbAvantTour);
      rafraichir();               // main partielle/vide, input réactivé
      if (combat.fini) { verifierFin(); return; } // mort de surchauffe/poison au début du tour
      // Montre les cartes piochées en grand au centre (800 ms chacune) et les ajoute
      // une à une dans la main au fur et à mesure de l'animation.
      const lancerPioche = () => animerPioche(cartesAReveler, null, (c) => combat.main.push(c));
      if (premiereMainCombat) {
        // Tout 1er tour : on patiente 1 s (scène figée, main vide) avant de lancer la
        // pioche — l'ouverture du combat est moins brutale qu'un jaillissement instantané.
        premiereMainCombat = false;
        enAnimPioche = true; // verrouille la main pendant l'attente
        setTimeout(lancerPioche, 1000);
      } else {
        // Pause AVANT la pioche : laisse respirer entre la fin des attaques des
        // monstres et l'arrivée de la nouvelle main (+0,5 s, cf. PAUSE_AVANT_PIOCHE).
        enAnimPioche = true; // verrouille la main pendant l'attente
        setTimeout(lancerPioche, PAUSE_AVANT_PIOCHE);
      }
    } else {
      const pierreAvantTour = combat.pierre;
      const evt = agirEnnemi(combat, acteur.i);
      animerEnnemi(acteur.i, evt, pierreAvantTour);
      // Une action CONFUSE joue son fil de bascule : on laisse le temps à l'animation
      // avant de passer à l'acteur suivant.
      minuterie = PAS_ENNEMI + (evt.confus ? LC_TOTAL : 0);
      if (combat.fini) { rafraichir(); verifierFin(); }
    }
  }

  // Statuts du héros au début de SON tour (surchauffe / poison / feu).
  function animerDebutTourHeros() {
    if (combat.derniereBrulure > 0) { secousseHeros = 0.3; pulserJauge(); }
    if (combat.dernierPoisonHeros > 0) { secousseHeros = 0.3; ajouterFlottant(`[ico:crane]${combat.dernierPoisonHeros}`, heroEcran.cx, heroEcran.sommet - 32, "#7ec850"); }
    if (combat.dernierFeuHeros > 0) { secousseHeros = 0.3; ajouterFlottant(`[ico:flamme]${combat.dernierFeuHeros}`, heroEcran.cx, heroEcran.sommet - 48, "#ff8a2c"); }
    if (combat.dernierSoin > 0) ajouterFlottant(`[ico:coeur]+${combat.dernierSoin}`, heroEcran.cx, heroEcran.sommet - 16, "#7edf82"); // régénération
    if (combat.dernierGainPierrePerm > 0) ajouterFlottant(`[ico:armures]+${combat.dernierGainPierrePerm}`, heroEcran.cx, heroEcran.sommet - 64, "#ffd24a"); // pierre permanente par tour (armures lourdes)
  }

  // Glace brisée sur le HÉROS : il a atteint 8 stacks de Gel → dégâts + tour sauté.
  function animerGelExplosionHeros() {
    secousseHeros = 0.4;
    ajouterFlottant(`[ico:explosion] -${combat.gelExplosionHeros}`, heroEcran.cx, heroEcran.sommet - 48, "#9fdfff");
    jouerSonCoup();
  }

  // Anime l'action d'UN ennemi (statuts, mort, ou attaque/sort). Étourdi → rien.
  // `pierreAvantTour` : valeur de Pierre du héros avant l'action (pour choisir son métallique).
  function animerEnnemi(i, evt, pierreAvantTour = 0) {
    const u = ennemisUI[i];
    if (!u) return;
    // Hâte à 10 : l'ennemi rejoue tout de suite (ses stacks de Hâte sont consommés).
    if (evt.doubleTour) ajouterFlottant("[ico:rapide] ×2", u.ecran.cx, u.ecran.sommet - 64, "#ffe9a8");
    if (evt.poison > 0) { u.secousse = 0.3; ajouterFlottant(`[ico:crane]${evt.poison}`, u.ecran.cx, u.ecran.sommet, "#7ec850"); }
    if (evt.feu > 0) { u.secousse = 0.3; ajouterFlottant(`[ico:flamme]${evt.feu}`, u.ecran.cx, u.ecran.sommet - 16, "#ff8a2c"); }
    if (evt.sang > 0) { u.secousse = 0.3; ajouterFlottant(`[ico:sang]${evt.sang}`, u.ecran.cx, u.ecran.sommet - 32, "#e05a5a"); }
    // Glace brisée : 8 stacks de Gel atteints → l'ennemi se brise (dégâts + tour sauté).
    if (evt.gelExplosion > 0) {
      u.secousse = 0.4;
      ajouterFlottant(`[ico:explosion] -${evt.gelExplosion}`, u.ecran.cx, u.ecran.sommet - 48, "#9fdfff");
      jouerSonCoup();
    }
    if (evt.soin > 0) ajouterFlottant(`+${evt.soin}`, heroEcran.cx, heroEcran.sommet - 16, "#86e08a");
    // GOBELIN KABOOM — la mèche brûle (télégraphe) : petite secousse + étincelle, rien d'autre.
    if (evt.mecheCharge >= 0) {
      u.secousse = 0.3;
      ajouterFlottant("[ico:bombe]", u.ecran.cx, u.ecran.sommet - 8, "#ffb03a");
      jouerSonSortilege();
      return;
    }
    // GOBELIN KABOOM — EXPLOSION : il se fait sauter (grosse détonation) et blesse le héros.
    if (evt.explose) {
      if (!u.mort.actif && !u.partis) exploser(u); // détonation + il meurt
      secousseHeros = 0.4;
      poufImpact(heroEcran.cx, heroEcran.sol);
      if (evt.attaque > 0) ajouterFlottant(`[ico:explosion] -${evt.attaque}`, heroEcran.cx, heroEcran.sommet, "#ff7a4a");
      else if (evt.armureAbsorbe > 0) ajouterFlottant(`[ico:explosion] -${evt.armureAbsorbe}`, heroEcran.cx, heroEcran.sommet, "#9cd3ff");
      jouerSonCoup();
      return;
    }
    // Mort par statut : on n'explose QUE si l'ennemi est réellement mort. Un ennemi
    // « à évolution » (Lapin blanc) a déjà été remis à PV pleins par le moteur → il
    // ne doit pas exploser, il évoluera (flash géré à la détection d'évolution).
    if (evt.mortStatut) { if (u.e.pv <= 0 && !u.mort.actif && !u.partis) exploser(u); return; }
    if (evt.attaque > 0 || evt.armureAbsorbe > 0) { // il frappe : PV perdus OU armure entamée
      // SYNCHRO : l'IMPACT (poussière, secousse, chiffre, son) est retardé jusqu'au
      // CONTACT — le pic du bond (p≈0.56 de l'anim d'attaque). ATTAQUE MULTI-COUPS
      // (ex. Skirmisher 2×) : on REJOUE le bond à chaque coup, espacés pour la lisibilité.
      const delaiImpact = DUREE_ATTAQUE_PROC * 0.56 * (u.vitAnim ?? 1) * 1000; // ms
      const coups = (evt.coups && evt.coups.length > 1) ? evt.coups : [evt.attaque || evt.armureAbsorbe];
      const ecart = 260 * lenteur; // espacement entre deux coups d'une même attaque
      aff.coupsEnVol += coups.length;   // les jauges attendent le contact
      if (evt.riposteRenvoi > 0) u.coupsEnVol += 1;  // sa barre à lui attend aussi
      coups.forEach((deg, h) => {
        const dernier = h === coups.length - 1;
        setTimeout(() => {
          jouerAnim(u, "attaque");                 // (re)lance le bond d'attaque à chaque coup
          setTimeout(() => {
            impactSurHeros();                      // c'est MAINTENANT que la vie descend
            poufImpact(heroEcran.cx, heroEcran.sol);
            secousseHeros = 0.3;
            if (deg > 0) ajouterFlottant(`-${deg}`, heroEcran.cx, heroEcran.sommet, "#ff7a7a");
            else if (dernier && evt.attaque === 0) ajouterFlottant(`-${evt.armureAbsorbe}`, heroEcran.cx, heroEcran.sommet, "#9cd3ff");
            if (pierreAvantTour > 0) jouerSonCoupArmure(); else jouerSonHerosTouche();
            if (dernier) {
              // LA RIPOSTE se voit ENFIN. Le moteur renvoyait les dégâts à
              // l'attaquant depuis toujours, mais rien ne le montrait : sa barre
              // descendait toute seule, sans chiffre, décalée de la frappe. On la
              // porte maintenant au MÊME instant que le coup qui l'a déclenchée.
              if (evt.riposteRenvoi > 0) {
                u.secousse = 0.3;
                u.coupsEnVol = Math.max(0, u.coupsEnVol - 1);
                u.pvCible = u.e.pv;
                ajouterFlottant(`[ico:armures]-${evt.riposteRenvoi}`, u.ecran.cx, u.ecran.sommet, "#c0e0ff");
                jouerSonCoupArmure();
              }
              if (evt.poisonHero > 0) ajouterFlottant(`[ico:crane]${evt.poisonHero}`, heroEcran.cx, heroEcran.sommet - 26, "#7ec850");
              if (evt.brulureRetour > 0) ajouterFlottant(`[ico:flamme]${evt.brulureRetour}`, u.ecran.cx, u.ecran.sommet - 16, "#ff8a2c");
              if (evt.confusionRetour > 0) ajouterFlottant(`[ico:etoile]${evt.confusionRetour}`, u.ecran.cx, u.ecran.sommet - 32, "#ffe9a8");
            }
          }, delaiImpact);
        }, h * ecart);
      });
    }
    if (evt.attaqueAllie > 0) { // Confusion : il frappe un allié (ou lui-même) au lieu du héros
      jouerAnim(u, "attaque");
      const victime = ennemisUI[evt.idxAttaqueAllie];
      if (victime) {
        // Attaquant À DISTANCE confus : fil rouge qui visait le héros puis dévie sur
        // la victime réelle (les mêlées, elles, montrent déjà le coup par la secousse).
        if (u.e.def?.affix === "range") lancerLienConfus(i, u.ecran, heroEcran, victime.ecran, "#ff7a7a");
        victime.secousse = Math.max(victime.secousse, 0.3);
        if (combat.ennemis[evt.idxAttaqueAllie]?.pv <= 0) exploser(victime);
        else jouerAnim(victime, "touche");
        ajouterFlottant(`-${evt.attaqueAllie}`, victime.ecran.cx, victime.ecran.sommet, "#ff7a7a");
        ajouterFlottant(`[ico:etoile]`, u.ecran.cx, u.ecran.sommet - 16, "#ffe9a8"); // signale la frappe confuse
      }
      jouerSonCoup();
    }
    // SOIN du chaman. Normal : le fil vert de preview a déjà pointé la cible ; on
    // pose le floater tout de suite. CONFUS : le fil part vers la cible affichée puis
    // DÉVIE vers la cible réelle (héros ou autre allié) — floater à l'arrivée du fil.
    if (evt.soin_allie > 0 || evt.soin_heros > 0) {
      jouerAnim(u, "attaque");
      const versHeros = evt.soin_heros > 0;
      const realEcran = versHeros ? heroEcran : (ennemisUI[evt.idx_soin]?.ecran ?? u.ecran);
      const valeur = versHeros ? evt.soin_heros : evt.soin_allie;
      const floater = () => ajouterFlottant(`[ico:coeur]+${valeur}`, realEcran.cx, realEcran.sommet - (versHeros ? 16 : 0), "#7edf82");
      if (evt.confus) {
        const prevu = ennemisUI[evt.idx_soin_prevu]?.ecran ?? realEcran;
        lancerLienConfus(i, u.ecran, prevu, realEcran, "#7edf82");
        setTimeout(() => { floater(); jouerSonSortilege(); }, (LC_VISE + LC_DEVIE) * 1000);
      } else {
        floater(); jouerSonSortilege();
      }
    }
    // BUFF de Hâte. Normal : tout le groupe (floater sur le chaman). CONFUS : un SEUL
    // bénéficiaire au hasard (un allié, ou le HÉROS par erreur) → fil qui dévie vers lui.
    if (evt.haste_allie > 0 || evt.haste_heros > 0) {
      jouerAnim(u, "attaque");
      if (evt.confus) {
        const versHeros = evt.haste_heros > 0;
        const realEcran = versHeros ? heroEcran : (ennemisUI[evt.idx_haste]?.ecran ?? u.ecran);
        const valeur = versHeros ? evt.haste_heros : evt.haste_allie;
        lancerLienConfus(i, u.ecran, null, realEcran, "#dff4ff");
        setTimeout(() => {
          ajouterFlottant(`[ico:eclair]×${valeur}`, realEcran.cx, realEcran.sommet, "#dff4ff");
          if (versHeros) ajouterFlottant("[ico:etoile]", u.ecran.cx, u.ecran.sommet - 16, "#ffe9a8");
          jouerSonSortilege();
        }, (LC_VISE + LC_DEVIE) * 1000);
      } else {
        ajouterFlottant(`[ico:eclair]×${evt.haste_allie}`, u.ecran.cx, u.ecran.sommet, "#dff4ff");
        jouerSonSortilege();
      }
    }
    // PORTE-ÉTENDARD : en plus de la Hâte, il renforce les DÉGÂTS des alliés (floater doré).
    if (evt.buffDegats > 0) {
      jouerAnim(u, "attaque");
      ajouterFlottant(`[ico:armes]+${evt.buffDegats}`, u.ecran.cx, u.ecran.sommet - 18, "#ffcf57");
    }
    // GOBELIN DÉFENSEUR : il donne du BOUCLIER à ses alliés (floater bleu bouclier).
    if (evt.bouclier_allie > 0) {
      jouerAnim(u, "attaque");
      ajouterFlottant(`[ico:armures]+${evt.bouclier_allie}`, u.ecran.cx, u.ecran.sommet, "#9cd3ff");
      jouerSonSortilege();
    }
    // evt.stun → on n'affiche AUCUNE animation
    // Filet de sécurité : si l'ennemi est MORT au cours de sa propre action sans que
    // son explosion ait déjà été déclenchée (cas des dégâts de rétorsion d'un passif
    // comme le Warding Shield / Épines, qui ne posent pas evt.mortStatut), on l'anime
    // ici. Les dégâts qu'il a infligés au héros ont déjà été affichés au-dessus.
    // Sans ça, l'ennemi restait figé à l'écran alors qu'il était bel et bien mort.
    if (u.e.pv <= 0 && !u.mort.actif && !u.partis) exploser(u);
  }

  function terminer() {
    texteResultat.textContent = combat.resultat === "victoire" ? t("combat.victoire") : t("combat.defaite");
    panneauResultat.hidden = false;
  }

  function fermer() {
    fondCombat.hidden = true;
    overlay.hidden = true;
    panneauResultat.hidden = true;
    boutonFin.removeEventListener("click", finDeTour);
    boutonFuite.removeEventListener("click", tenterFuite);
    boutonContinuer.removeEventListener("click", fermer);
    window.removeEventListener("keydown", surTouche, true);
    window.removeEventListener("pointermove", surDragMove); // au cas où un drag traîne
    ctx.canvas.removeEventListener("pointermove", surSurvolScene);
    ctx.canvas.removeEventListener("pointerleave", surSortieScene);
    window.removeEventListener("pointerup", surDragUp);
    conteneurMain.removeEventListener("pointerleave", surSortieMain);
    ctx.canvas.style.cursor = ""; // au cas où on ferme pendant un ciblage souris
    heros.pv = combat.pvHeros; // la vie persiste vers la carte
    // On transmet les DÉFINITIONS FINALES des ennemis (après d'éventuelles évolutions —
    // ex. le Lapin blanc arrivé au stade 3) : c'est le butin/XP de ce qu'ils sont DEVENUS
    // qui doit être versé, pas celui du stade de départ.
    // 3e argument : un instantané de l'état FINAL des ennemis. Sert à décider ce qui
    // suit quand personne n'a gagné — ex. le Fou du roi qui s'échappe vole 200 🪙
    // SEULEMENT si on l'a touché. (Argument optionnel : les autres appels l'ignorent.)
    surFin(combat.resultat, combat.ennemis.map((e) => e.def),
      { ennemis: combat.ennemis.map((e) => ({ id: e.def?.id, pv: e.pv, pvMax: e.pvMax })) });
  }

  boutonFin.addEventListener("click", finDeTour);
  boutonFin.addEventListener("pointerenter", () => {
    if (!drag) { selection = elementsNavigables().length - 2; majSelection(); } // avant-dernier = End Turn
  });
  boutonFuite.addEventListener("click", tenterFuite);
  boutonFuite.addEventListener("pointerenter", () => {
    if (!drag) { selection = elementsNavigables().length - 1; majSelection(); } // dernier = Flee
  });
  boutonContinuer.addEventListener("click", fermer);
  window.addEventListener("keydown", surTouche, true);
  panneauResultat.hidden = true;
  overlay.hidden = false;
  traiterProchain(); // l'initiative désigne le 1er acteur (le héros au départ) → 1re main
  rafraichir();
  majJauge();

  // -- Boucle : animations + dessin ----------------------------------------
  function mettreAJour(dt) {
    // Pendant une animation de pioche : on neutralise l'agrandissement au SURVOL
    // (le clavier est déjà masqué via majSelection) → plus de « flash » de carte
    // survolée juste avant que la pioche prenne le relais.
    conteneurMain.classList.toggle("anim-pioche", enAnimPioche);
    if (enPause) return; // menu pause ouvert : tout est figé (initiative, anims…)
    // Hors coup en vol, les cibles collent au modèle (poison, soins, surchauffe,
    // actions du héros… tout ce qui n'a pas d'animation de frappe à attendre).
    if (aff.coupsEnVol === 0) { aff.pvCible = combat.pvHeros; aff.pierreCible = combat.pierre; }
    aff.pvHeros += (aff.pvCible - aff.pvHeros) * Math.min(1, dt * 8);
    aff.pierre += (aff.pierreCible - aff.pierre) * Math.min(1, dt * 10);
    aff.chaleur += (combat.chaleur - aff.chaleur) * Math.min(1, dt * 9);
    aff.initHeros += (ratioInitiativeHeros(combat) - aff.initHeros) * Math.min(1, dt * 6);
    majJauge();
    temps += dt;

    // DISLOCATION détectée (Tour de siège → équipage) : on reconstruit la scène.
    if ((combat.splitPulse || 0) !== vuSplitPulse) reconstruireApresSplit();

    // FORCE COLLECTIVE des champignons : le moteur la recalcule à chaque mort. Si elle a
    // changé (un champignon est tombé), on rafraîchit l'affichage du bonus côté monstres.
    if ((combat.forceChampi || 0) !== vuForceChampi) rendrePermanentsMonstres();

    for (const u of ennemisUI) {
      // ÉVOLUTION détectée (le moteur a changé le stade de cet ennemi) : on reconstruit
      // sa pose (nouveau sprite) + on lance le flash blanc + un son. À faire AVANT le
      // reste (les calculs ci-dessous lisent u.spr / u.e.pv du nouveau stade).
      if ((u.e.evolue || 0) !== u.evoCount) {
        reconstruireVisuelEnnemi(u);
        ajouterFlottant("[ico:etoile]", u.ecran.cx, u.ecran.sommet - 20, "#ffffff");
        jouerSonSortilege?.();
      }
      if (u.flashEvo > 0) u.flashEvo = Math.max(0, u.flashEvo - dt / 0.5); // flash ~0,5 s
      if (!u.coupsEnVol) u.pvCible = u.e.pv;
      u.affPv += (u.pvCible - u.affPv) * Math.min(1, dt * 8);
      u.affInit += (ratioInitiativeEnnemi(u.e) - u.affInit) * Math.min(1, dt * 6);
      u.anim.t += dt;
      if (u.spr.statique) {
        // Monstre « image fixe + effets » : pas de frames, on borne juste la
        // DURÉE de l'action procédurale (cf. dessinerEnnemiStatique). Les durées
        // sont modulées par la vitesse du monstre (rapide = anim plus courte).
        const base = { attaque: DUREE_ATTAQUE_PROC, touche: DUREE_TOUCHE_PROC }[u.anim.nom];
        if (base && u.anim.t >= base * u.vitAnim) u.anim = { nom: "debout", t: 0 };
      } else {
        const def = u.spr.anims[u.anim.nom] ?? u.spr.anims.debout;
        if (!def.boucle && u.anim.t * def.ips >= def.frames.length &&
            (u.anim.nom === "touche" || u.anim.nom === "attaque")) {
          u.anim = { nom: "debout", t: 0 };
        }
      }
      u.secousse = Math.max(0, u.secousse - dt);
      if (u.mort.actif) { u.mort.t += dt; if (u.mort.t > 0.35) u.partis = true; }
    }

    animAttaque = Math.max(0, animAttaque - dt);
    secousseHeros = Math.max(0, secousseHeros - dt);
    for (const f of flottants) f.t -= dt * 0.9;
    for (let i = flottants.length - 1; i >= 0; i--) {
      if (flottants[i].t <= 0) flottants.splice(i, 1);
    }

    for (const p of particules) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === "braise") { p.vy += (p.g ?? 36) * dt; p.vx *= 0.96; }
      else if (p.type === "fumee") { p.vy -= (p.g ?? 2.4) * dt; p.taille += (p.gs ?? 5.6) * dt; }
      else if (p.type === "flash") { p.taille += (p.g ?? 72) * dt; }
      p.vie -= dt;
    }
    for (let i = particules.length - 1; i >= 0; i--) {
      if (particules[i].vie <= 0) particules.splice(i, 1);
    }

    // Timeline ATB : tant que ce n'est pas au héros de jouer, on enchaîne les
    // acteurs (ennemis) après une courte pause.
    if (!combat.fini && !combat.tourJoueur && panneauResultat.hidden) {
      minuterie -= dt;
      if (minuterie <= 0) traiterProchain();
    }

    if (delaiFin >= 0 && !termine) {
      delaiFin -= dt;
      if (delaiFin <= 0) {
        termine = true;
        // Victoire : on enchaîne direct sur la fenêtre de butin (côté principal,
        // via surFin). Défaite : on montre l'écran « Defeat ».
        // "fuite-monstre" = l'ennemi s'est échappé : pas d'écran « Defeat », on
        // rend la main à l'exploration comme pour une fuite du héros.
        if (combat.resultat === "victoire" || combat.resultat === "fuite"
            || combat.resultat === "fuite-monstre" || combat.resultat === "depart-monstre") fermer();
        else terminer();
      }
    }
    alerteVie(combat.pvHeros / combat.pvHerosMax);
  }

  // États sous la barre (poison/feu). L'armure (Pierre, héros) = bouclier bleu.
  // Chaque état porte une `nature` : "buff" (bonus, pastille verte, rangée du
  // HAUT) ou "malus" (debuff, pastille rouge, rangée du BAS) — cf. dessinerEtats.
  function etatsHeros() {
    const l = [];
    if (combat.hate > 0) l.push({ texte: `[ico:eclair]${combat.hate}`, couleur: "#dff4ff", nature: "buff" });
    if (combat.hatePerm > 0) l.push({ texte: `[ico:eclair]+${combat.hatePerm}`, couleur: "#b0e8ff", nature: "buff" }); // Hâte permanente (Long Run)
    if (combat.force > 0) l.push({ texte: `[ico:force]${combat.force}`, couleur: "#ffb070", nature: "buff" });
    if (combat.regen > 0) l.push({ texte: `[ico:coeur]${combat.regen}`, couleur: "#7edf82", nature: "buff" });
    if (combat.riposte > 0) l.push({ texte: `[ico:armures]${combat.riposte}`, couleur: "#c0e0ff", nature: "buff" }); // Riposte : renvoie les dégâts de mêlée
    if (combat.toursBonus > 0) l.push({ texte: `[ico:rapide]${combat.toursBonus}`, couleur: "#ffe9a8", nature: "buff" }); // Tours bonus (Unstoppable)
    if (combat.poisonHeros > 0) l.push({ texte: `[ico:crane]${combat.poisonHeros}`, couleur: "#7ec850", nature: "malus" });
    if (combat.feuHeros > 0) l.push({ texte: `[ico:flamme]${combat.feuHeros}`, couleur: "#ff8a2c", nature: "malus" });
    if (combat.gelHeros > 0) l.push({ texte: combat.gelHeros >= GEL_EXPLOSION ? `[ico:explosion]${combat.gelHeros}` : `[ico:gel]${combat.gelHeros}`, couleur: "#9fdfff", nature: "malus" });
    return l;
  }
  function etatsEnnemi(e) {
    const l = [];
    if (e.haste > 0) l.push({ texte: `[ico:eclair]${e.haste}`, couleur: "#dff4ff", nature: "buff" }); // Hâte (+30% vitesse)
    if (e.poison > 0) l.push({ texte: `[ico:crane]${e.poison}`, couleur: "#7ec850", nature: "malus" });
    if (e.feu > 0) l.push({ texte: `[ico:flamme]${e.feu}`, couleur: "#ff8a2c", nature: "malus" });
    if (e.sang > 0) l.push({ texte: `[ico:sang]${e.sang}`, couleur: "#e05a5a", nature: "malus" });
    if (e.stun > 0) l.push({ texte: `[ico:etourdi]${e.stun}`, couleur: "#ffd966", nature: "malus" }); // tours d'étourdissement restants
    // Gel (−30% vitesse) ; à 8 stacks la glace va se briser au prochain tour → 💥 télégraphe.
    if (e.gel > 0) l.push({ texte: e.gel >= GEL_EXPLOSION ? `[ico:explosion]${e.gel}` : `[ico:gel]${e.gel}`, couleur: "#9fdfff", nature: "malus" });
    if (e.confusion > 0) l.push({ texte: `[ico:etoile]${e.confusion}`, couleur: "#ffe9a8", nature: "malus" }); // Confusion (frappe au hasard)
    // JUGEMENT (set béni par Dunïr) : +N à CHAQUE blessure subie. Ne s'écoule pas,
    // d'où la balance plutôt qu'un compte à rebours.
    if (e.jugement > 0) l.push({ texte: `[ico:banque]${e.jugement}`, couleur: "#ffd76a", nature: "malus" });
    return l;
  }

  // Index de l'ennemi vivant qui agira le prochain (premier dans la file après
  // l'acteur courant). Renvoie -1 si aucun ennemi n'est en file.
  function prochainEnnemiIndex() {
    const file = acteurCourant
      ? [acteurCourant, ...simulerFile(combat, FILE_N)]
      : simulerFile(combat, FILE_N);
    const prochain = file.slice(1).find((a) => a.id === "ennemi");
    return prochain ? prochain.i : -1;
  }

  // La file d'ordre des tours, en haut : acteur courant + prochains (initiative).
  function dessinerFile(ctx) {
    const file = [acteurCourant, ...simulerFile(combat, FILE_N - 1)].filter(Boolean);
    if (!file.length) return;
    const largeur = file.length * FILE_TAILLE + (file.length - 1) * FILE_ESPACE;
    let x = 320 - largeur / 2;
    file.forEach((a, k) => {
      let planche = null, portrait = null, teinte = null, lisse = false;
      if (a.id === "heros") {
        // Tête découpée dans l'illustration de combat (lissée : c'est une image, pas
        // du pixel-art). Repli sur l'ancienne planche tant qu'elle n'est pas chargée.
        // La tête suit la planche affichée (donc l'armure de set si elle est portée) :
        // le découpage est exprimé en FRACTIONS, pour marcher quelle que soit la
        // définition de la planche (défaut 210 px, planches d'armure 420 px).
        const pretT = (p) => p && p.img.complete && p.img.naturalWidth;
        const pl = (setPlanches && pretT(setPlanches.un)) ? setPlanches.un : PLANCHES_DEFAUT.un;
        if (pretT(pl)) {
          planche = pl.img; lisse = true;
          portrait = fenetreTete(pl, "un");
        } else { planche = heros.plancheArmure; portrait = PORTRAIT_HEROS; }
      } else {
        // Monstres : même traitement que le héros. Leurs planches sont des
        // ILLUSTRATIONS détourées (pas du pixel-art) — on les lisse donc aussi.
        // Sans ça, une tête de 62 px agrandie dans un carré de 120 px sortait en
        // gros blocs, alors que le héros, lui, était lissé : d'où l'écart visible.
        const u = ennemisUI[a.i];
        if (u) { planche = u.planche; portrait = u.e.def.portrait; teinte = u.e.def.teinte; lisse = true; }
      }
      dessinerCarreTete(ctx, x, FILE_Y, FILE_TAILLE, planche, portrait, k === 0, teinte, lisse);
      x += FILE_TAILLE + FILE_ESPACE;
    });
  }

  function dessiner() {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H); // transparent → le PNG derrière transparaît (ciel + bandes)
    const s = Math.min(W / 640, H / 360);
    ctx.setTransform(s, 0, 0, s, Math.round((W - 640 * s) / 2), Math.round((H - 360 * s) / 2));

    dessinerFond(ctx);
    dessinerFile(ctx); // l'ordre des tours, en haut

    // SPRITES ennemis : du plus loin au plus proche (arrière-plan d'abord).
    // Chaque ennemi a sa propre échelle — on ne peut pas utiliser un transform global.
    const ordreProfondeur = [...ennemisUI].sort((a, b) => a.ecran.sol - b.ecran.sol);
    // Le monstre SURVOLÉ à la souris passe DEVANT tous les autres (dessiné en
    // dernier) : c'est ce qui permet de lire un monstre coincé derrière un colosse.
    const uSurvol = uniteSurvolee();
    const ordreDessin = uSurvol
      ? [...ordreProfondeur.filter((u) => u !== uSurvol), uSurvol]
      : ordreProfondeur;
    // BARRES DE VIE : dessinées AVANT les sprites, donc DERRIÈRE eux. Sinon la barre
    // d'un monstre d'arrière-plan passait par-dessus le monstre de devant, qui est
    // pourtant plus proche — ça cassait la profondeur. Un bout de barre peut se
    // retrouver masqué : ce n'est pas grave, le chiffre des PV est au centre et reste
    // lisible. (L'intention et le tag NEXT, eux, restent AU-DESSUS : voir plus bas.)
    // Celle du monstre survolé est mise de côté : elle passera au-dessus de tout.
    dessinerBarresEnnemis(ordreDessin.filter((u) => u !== uSurvol));
    for (const u of ordreDessin) {
      if (u.partis) continue;
      // Halo doré derrière le monstre : il pulse doucement. Il montre soit la cible
      // que la carte en cours va frapper, soit — hors ciblage — le monstre survolé
      // qu'on vient de faire passer au premier plan.
      const cibleCarte = drag && drag.vise && drag.cibleSurvol === ennemisUI.indexOf(u);
      if (u.e.pv > 0 && (cibleCarte || u === uSurvol))
        dessinerLueurCible(ctx, u, temps);
      const def = u.spr.anims[u.anim.nom] ?? u.spr.anims.debout;
      const frame = frameAnim(def, u.anim.t);
      const tr = u.secousse > 0 ? (Math.random() - 0.5) * 6 : 0;
      const alpha = u.mort.actif ? Math.max(0, 1 - u.mort.t / 0.35) : 1;
      if (alpha > 0) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(PIVOT_SCENE.x, PIVOT_SCENE.y);
        ctx.scale(u.echelle, u.echelle);
        ctx.translate(-PIVOT_SCENE.x, -PIVOT_SCENE.y);
        dessinerOmbreSol(ctx, u); // ombre au sol (sous les pieds, avant le sprite)
        if (u.spr.statique)
          dessinerEnnemiStatique(ctx, u, temps, tr);
        else
          dessinerEnnemi(ctx, u.planche, u.spr, frame, u.localX + tr, u.localY, u.e.def.teinte);
        ctx.restore();
      }
    }

    // SPRITE héros (avant-plan, ECHELLE_AVANT inchangée).
    ctx.save();
    ctx.translate(PIVOT_SCENE.x, PIVOT_SCENE.y);
    ctx.scale(ECHELLE_AVANT, ECHELLE_AVANT);
    ctx.translate(-PIVOT_SCENE.x, -PIVOT_SCENE.y);
    ctx.translate(0, -DECAL_HEROS / ECHELLE_AVANT); // remonte le nain entre les 2 rangs de mobs
    const avance = Math.sin((1 - animAttaque / 0.25) * Math.PI) * 14;
    const trHeros = secousseHeros > 0 ? (Math.random() - 0.5) * 8 : 0;
    const hx = HEROS.x + (animAttaque > 0 ? avance : 0) + trHeros;
    // Le héros aussi respire (léger étirement) et FLASHE en blanc quand il encaisse.
    const brH = Math.sin(temps * 2.4);
    const flashH = Math.min(1, secousseHeros / 0.3);
    const solHeros = HEROS.y + 64 * ECHELLE_HEROS; // ligne de sol (pieds)
    // Pose selon l'arme : poings tendus si arme à 2 mains, sinon mains vides.
    // Planche du set d'armure si elle est prête, sinon la planche par défaut de la pose.
    const pret = (p) => p && p.img.complete && p.img.naturalWidth;
    const pose = armeDeuxMains && pret(PLANCHES_DEFAUT.deux) ? "deux" : "un";
    const plHero = (setPlanches && pret(setPlanches[pose]))
      ? setPlanches[pose] : PLANCHES_DEFAUT[pose];
    const imgHero = plHero.img;
    ctx.save();
    if (imgHero.complete && imgHero.naturalWidth) {
      // Héros = ILLUSTRATION. Pieds au sol, centré, rendu lisse.
      // Agrandi de 30 % (ECHELLE_HEROS_ILLU) ; les pieds restent posés sur solHeros.
      // Le CADRE de référence est le GABARIT (pas l'image) : une planche d'armure
      // peut être plus grande, elle déborde alors autour sans rien déplacer.
      const gab = GABARIT_HEROS[pose], mrg = plHero.marge;
      const HH = 150 * ECHELLE_HEROS_ILLU;
      const kHero = HH / gab.h;              // px écran par px de gabarit
      const HW = gab.l * kHero;
      const hxI = HEROS.x + 64 * ECHELLE_HEROS / 2 - HW / 2 + (animAttaque > 0 ? avance : 0) + trHeros;
      const hyI = solHeros - HH;
      const aX = hxI + HW / 2, aY = solHeros;
      // Rectangle de l'IMAGE ENTIÈRE (gabarit + marges) : c'est lui qu'on dessine.
      const illuX = hxI - mrg.g * kHero, illuY = hyI - mrg.h * kHero;
      const illuL = (gab.l + mrg.g + mrg.d) * kHero, illuH = (gab.h + mrg.h) * kHero;
      // OMBRE au sol sous le nain (comme les monstres) : ovale calé sous ses pieds
      // réels. Dessinée AVANT la respiration → elle reste posée au sol (pas de secousse).
      const mHero = scanPieds(imgHero, imgHero.naturalWidth, imgHero.naturalHeight);
      const hxBase = HEROS.x + 64 * ECHELLE_HEROS / 2 - HW / 2 - mrg.g * kHero; // sans secousse/avance
      const ombreCx = hxBase + (mHero ? mHero.cx / imgHero.naturalWidth : 0.5) * illuL;
      const ombreDemi = (mHero ? mHero.demi / imgHero.naturalWidth : 0.35) * illuL;
      ombreOvale(ctx, ombreCx, solHeros - 1 - 4 / ECHELLE_AVANT, Math.max(ombreDemi * 1.5, HW * 0.42)); // remontée nette de 4px écran (comme les monstres)
      ctx.translate(aX, aY); ctx.scale(1 - 0.015 * brH, 1 + 0.025 * brH); ctx.translate(-aX, -aY);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      // 1) Le NAIN (base). 2) L'ARME par-dessus : la lame passe devant le corps et la
      //    main arrière. 3) On REPOSE les POINGS (partie droite du sprite) par-dessus
      //    l'arme → les mains tiennent vraiment l'arme (doigts devant, la lame traverse
      //    la prise). Effet « calques » sans redessiner de bras à la main.
      ctx.drawImage(imgHero, illuX, illuY, illuL, illuH);
      if (skinArme && skinArme.img.complete && skinArme.img.naturalWidth) {
        const gX = hxI + skinArme.fx * HW, gY = hyI + skinArme.fy * HH;
        // Échelle de l'arme : rapportée à la hauteur de RÉFÉRENCE des planches, PAS à
        // la hauteur native de celle affichée — sinon une planche mieux définie
        // (armures : 420 px) rapetisserait l'arme d'autant.
        const sArme = skinArme.echelle * HH / H_REF_PLANCHE_HEROS;
        // HALO doré (épée de lumière) DERRIÈRE l'arme, en additif + léger pouls lumineux.
        if (skinArme.halo && skinArme.halo.complete && skinArme.halo.naturalWidth) {
          const pouls = 0.42 + 0.16 * Math.sin(temps * 3.0); // léger scintillement (l'illu brille déjà)
          const rh = imageReduite(skinArme.halo, sArme); // pré-réduit (netteté)
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = pouls;
          ctx.translate(gX, gY);
          ctx.rotate(-skinArme.angle * Math.PI / 180);
          ctx.scale(sArme * rh.r, sArme * rh.r);
          ctx.drawImage(rh.bmp, -skinArme.gcx / rh.r, -skinArme.gcy / rh.r);
          ctx.restore();
        }
        const ra = imageReduite(skinArme.img, sArme); // pré-réduit (netteté)
        ctx.save();
        ctx.translate(gX, gY);
        ctx.rotate(-skinArme.angle * Math.PI / 180); // + = lame vers le haut
        ctx.scale(sArme * ra.r, sArme * ra.r);
        // `coupeManche` (px source) : on CACHE tout ce qui est du côté pommeau (source-x
        // sous ce seuil) par une découpe PERPENDICULAIRE à la lame. Placée au point de
        // prise, elle est masquée par le poing → « le manche s'arrête à la main ».
        if (skinArme.coupeManche != null) {
          const xMin = (skinArme.coupeManche - skinArme.gcx) / ra.r;
          ctx.beginPath();
          ctx.rect(xMin, -1e5, 1e6, 2e5);
          ctx.clip();
        }
        ctx.drawImage(ra.bmp, -skinArme.gcx / ra.r, -skinArme.gcy / ra.r); // point de prise à l'origine
        ctx.restore();
        // Re-pose la MAIN au-dessus de l'arme (les doigts tiennent l'arme). Deux modes :
        //  - `poingsBox` {x0,y0,x1,y1} (fractions) : ne repose QUE cette boîte = la main
        //    → l'arme reste devant le corps et la barbe (arme 1 main). PRIORITAIRE.
        //  - sinon : la fraction DROITE du sprite à partir de poingsFrac, et PAS au-dessus
        //    de poingsTopFrac (le dessus de la main reste derrière la lame → « sort de la main »).
        ctx.save();
        if (skinArme.poingsOvale) {
          // Masque OVALE du poing : la re-pose de la main suit la COURBE du poing
          // (pas un bord droit de rectangle) → l'arme passe proprement derrière la
          // main, le pommeau réapparaît derrière/sous elle.
          const o = skinArme.poingsOvale;
          ctx.beginPath();
          ctx.ellipse(hxI + o.cx * HW, hyI + o.cy * HH, o.rx * HW, o.ry * HH, 0, 0, Math.PI * 2);
        } else if (skinArme.poingsBox) {
          const b = skinArme.poingsBox;
          ctx.beginPath();
          ctx.rect(hxI + b.x0 * HW, hyI + b.y0 * HH, (b.x1 - b.x0) * HW, (b.y1 - b.y0) * HH);
        } else {
          const fracX = hxI + skinArme.poingsFrac * HW;
          const yTop = hyI + (skinArme.poingsTopFrac ?? 0) * HH;
          ctx.beginPath();
          ctx.rect(fracX, yTop, hxI + HW - fracX, hyI + HH - yTop);
        }
        ctx.clip();
        ctx.drawImage(imgHero, illuX, illuY, illuL, illuH);
        ctx.restore();
      }
      if (flashH > 0.05) {
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * flashH * 0.6;
        ctx.filter = "brightness(0) invert(1)";
        ctx.drawImage(imgHero, illuX, illuY, illuL, illuH);
        ctx.filter = "none"; ctx.globalAlpha = ga;
      }
    } else {
      // Repli : ancien sprite pixel (le temps que l'illustration charge).
      const hAX = hx + 64 * ECHELLE_HEROS / 2, hAY = solHeros;
      ctx.translate(hAX, hAY); ctx.scale(1 - 0.015 * brH, 1 + 0.025 * brH); ctx.translate(-hAX, -hAY);
      if (heros.plancheArmure) dessinerCaseEchelle(ctx, heros.plancheArmure, 0, 2, hx, HEROS.y, ECHELLE_HEROS);
      if (heros.plancheArme) dessinerCaseEchelle(ctx, heros.plancheArme, 0, 2, hx, HEROS.y, ECHELLE_HEROS);
      if (flashH > 0.05) {
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * flashH * 0.6;
        ctx.filter = "brightness(0) invert(1)";
        if (heros.plancheArmure) dessinerCaseEchelle(ctx, heros.plancheArmure, 0, 2, hx, HEROS.y, ECHELLE_HEROS);
        if (heros.plancheArme) dessinerCaseEchelle(ctx, heros.plancheArme, 0, 2, hx, HEROS.y, ECHELLE_HEROS);
        ctx.filter = "none"; ctx.globalAlpha = ga;
      }
    }
    ctx.restore();
    ctx.restore();

    // PARTICULES (braises, fumée) : stockées en coords écran → pas de transform.
    dessinerParticules(ctx, particules);

    // Télégraphe des SORTS à cible alliée unique (ex. soin) : un fil VERT relie le
    // lanceur à sa cible. Dessiné EN ARRIÈRE-PLAN (avant les annotations) → l'action
    // et le tag NEXT au-dessus des têtes passent PAR-DESSUS le fil. La cible est
    // VERROUILLÉE à la préparation du sort : le fil ne suit PAS le plus blessé du
    // moment ; il ne bascule que si la cible verrouillée MEURT avant le lancement
    // (sinon le sort partirait dans le vide). Les sorts de GROUPE n'ont pas de fil :
    // leur intention porte un badge « ALL » — cf. dessinerIntention.
    for (let ci = 0; ci < ennemisUI.length; ci++) {
      const cham = ennemisUI[ci];
      if (!ennemiVivant(cham.e) || cham.e.stun > 0) continue;
      if (lienConfus && lienConfus.casterIdx === ci) continue; // ce chaman a un fil de bascule en cours
      if (cham.e.intention?.type === "soigner") {
        const cible = cibleSoinVerrou(combat, cham.e);
        const idx = cible ? combat.ennemis.indexOf(cible) : ci;
        dessinerLienSort(ctx, cham.ecran, ennemisUI[idx].ecran, temps, "#7edf82");
      }
    }

    // Fil de sort CONFUS : vise la cible affichée (LC_VISE), puis DÉVIE vers la cible
    // réelle (LC_DEVIE), puis tient un instant (LC_TIENT). Montre nettement la bascule.
    if (lienConfus) {
      const el = temps - lienConfus.t0;
      if (el >= LC_TOTAL) {
        lienConfus = null;
      } else {
        const { src, locked, real, couleur } = lienConfus;
        let dst = real;
        if (el < LC_VISE) dst = locked;
        else if (el < LC_VISE + LC_DEVIE) {
          const k = (el - LC_VISE) / LC_DEVIE; // 0→1 : bascule fluide
          dst = { cx: locked.cx + (real.cx - locked.cx) * k, haut: locked.haut + (real.haut - locked.haut) * k };
        }
        dessinerLienSort(ctx, src, dst, temps, couleur);
      }
    }

    // INTENTION et tag NEXT de chaque ennemi vivant. Contrairement aux barres de vie
    // (dessinées AVANT les sprites, cf. dessinerBarresEnnemis), ceux-ci restent
    // AU-DESSUS : ce sont des informations de décision, il ne faut jamais les rater.
    // Hors du transform d'échelle : ecran.haut est déjà en espace écran, la
    // perspective est donc correcte pour l'avant comme pour l'arrière-plan.
    // La BARRE du monstre survolé arrive ici, après tous les sprites : elle passe
    // donc au premier plan avec lui (le reste des barres est resté derrière).
    if (uSurvol) dessinerBarresEnnemis([uSurvol]);
    const prochainIdx = combat.fini ? -1 : prochainEnnemiIndex();
    ordreDessin.forEach((u) => {
      if (u.e.pv <= 0 || u.mort.actif) return;
      if (u.e.stun <= 0) dessinerIntention(ctx, u.e.intention, u.ecran.cx, u.ecran.haut - 8);
      if (prochainIdx === ennemisUI.indexOf(u) && !u.partis)
        dessinerTagProchain(ctx, u.ecran, temps);
    });

    // Flèche rouge au-dessus de la cible : UNIQUEMENT quand une carte d'attaque
    // est armée au clavier (sinon rien). La souris a sa propre flèche (drag).
    if (!drag && phaseCiblage && combat.tourJoueur && !combat.fini) {
      const u = ennemisUI[combat.cible];
      if (u && u.e.pv > 0) dessinerFlecheCible(ctx, u.ecran, temps, true);
    }

    // Curseur de CIBLAGE souris : une CROIX ROUGE avec un rond au centre, dessinée
    // au pointeur (le vrai curseur est masqué le temps du drag). Le monstre visé,
    // lui, s'illumine en jaune et sa barre de vie clignote (cf. la boucle ennemis).
    if (drag && drag.vise) {
      dessinerCurseurCible(ctx, drag.x, drag.y, temps, drag.cibleSurvol >= 0);
    }

    // Vie du héros (avec son bouclier d'armure = la Pierre).
    barreVieAuSol(ctx, heroEcran, aff.pvHeros / combat.pvHerosMax,
      `${Math.round(aff.pvHeros)}/${combat.pvHerosMax}`, "#2e8b57", etatsHeros(), Math.round(aff.pierre), aff.initHeros);

    // Nombres flottants (dégâts/soins) AU-DESSUS des persos : gros + contour noir
    // pour rester lisibles sur n'importe quel fond. Ils montent en s'estompant.
    ctx.font = police(16);
    ctx.textAlign = "center";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    for (const f of flottants) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.t));
      const y = f.y - (1 - f.t) * 20;
      ctx.fillStyle = f.couleur;
      // Le liseré noir est dessiné par le helper, texte par texte : une icône
      // posée au milieu du mot doit garder le même détourage que les chiffres.
      dessinerTexteIcone(ctx, f.texte, f.x, y, TAILLE_ICO_COMBAT, true);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // setPause : principal.js fige/défige le combat quand le menu pause s'ouvre/ferme.
  return {
    mettreAJour,
    dessiner,
    // FIGE tout : initiative, animations, minuteries. Sert au menu pause, mais
    // aussi à GELER le combat pendant qu'un dialogue se joue par-dessus (le Fou
    // du roi propose son marché au milieu de la bagarre). Le clavier n'est alors
    // plus intercepté : les touches filent au dialogue. La souris, elle, est déjà
    // bloquée par le voile plein écran du dialogue (z-index 20 > combat 12).
    setPause: (p) => { enPause = p; },
    // Lecture seule (pages de test) : quel monstre la souris survole, ou null.
    survol: () => uniteSurvolee()?.e.def?.id ?? null,
    // CONCLURE le combat de l'extérieur, sans qu'il soit allé à son terme :
    // le Fou empoche l'or et s'en va, il n'y a plus rien à combattre.
    conclure: (resultat) => {
      if (combat.fini) return;
      combat.fini = true;
      combat.resultat = resultat;
      enPause = false;   // sinon la boucle ne déroulerait pas le délai de sortie
      verifierFin();
    },
  };
}

// ----- Animation -----------------------------------------------------------

function frameAnim(def, t) {
  let i = Math.floor(t * def.ips);
  i = def.boucle ? i % def.frames.length : Math.min(i, def.frames.length - 1);
  return def.frames[i];
}

// ----- Particules (braises de forge à la mort) -----------------------------

function dessinerParticules(ctx, particules) {
  for (const p of particules) {
    if (p.type !== "fumee") continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.vie / p.vieMax)) * 0.32;
    ctx.fillStyle = "#2a2622";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.taille, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "lighter";
  for (const p of particules) {
    if (p.type === "fumee") continue;
    const k = Math.max(0, Math.min(1, p.vie / p.vieMax));
    if (p.type === "braise") {
      ctx.globalAlpha = k;
      ctx.fillStyle = k > 0.6 ? "#ffe39a" : (k > 0.3 ? "#ff8a2c" : "#a82a12");
      const s = Math.max(1, Math.round(p.taille));
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    } else {
      ctx.globalAlpha = k * 0.5;
      ctx.fillStyle = "#ffca8a";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.taille, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

// ----- Dessin de la scène --------------------------------------------------

function dessinerFond(ctx) {
  // Toute la zone de jeu est transparente : le fond PNG passera dessous.
  // Seule la bande d'interface (sous SOL_FOND) reçoit un fond sombre temporaire.
  ctx.fillStyle = "#241c16";
  ctx.fillRect(0, SOL_FOND, 640, 360 - SOL_FOND);
  ctx.fillStyle = "#2e241b";
  ctx.fillRect(0, SOL_FOND, 640, 4);
}

function dessinerEnnemi(ctx, planche, spr, frame, x, y, teinte) {
  if (!planche) {
    ctx.fillStyle = "#5e8c3a";
    ctx.fillRect(x + 55, y + 30, 100, 120);
    return;
  }
  if (teinte) ctx.filter = teinte; // teinte CSS (le scaling reste pixelisé)
  ctx.drawImage(
    planche,
    frame * spr.caseL, 0, spr.caseL, spr.caseH,
    Math.round(x), Math.round(y), spr.caseL, spr.caseH
  );
  if (teinte) ctx.filter = "none";
}

// Position RÉELLE des pieds dans une illustration (les monstres ne sont pas centrés
// dans leur image → une ombre calée sur le milieu de l'image tombe à côté). On
// scanne UNE FOIS le bas de la planche pour trouver l'étendue X opaque (les pieds),
// puis on met en cache par planche. Marche pour tout futur monstre, sans réglage.
// Renvoie { cx, demi } en pixels-sprite (centre des pieds + demi-largeur), ou null.
const _piedsCache = new WeakMap();
function scanPieds(planche, sw, sh) {
  if (!planche || !planche.complete || !planche.naturalWidth) return null;
  const cache = _piedsCache.get(planche);
  if (cache !== undefined) return cache;
  let res = null;
  try {
    const cv = document.createElement("canvas");
    cv.width = sw; cv.height = sh;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.drawImage(planche, 0, 0, sw, sh, 0, 0, sw, sh);
    const data = c.getImageData(0, 0, sw, sh).data;
    const yDebut = Math.floor(sh * 0.85); // les ~15 % du bas = les pieds
    let xmin = sw, xmax = -1;
    for (let y = yDebut; y < sh; y++) {
      const base = y * sw;
      for (let x = 0; x < sw; x++) {
        if (data[(base + x) * 4 + 3] > 40) { if (x < xmin) xmin = x; if (x > xmax) xmax = x; }
      }
    }
    if (xmax >= xmin) res = { cx: (xmin + xmax) / 2, demi: (xmax - xmin) / 2 };
  } catch (_) { res = null; } // canvas « tainted » ou autre : on retombe sur le défaut
  _piedsCache.set(planche, res);
  return res;
}
function metriquesPieds(u) { return scanPieds(u.planche, u.spr.caseL, u.spr.caseH); }

// Dessine un OVALE d'ombre dégradé sombre sous les pieds. (cx, cy) = ligne des pieds ;
// rx = demi-largeur. L'ovale est légèrement DESCENDU (il « pose » sous les pieds au lieu
// d'être coupé en deux par le sprite) et assez FONCÉ pour bien se voir même sur un sol clair.
function ombreOvale(ctx, cx, cy, rx) {
  const ry = rx * 0.34;                // moins aplati → plus visible sous les pieds
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(cx, cy);               // CENTRÉE sur la ligne des pieds (pas d'écart → pas flottante)
  ctx.scale(1, ry / rx);               // cercle -> ellipse aplatie
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, "rgba(0,0,0,0.75)");   // cœur bien marqué
  g.addColorStop(0.7, "rgba(0,0,0,0.42)"); // le noir tient large avant de s'estomper
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Ombre portée au sol sous un ennemi : calée sous les PIEDS RÉELS (détectés) et assez
// large pour couvrir les deux pieds. Plus grande sous un grand monstre. Dessinée AVANT
// le sprite (donc dessous), dans le repère à l'échelle.
function dessinerOmbreSol(ctx, u) {
  const spr = u.spr;
  const m = metriquesPieds(u); // pieds réels (sinon milieu de l'image en secours)
  const cx = u.localX + (m ? m.cx : spr.caseL / 2);
  // Remontée de 10px (en pixels ÉCRAN) : on divise par l'échelle du sprite pour
  // que tous les monstres, quel que soit leur éloignement, remontent d'autant.
  const cy = u.localY + spr.caseH - 1 - 4 / u.echelle;
  // Largeur : couvre LARGEMENT les deux pieds (jambes écartées incluses), plancher pour
  // les petits.
  const base = m ? Math.max(m.demi * 1.55, spr.caseL * 0.38) : spr.caseL * 0.48;
  ombreOvale(ctx, cx, cy, base * (u.e.def.grand ? 1.12 : 1));
}

// ---- Animation « image fixe + effets » (sprite.statique) --------------------
// Un monstre n'a qu'UNE image (frame 0) ; toute la vie vient du CODE : respiration
// en boucle, bond vers le héros à l'attaque, recul + flash blanc au coup reçu,
// bascule à la mort. Idée : dans un combat au tour par tour, le « vivant » vient
// surtout des RÉACTIONS, pas d'une boucle « debout ». (cf. Slay the Spire.)
const DUREE_ATTAQUE_PROC = 0.5;  // s — durée du bond d'attaque (à vitesse « neutre »)
const DUREE_TOUCHE_PROC = 0.35;  // s — durée du recul « coup reçu »
// Vitesse d'initiative « neutre » (anim à ×1.0) : c'est l'AGILITÉ DE BASE DU HÉROS,
// lue dans l'Excel. Un monstre plus rapide que le nain s'anime plus vite, un plus lent
// traîne. ⚠ La prendre du héros et non en dur : quand l'échelle d'agilité a été
// recalée (6 → 100), un 10 en dur mettait TOUS les monstres au maximum de vitesse.
const VIT_ANIM_REF = STATS_HEROS_BASE.vitesseCombat;

// Illustration du HÉROS en combat. Rendu lisse + effets, comme les monstres. Repli
// sur le sprite pixel tant qu'elle charge. (L'EXPLORATION garde le sprite pixel 4 sens.)
// Deux poses : MAINS VIDES (arme abstraite) et POINGS TENDUS (arme à DEUX MAINS —
// on choisit celle-ci quand une arme 2 mains est équipée ; cf. armeDeuxMains).
// (les deux planches par défaut sont déclarées plus bas, dans PLANCHES_DEFAUT :
//  même modèle {img, marge} que les planches d'armure)

// PLANCHES D'ARMURE (set complet) : porter TOUTES les pièces d'un set change
// l'illustration de combat du nain. Une paire par set : [1 main, 2 mains] — même
// découpage que les planches par défaut ci-dessus.
//
// ⚠ Chaque planche est CALÉE sur le GABARIT de la planche par défaut de sa pose
// (140×210 à une main, 170×210 à deux) : PIEDS au bas du gabarit (son bas = la
// ligne de sol) et POING à la même fraction du cadre — c'est là que les skins
// d'arme posent la prise (cf. fx/fy). Une planche mal calée décale l'arme hors
// de la main. Calage fait par outils/caler_planche_heros.py.
//
// MARGES : une armure peut DÉBORDER du gabarit (un sac à dos plus large, un
// heaume plus haut). On ne rogne JAMAIS l'illustration — l'image est plus grande
// que le gabarit, et `marge` dit de combien (en px de gabarit, côté par côté).
// Le jeu dessine alors l'image entière AUTOUR du gabarit : le personnage, lui,
// ne bouge pas d'un pixel, et l'arme tombe toujours dans le poing. Les valeurs
// sont celles imprimées par le script — les recopier telles quelles.
const GABARIT_HEROS = { un: { l: 140, h: 210 }, deux: { l: 170, h: 210 } };
function planche(src, marge = null) {
  const img = new Image(); img.src = src;
  return { img, marge: { g: 0, d: 0, h: 0, ...(marge ?? {}) } };
}
function paireHeros(base, margeUn, margeDeux) {
  return {
    un: planche(`images/heros/${base}-1.webp`, margeUn),
    deux: planche(`images/heros/${base}-2.webp`, margeDeux),
  };
}
const PLANCHES_SET = {
  mail:   paireHeros("cotte-du-maitre-forgeron", { g: 3, h: 1.5 }, { h: 0.5 }),
  croise: paireHeros("plastron-de-croise", { g: 12.5 }, { g: 1.5, h: 2.5 }),
  onyx:   paireHeros("plate-onyx"), // tient pile dans le gabarit : aucune marge
  sang:   paireHeros("plate-sang", { d: 1.5 }, { h: 7.5 }),
  barbare: paireHeros("plastron-barbare", { g: 3.5, h: 8.5 }, { d: 0.5, h: 14 }),
  dunir:  paireHeros("plastron-dunir", { d: 0.5 }),
  stoneAge: paireHeros("armure-stone-age", { g: 4 }, { g: 15, h: 7.5 }),
};
// Les planches par défaut suivent le même modèle, sans marge (elles SONT le gabarit).
const PLANCHES_DEFAUT = {
  un: planche("images/heros/nain-combat.png"),
  deux: planche("images/heros/nain-combat-2mains.png"),
};

// Fenêtre de découpe de la TÊTE dans une planche, en pixels de CETTE image.
// TETE_HEROS_COMBAT est donné en fractions du GABARIT : on le reporte donc sur
// l'image réelle, marges comprises — sinon une planche débordante (sac à dos)
// décalerait le portrait et on cadrerait à côté du visage.
function fenetreTete(pl, pose) {
  const gab = GABARIT_HEROS[pose], m = pl.marge;
  const totalL = gab.l + m.g + m.d, totalH = gab.h + m.h;
  const px = pl.img.naturalWidth / totalL, py = pl.img.naturalHeight / totalH;
  return {
    sx: (m.g + TETE_HEROS_COMBAT.fx * gab.l) * px,
    sy: (m.h + TETE_HEROS_COMBAT.fy * gab.h) * py,
    sw: TETE_HEROS_COMBAT.fw * gab.l * px,
    sh: TETE_HEROS_COMBAT.fh * gab.h * py,
  };
}
// Hauteur de planche sur laquelle les skins d'arme ont été réglés. Sert de RÉFÉRENCE
// pour l'échelle de l'arme : sans ça, une planche en plus haute définition (les
// planches d'armure sont en 420 px) rendrait l'arme minuscule, puisque l'échelle
// était divisée par la hauteur NATIVE de l'illustration du nain.
const H_REF_PLANCHE_HEROS = 210;

// NETTETÉ DES ARMES ─────────────────────────────────────────────────────────
// Les illustrations d'armes sont en HAUTE définition (~1400 px) mais affichées
// tout petit (~200 px). Les réduire d'un coup (÷7) dans un seul drawImage force
// le navigateur à sous-échantillonner grossièrement → l'arme devient FLOUE.
// Solution : on la pré-réduit par MOITIÉS successives (÷2 à chaque fois = un
// filtrage propre, comme une pyramide d'images), une seule fois, mise en cache.
// On s'ARRÊTE quand l'image réduite fait encore ~1,5-2× la taille d'affichage :
// le tracé final est alors un LÉGER dézoom (suréchantillonnage = net + anticrénelé)
// et non un agrandissement flou. `r` = facteur de réduction déjà appliqué
// (à recompenser à l'affichage et sur le point de prise gcx/gcy).
const _reduiteCache = new Map();
function imageReduite(img, facteurDessin) {
  if (!img.naturalWidth) return { bmp: img, r: 1 }; // pas encore chargée
  const cible = img.naturalWidth * facteurDessin * 1.5; // ~1,5× l'affichage
  let k = 0, wc = img.naturalWidth;
  while (wc / 2 >= cible) { wc = Math.round(wc / 2); k++; } // nb de divisions par 2
  if (k === 0) return { bmp: img, r: 1 };
  const cle = img.src + "@" + k;
  const enCache = _reduiteCache.get(cle);
  if (enCache) return enCache;
  let cur = img, w = img.naturalWidth, h = img.naturalHeight;
  for (let i = 0; i < k; i++) {
    const nw = Math.max(1, Math.round(w / 2)), nh = Math.max(1, Math.round(h / 2));
    const c = document.createElement("canvas");
    c.width = nw; c.height = nh;
    const cx = c.getContext("2d");
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
    cx.drawImage(cur, 0, 0, nw, nh); // réduction 2:1 = filtrage propre
    cur = c; w = nw; h = nh;
  }
  const res = { bmp: cur, r: (1 << k) };
  _reduiteCache.set(cle, res);
  return res;
}

// SKINS d'ARME à deux mains : l'arme est dessinée DERRIÈRE le nain (poings tendus),
// sa poignée placée dans les mains → la lame ressort vers l'avant, le manche qui
// dépasse passe derrière la main. Un skin par arme (id = clé). Réglages :
//   gcx,gcy = point de PRISE dans l'image de l'arme (px) ; echelle = taille relative
//   à l'illustration du héros ; angle = inclinaison (° ; + = lame vers le haut) ;
//   fx,fy = point de prise sur le héros (fraction de sa largeur/hauteur dessinée) ;
//   poingsFrac = à partir de quelle fraction de largeur on RE-POSE les poings du nain
//   par-dessus l'arme (0.71 = le dernier ~29 % à droite = les mains) ;
//   poingsTopFrac = au-dessus de cette fraction de HAUTEUR, on ne repose PAS les poings
//   → le dessus de la main reste DERRIÈRE la lame (l'épée « sort » de la main).
const imgClaymore = new Image();
imgClaymore.src = "images/armes/claymore-combat.png";
const imgWarAxe = new Image();
imgWarAxe.src = "images/armes/war-axe-combat.png";
const SKINS_ARME_2M = {
  "epee-large":     { img: imgClaymore, gcx: 237, gcy: 140, echelle: 0.1783, angle: 73, fx: 0.94, fy: 0.37, poingsFrac: 0.71, poingsTopFrac: 0.15 },
  "hache-de-guerre": { img: imgWarAxe,  gcx: 626, gcy: 379, echelle: 0.1575, angle: 74, fx: 1.011, fy: 0.20, poingsFrac: 0.80, poingsTopFrac: 0.15 },
};
// SKIN PAR DÉFAUT (2 mains) : toute arme 2 mains SANS skin dédié affiche cette masse.
const imgMasse2M = new Image();
imgMasse2M.src = "images/armes/masse-2mains.png";
// poingsTopFrac 0.33 : la ligne de re-pose passe juste sous le haut des doigts, pour
// que le manche reste DEVANT le dessus de la main (sinon un bout de gant/reflet de
// l'arrière de la main se posait par-dessus le manche). Plus haut réattraperait une
// bague métallique du manche qui doit rester tenue dans le poing.
const SKIN_DEFAUT_2M = { img: imgMasse2M, gcx: 300, gcy: 266, echelle: 0.11, angle: 73, fx: 0.900, fy: 0.46, poingsFrac: 0.60, poingsTopFrac: 0.33 };
// Skins d'ARME à UNE main : MÊME mécanique de calques, mais avec l'illustration du
// nain « mains vides » (nain-combat.png) — l'arme est posée dans le poing avant.
const imgEpeeLumiere = new Image();
imgEpeeLumiere.src = "images/armes/epee-lumiere-combat.png";
// Halo doré pré-généré (glow suivant les bords de la LAME, manche exclu). Dessiné
// DERRIÈRE l'épée, avec un léger pouls lumineux. Aligné sur la même image (mêmes gcx/gcy).
const imgEpeeLumiereHalo = new Image();
imgEpeeLumiereHalo.src = "images/armes/epee-lumiere-halo.png";
const SKINS_ARME_1M = {
  // gcx=150 : on tient le manche PRÈS DU POMMEAU. La main est re-posée par un masque
  // OVALE (poingsOvale) qui épouse la courbe du poing → l'épée passe derrière la main,
  // le pommeau réapparaît derrière/sous elle sans bord droit disgracieux.
  "epee-sacree": { img: imgEpeeLumiere, halo: imgEpeeLumiereHalo, gcx: 150, gcy: 197, echelle: 0.11055, angle: 73, fx: 0.891, fy: 0.480, poingsOvale: { cx: 0.855, cy: 0.442, rx: 0.104, ry: 0.086 } },
};
// SKIN PAR DÉFAUT (1 main) : toute arme 1 main SANS skin dédié affiche cette épée.
const imgEpee1M = new Image();
imgEpee1M.src = "images/armes/epee-1main.png";
// L'ovale ne recouvre que le HAUT du poing : les doigts passent devant la garde,
// mais le BAS du manche ressort sous le poing (devant le doigt du bas) — « on ne voit
// que ce qui est devant », comme l'épée de lumière.
const SKIN_DEFAUT_1M = { img: imgEpee1M, gcx: 420, gcy: 195, echelle: 0.075, angle: 73, fx: 0.891, fy: 0.434, poingsOvale: { cx: 0.855, cy: 0.442, rx: 0.104, ry: 0.086 } };

// Facteur de rythme d'animation d'après la vitesse du monstre : rapide = anim plus
// COURTE et vive, lent = ample et lourde. (Sert de multiplicateur de durée.)
function facteurAnimVitesse(vit) {
  return Math.max(0.6, Math.min(1.7, VIT_ANIM_REF / (vit || VIT_ANIM_REF)));
}

function dessinerEnnemiStatique(ctx, u, temps, tr) {
  const spr = u.spr;
  const va = u.vitAnim;                   // rythme (∝ vitesse) : <1 rapide, >1 lent
  const ax = u.localX + spr.caseL / 2;    // ancre X (centre du corps)
  const ay = u.localY + spr.caseH;        // ancre Y (les pieds : tout pivote de là)
  const ph = (u.localX * 0.021) % 6.2832; // déphasage pour désynchroniser les monstres

  // Respiration permanente : léger étirement vertical (le buste « gonfle »).
  // Le rythme suit la vitesse du monstre (un vif respire plus vite).
  const br = Math.sin(temps * (2.6 / va) + ph);
  let sx = 1 - 0.018 * br, sy = 1 + 0.03 * br;
  let rot = 0.015 * Math.sin(temps * (1.1 / va) + ph), dx = 0, dy = 0, flash = 0;

  // Vol (def.vole) : le monstre lévite (petit flottement vertical, pas de sol).
  if (u.e.def.vole) dy += -6 + 3 * Math.sin(temps * (2.0 / va) + ph);

  const nom = u.anim.nom, t = u.anim.t;
  if (nom === "attaque") {
    // Le héros est à GAUCHE : ANTICIPATION marquée (on s'arme en reculant et en se
    // ramassant), puis BOND vers lui, puis retour. La phase d'armement est un
    // télégraphe lisible même au tour par tour.
    const p = Math.min(1, t / (DUREE_ATTAQUE_PROC * va));
    if (p < 0.34) { const k = p / 0.34; dx = 12 * k; rot += 0.18 * k; sx *= 1 + 0.07 * k; sy *= 1 - 0.05 * k; }
    else if (p < 0.56) { const k = (p - 0.34) / 0.22; dx = 12 - 42 * k; rot += 0.18 - 0.32 * k; sx *= 1.07 - 0.18 * k; sy *= 0.95 + 0.14 * k; }
    else { const k = (p - 0.56) / 0.44; dx = -30 * (1 - k); rot += -0.14 * (1 - k); }
  } else if (nom === "touche") {
    // Repoussé vers l'arrière (droite), petit choc + flash blanc qui s'éteint.
    const p = Math.min(1, t / (DUREE_TOUCHE_PROC * va)), s = Math.sin(p * Math.PI);
    dx = 14 * s; rot += 0.10 * s; sx *= 1 + 0.04 * s; sy *= 1 - 0.03 * s;
    flash = Math.max(0, 1 - t / (0.18 * va));
  }
  if (u.mort.actif) {
    const k = Math.min(1, u.mort.t / 0.35);
    rot += 0.6 * k; dy += 10 * k;                    // bascule + s'affaisse
    flash = Math.max(flash, 1 - u.mort.t / 0.12);
  }
  // ÉVOLUTION (Lapin blanc) : flash blanc intense + léger « pop » d'échelle pendant
  // que le sprite change de stade (u.flashEvo décroît de 1 → 0 sur ~0,5 s).
  if (u.flashEvo > 0) {
    flash = Math.max(flash, u.flashEvo);
    const pop = 1 + 0.18 * u.flashEvo;
    sx *= pop; sy *= pop;
  }

  ctx.save();
  // LISSAGE ON pour les monstres illustrés : le canvas est déjà suréchantillonné
  // (RES×), donc une illustration rendue en lisse reste NETTE (au lieu des gros
  // pixels du nearest). Le save/restore rétablit le nearest pour le pixel-art.
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(ax, ay);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.translate(-ax, -ay);
  const x = u.localX + dx + tr, y = u.localY + dy;
  // HALO de lisibilité : un dégradé clair très léger DERRIÈRE l'ennemi (dessiné
  // avant le sprite → passe dessous). En mode additif (« lighter ») il n'éclaire
  // que le décor sombre autour ; le sprite, opaque, se dessine par-dessus sans
  // être délavé. Ellipse calée sur le corps. Régler HALO_OPACITE pour + / - fort.
  {
    const HALO_OPACITE = 0.16;
    const hcx = x + spr.caseL / 2, hcy = y + spr.caseH * 0.5;
    const rx = spr.caseL * 0.78, ry = spr.caseH * 0.6;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(hcx, hcy);
    ctx.scale(1, ry / rx); // rond -> ellipse verticale (suit la hauteur du corps)
    const halo = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
    halo.addColorStop(0, `rgba(240,244,255,${HALO_OPACITE})`);
    halo.addColorStop(0.55, `rgba(240,244,255,${HALO_OPACITE * 0.4})`);
    halo.addColorStop(1, "rgba(240,244,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
  dessinerEnnemi(ctx, u.planche, spr, 0, x, y, u.e.def.teinte);
  if (flash > 0) { // 2e passe : silhouette blanche (brightness 0 -> invert) par-dessus
    const ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * Math.min(1, flash);
    ctx.filter = "brightness(0) invert(1)";
    dessinerEnnemi(ctx, u.planche, spr, 0, x, y, null);
    ctx.filter = "none";
    ctx.globalAlpha = ga;
  }
  ctx.restore();
}

// La vie d'un perso posée à son repère-écran : bouclier d'armure (Pierre) à
// GAUCHE, barre + PV chiffrés au centre, états (poison/feu…) en DESSOUS.
function barreVieAuSol(ctx, perso, ratio, texte, couleur, etats, pierre, initRatio) {
  const x = perso.cx - BAR_L / 2;
  const y = perso.sol + VIE_SOUS;
  if (pierre > 0) dessinerBouclier(ctx, x - BAR_H * 0.95, y + BAR_H / 2, BAR_H + 6, pierre);
  dessinerBarreVie(ctx, x, y, BAR_L, BAR_H, ratio, couleur, texte);
  // Barre d'INITIATIVE (orange, ~1/4 de la hauteur, même longueur), collée dessous.
  if (initRatio != null) dessinerBarreInit(ctx, x, y + BAR_H + 1, BAR_L, initRatio);
  // États séparés en DEUX zones : les BONUS (buffs) au-dessus de la barre, les
  // MALUS (debuffs) en dessous (sous la barre d'initiative).
  const buffs = (etats ?? []).filter((e) => e.nature === "buff");
  const malus = (etats ?? []).filter((e) => e.nature !== "buff");
  dessinerEtats(ctx, buffs, perso.cx, y - 9);                  // au-dessus de la barre
  dessinerEtats(ctx, malus, perso.cx, y + BAR_H + ETATS_SOUS); // en dessous
}

function dessinerBarreInit(ctx, x, y, l, ratio) {
  const h = Math.max(2, Math.round(BAR_H / 4)); // 1/4 de la barre de vie
  const r = Math.max(0, Math.min(1, ratio));
  cheminArrondi(ctx, x - 1, y - 1, l + 2, h + 2, RAYON);
  ctx.fillStyle = "#000"; ctx.fill();
  cheminArrondi(ctx, x, y, l, h, RAYON);
  ctx.fillStyle = "#2a2218"; ctx.fill();
  if (r > 0) {
    ctx.save();
    cheminArrondi(ctx, x, y, l, h, RAYON);
    ctx.clip();
    ctx.fillStyle = "#ff9a2c"; // orange (initiative)
    ctx.fillRect(x, y, l * r, h);
    ctx.restore();
  }
}

// Un carré-portrait de la file : fond, tête (planche découpée au `portrait`),
// bordure blanche (dorée + épaisse pour l'acteur courant).
function dessinerCarreTete(ctx, x, y, t, planche, portrait, courant, teinte, lisse = false) {
  ctx.save();
  cheminArrondi(ctx, x, y, t, t, 6);
  ctx.fillStyle = "#15110c";
  ctx.fill();
  ctx.clip(); // la tête reste dans le carré arrondi
  if (planche && portrait) {
    ctx.imageSmoothingEnabled = lisse; // lisse pour une illustration, net pour le pixel-art
    if (teinte) ctx.filter = teinte; // même teinte que le sprite (reconnaître le rapide)
    ctx.drawImage(planche, portrait.sx, portrait.sy, portrait.sw, portrait.sh, x, y, t, t);
  }
  ctx.restore();
  cheminArrondi(ctx, x, y, t, t, 6);
  ctx.lineWidth = courant ? 3 : 2;
  ctx.strokeStyle = courant ? "#ffcf57" : "#ffffff";
  ctx.stroke();
}

function dessinerBarreVie(ctx, x, y, l, h, ratio, couleur, texte) {
  const r = Math.max(0, Math.min(1, ratio));
  // Contour noir + fond gris, coins arrondis (cf. core/style.js).
  cheminArrondi(ctx, x - 1, y - 1, l + 2, h + 2, RAYON);
  ctx.fillStyle = "#000"; ctx.fill();
  cheminArrondi(ctx, x, y, l, h, RAYON);
  ctx.fillStyle = "#3a3a3a"; ctx.fill();
  // Remplissage coloré, DÉCOUPÉ à la forme arrondie (bout gauche arrondi ; le bout
  // droit suit l'arrondi quand la barre est pleine).
  if (r > 0) {
    ctx.save();
    cheminArrondi(ctx, x, y, l, h, RAYON);
    ctx.clip();
    ctx.fillStyle = couleur;
    ctx.fillRect(x, y, l * r, h);
    ctx.restore();
  }
  if (texte) {
    // Le chiffre est l'information UTILE de la barre : il doit tenir DEDANS. Depuis
    // que les barres ont été rétrécies, « 220/220 » débordait des deux côtés — on
    // réduit donc la police d'un cran tant que ça dépasse (plancher : 4 px).
    let taille = Math.max(4, Math.round(h * 0.82));
    ctx.font = police(taille);
    while (taille > 4 && ctx.measureText(texte).width > l - 3) {
      taille -= 1;
      ctx.font = police(taille);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.strokeText(texte, x + l / 2, y + h / 2 + 0.5);
    ctx.fillStyle = "#fff";
    ctx.fillText(texte, x + l / 2, y + h / 2 + 0.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}

// Un petit bouclier bleu (l'armure du nain = sa Pierre) avec sa valeur dedans.
function dessinerBouclier(ctx, cx, cy, taille, valeur) {
  const w = taille, h = taille * 1.18;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy + h * 0.12);
  ctx.quadraticCurveTo(cx + w * 0.46, cy + h * 0.42, cx, cy + h / 2);
  ctx.quadraticCurveTo(cx - w * 0.46, cy + h * 0.42, cx - w / 2, cy + h * 0.12);
  ctx.closePath();
  ctx.fillStyle = "#2f6fb0";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#bcd8f5";
  ctx.stroke();
  ctx.font = police(Math.round(taille * 0.6));
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(valeur), cx, cy + h * 0.04);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// Sorts qui touchent TOUT le groupe allié → leur intention porte un badge « ALL »
// collé à l'icône (convention valable pour tout futur sort de groupe).
const SORTS_GROUPE = new Set(["haste-allie", "buff-allie", "bouclier-allie"]);

function dessinerIntention(ctx, intention, cx, y) {
  if (!intention) return;
  ctx.font = police(12);
  ctx.textBaseline = "alphabetic";
  // EXPLOSION (Gobelin Kaboom) : télégraphe la grosse détonation + le compte à rebours
  // de la mèche (nombre de tours restants), qui vire au « ! » juste avant le boum.
  if (intention.type === "explosion") {
    const meche = intention.charge > 0 ? ` [ico:bombe]${intention.charge}` : " ‼";
    ctx.fillStyle = intention.charge > 0 ? "#ffb03a" : "#ff4d3a";
    ctx.textAlign = "center";
    dessinerTexteIcone(ctx, `[ico:bombe] ${intention.valeur}${meche}`, cx, y, TAILLE_ICO_COMBAT);
    ctx.textAlign = "left";
    return;
  }
  // RENFORTS (porte-étendard de siège) : il sonne du cor pour appeler du monde.
  // Pas de valeur à afficher — c'est le nombre d'emplacements libres qui décide.
  if (intention.type === "renforts") {
    ctx.fillStyle = "#ffcf57";
    ctx.textAlign = "center";
    dessinerTexteIcone(ctx, "[ico:cor]", cx, y, TAILLE_ICO_COMBAT);
    ctx.textAlign = "left";
    return;
  }
  let icone = "[ico:armes]", couleur = "#ff8a5b";
  if (intention.type === "soigner") { icone = "[ico:coeur]"; couleur = "#7edf82"; }
  else if (intention.type === "haste-allie") { icone = "[ico:eclair]"; couleur = "#dff4ff"; }
  else if (intention.type === "buff-allie") { icone = "[ico:drapeau]"; couleur = "#ffcf57"; }
  else if (intention.type === "bouclier-allie") { icone = "[ico:armures]"; couleur = "#9cd3ff"; }
  // Attaque multi-coups (ex. Skirmisher) : affichée « N×V » + ☠ si elle empoisonne.
  const poison = intention.poison > 0 ? " [ico:crane]" : "";
  const txt = (intention.hits > 1 ? `${icone} ${intention.hits}×${intention.valeur}` : `${icone} ${intention.valeur}`) + poison;
  ctx.fillStyle = couleur;
  if (SORTS_GROUPE.has(intention.type)) {
    // Icône + valeur, puis une petite case « ALL » à droite (bloc centré sur cx).
    const wTxt = largeurTexteIcone(ctx, txt, TAILLE_ICO_COMBAT);
    const wBadge = 21, gap = 4, total = wTxt + gap + wBadge;
    const gauche = cx - total / 2;
    ctx.textAlign = "left";
    dessinerTexteIcone(ctx, txt, gauche, y, TAILLE_ICO_COMBAT);
    dessinerBadgeAll(ctx, gauche + wTxt + gap, y, wBadge);
  } else {
    ctx.textAlign = "center";
    dessinerTexteIcone(ctx, txt, cx, y, TAILLE_ICO_COMBAT);
  }
  ctx.textAlign = "left";
}

// Petite case « ALL » (sorts de groupe), alignée sur la ligne de texte `y`.
function dessinerBadgeAll(ctx, x, y, w) {
  const h = 11, top = y - 10;
  cheminArrondi(ctx, x, top, w, h, 3);
  ctx.fillStyle = "rgba(40, 70, 96, 0.92)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#8fd6ff";
  ctx.stroke();
  ctx.font = police(8);
  ctx.fillStyle = "#dff4ff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ALL", x + w / 2, top + h / 2 + 0.5);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
}

// Petit tag ambre « NEXT » au-dessus de l'ennemi qui agira le prochain.
function dessinerTagProchain(ctx, ecran, t) {
  const bob = Math.sin(t * 4) * 2;
  const cx = ecran.cx;
  const y = ecran.haut - 36 + bob;
  const tw = 34, th = 13;
  cheminArrondi(ctx, cx - tw / 2, y - th / 2, tw, th, 3);
  ctx.fillStyle = "rgba(255, 188, 30, 0.88)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 220, 100, 0.6)";
  ctx.stroke();
  ctx.font = police(7);
  ctx.fillStyle = "#1a0f00";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("NEXT ▼", cx, y + 0.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// Une rangée de badges d'état, centrée en `cx` sur la ligne `y`. Chaque badge a
// une PASTILLE arrondie de fond qui dit sa nature : VERTE pour un bonus (buff),
// ROUGE pour un malus (debuff) — pour distinguer d'un coup d'œil ce qui aide de
// ce qui nuit (convention « vert = bon / rouge = mauvais pour le porteur »).
function dessinerEtats(ctx, etats, cx, y) {
  if (!etats || etats.length === 0) return;
  ctx.font = police(7);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const espace = 19;        // écart entre deux pastilles (réduit : ne déborde plus sur le monstre du dessous)
  const lw = 17, lh = 10;   // taille d'une pastille (réduite)
  const x0 = cx - ((etats.length - 1) * espace) / 2;
  etats.forEach((etat, i) => {
    const bx = x0 + i * espace;
    const buff = etat.nature === "buff";
    cheminArrondi(ctx, bx - lw / 2, y - lh / 2, lw, lh, 3);
    ctx.fillStyle = buff ? "rgba(34, 84, 40, 0.78)" : "rgba(96, 28, 28, 0.78)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = buff ? "#5fd06e" : "#e36a6a";
    ctx.stroke();
    ctx.fillStyle = etat.couleur;
    dessinerTexteIcone(ctx, etat.texte, bx, y + 0.5, TAILLE_ICO_ETAT);
  });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// Tracé pointillé en « cloche » : Bézier CUBIQUE dont les deux points de contrôle
// sont posés À LA VERTICALE au-dessus de chaque extrémité, à la hauteur `sommetY`.
// Conséquence géométrique : la tangente au départ et à l'arrivée est VERTICALE →
// le fil s'élance presque droit vers le haut depuis la source et REDESCEND presque
// droit sur la cible, symétriquement. `offset` anime le défilement des pointillés.
function tracerClochePointille(ctx, x0, y0, x1, y1, sommetY, couleur, offset, largeur) {
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.lineWidth = largeur;
  ctx.lineCap = "round";
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = offset;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(x0, sommetY, x1, sommetY, x1, y1);
  ctx.stroke();
  ctx.restore();
}

// Fil animé reliant un lanceur de sort à sa cible alliée (`src`/`dst` = repères
// écran). Il part PRÈS de la tête de la cible (juste au-dessus de l'action) et son
// arc monte haut, bien VERTICAL (en cloche). Dessiné en ARRIÈRE-PLAN → l'action et
// le tag NEXT au-dessus des têtes passent par-dessus. Marque GÉNÉRIQUE de tout sort
// à cible unique entre monstres : `couleur` qualifie le type (vert = soin…),
// volontairement SANS icône.
function dessinerLienSort(ctx, src, dst, t, couleur) {
  const x0 = src.cx, x1 = dst.cx;
  const yA = src.haut - 24, yB = dst.haut - 24;          // près des têtes (au-dessus de l'action)
  // Sommet de la cloche : très au-dessus de la tête la plus haute pour un arc
  // ample et vertical. Plancher à 50 px → reste sous la file des tours (y≈12-52)
  // tout en montant le plus haut possible (sommet réel de la courbe vers y≈69).
  const sommetY = Math.max(50, Math.min(yA, yB) - 104);
  const pulse = 0.55 + 0.45 * Math.sin(t * 6);
  ctx.globalAlpha = pulse;
  tracerClochePointille(ctx, x0, yA, x1, yB, sommetY, couleur, -t * 28, 2.5);
  ctx.globalAlpha = 1;
}

// Une flèche rouge qui pointe la CIBLE, au-dessus de sa tête, avec un petit
// rebond. `fort` (pendant le ciblage clavier) la rend plus vive et plus grande.
function dessinerFlecheCible(ctx, ecran, t, fort) {
  const bob = Math.sin(t * 6) * 3;
  const x = ecran.cx;
  const y = ecran.haut - 14 + bob;
  const w = fort ? 13 : 10, h = fort ? 15 : 12;
  ctx.fillStyle = fort ? "#ff3b30" : "#e0473a";
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.stroke();
}

// Curseur de ciblage souris : une CROIX ROUGE avec un rond au centre, dessinée au
// pointeur pendant qu'on tire une carte offensive (le vrai curseur est masqué le
// temps du drag). `surCible` = true quand on survole un monstre : le réticule
// s'avive un peu et un anneau s'écarte en pulsant (renfort du verrouillage).
function dessinerCurseurCible(ctx, x, y, t, surCible) {
  ctx.save();
  ctx.translate(x, y);
  const R = 9;                                   // rayon du rond central
  const rouge = surCible ? "#ff5c4d" : "#ff3b30";
  ctx.lineCap = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = rouge;
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";       // légère ombre → lisible sur tout fond
  ctx.shadowBlur = 3;

  ctx.beginPath();                               // le rond au milieu
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();

  const a0 = R + 3, a1 = R + 9;                  // les 4 branches de la croix
  ctx.beginPath();
  ctx.moveTo(0, -a0); ctx.lineTo(0, -a1);
  ctx.moveTo(0,  a0); ctx.lineTo(0,  a1);
  ctx.moveTo(-a0, 0); ctx.lineTo(-a1, 0);
  ctx.moveTo( a0, 0); ctx.lineTo( a1, 0);
  ctx.stroke();

  ctx.shadowBlur = 0;                            // le point central
  ctx.fillStyle = rouge;
  ctx.beginPath();
  ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
  ctx.fill();

  if (surCible) {                                // anneau qui s'écarte en pulsant
    const p = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.beginPath();
    ctx.arc(0, 0, R + 4 + p * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Halo jaune DÉGRADÉ derrière un monstre pour montrer qu'il est ciblé (souris).
// Radial, centré sur le corps ; il pulse DOUCEMENT (clignotement lent) — dessiné
// AVANT le sprite du monstre, donc « derrière » lui.
function dessinerLueurCible(ctx, u, t) {
  const cx = u.ecran.cx;
  const cy = (u.ecran.haut + u.ecran.sol) / 2;
  const rayon = Math.max(u.ecran.sol - u.ecran.haut, u.spr.caseL * u.echelle) * 0.72;
  const puls = 0.5 + 0.5 * Math.sin(t * 3.2);    // lent = « clignote doucement »
  const a = 0.16 + 0.32 * puls;
  const g = ctx.createRadialGradient(cx, cy, rayon * 0.12, cx, cy, rayon);
  g.addColorStop(0,    `rgba(255, 233, 138, ${a})`);
  g.addColorStop(0.55, `rgba(255, 201, 66, ${a * 0.5})`);
  g.addColorStop(1,    "rgba(255, 190, 40, 0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ----- Une carte en HTML ---------------------------------------------------

// Anime la carte qu'on vient de jouer : un clone sort de la main, grandit au
// centre de l'écran (bien visible), puis s'estompe et disparaît. Le clone est
// indépendant (la main, elle, se referme tout de suite).
function animerCarteJouee(el) {
  const r = el.getBoundingClientRect();
  const clone = el.cloneNode(true);
  clone.classList.remove("sel");
  clone.disabled = false;
  Object.assign(clone.style, {
    position: "fixed", left: r.left + "px", top: r.top + "px",
    width: r.width + "px", height: r.height + "px",
    margin: "0", zIndex: "30", pointerEvents: "none", transformOrigin: "center center",
  });
  clone.style.setProperty("--carte-l", r.width + "px"); // garde la bonne taille de texte
  document.body.appendChild(clone);

  // On agrandit la carte vers la GAUCHE (côté héros), PAS au centre : sinon elle
  // recouvre les premiers monstres (à droite) et on ne voit pas l'effet.
  const dx = innerWidth * 0.36 - (r.left + r.width / 2);
  const dy = innerHeight / 2 - (r.top + r.height / 2);
  clone.animate([
    { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
    { transform: `translate(${dx}px, ${dy - 30}px) rotate(0deg) scale(1.7)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy - 30}px) rotate(0deg) scale(1.7)`, opacity: 1, offset: 0.72 },
    { transform: `translate(${dx}px, ${dy - 80}px) rotate(0deg) scale(1.9)`, opacity: 0, offset: 1 },
  ], { duration: 620, easing: "cubic-bezier(.2, .7, .3, 1)" }).onfinish = () => clone.remove();
}

function creerCarteDOM(carte, combat) {
  const el = document.createElement("button");
  el.className = "combat-carte";
  el.disabled = combat.fini || !combat.tourJoueur;
  garnirCarte(el, carte);
  if (carte.cout > combat.chaleur) el.classList.add("combat-carte--injouable");
  return el;
}

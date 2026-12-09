// ═══════════════════════════════════════════════════════════════════════════
// LES ICÔNES D'INTERFACE — dessinées, pas des emoji. (09/12/2026)
//
// ⚠ RÈGLE, VALABLE POUR TOUTE ICÔNE À VENIR : une icône d'interface se prend
// ICI. On n'écrit plus d'emoji dans un bouton, un menu ou un libellé. Trois
// raisons, dans l'ordre d'importance :
//
//   1. LE STYLE. Un 🎒 ou un 🌟 sont des dessins Apple/Google : couleurs vives,
//      bords ronds, style « application ». Posés sur un cadre doré et du pixel
//      art médiéval, ils cassent l'ambiance à chaque regard.
//   2. LE RENDU N'EST PAS LE MÊME PARTOUT. Un emoji est dessiné par le SYSTÈME :
//      il change de forme entre Windows, Mac et Linux, et certains manquent tout
//      simplement. On ne maîtrise ni la taille, ni la couleur, ni l'alignement.
//      Le jour de l'export Steam, c'est la machine du joueur qui décide — donc
//      personne.
//   3. LA COULEUR. Ces icônes-ci sont tracées en `currentColor` : elles prennent
//      la couleur du texte autour. Un bouton survolé, un onglet actif, une ligne
//      grisée — l'icône suit, sans une ligne de CSS en plus.
//
// COMMENT S'EN SERVIR
//   · en HTML :  <span data-icone="sac"></span>   (rempli au démarrage par
//     `installerIcones()`, appelé dans principal.js — il suffit donc d'écrire
//     l'attribut, y compris sur du HTML créé à la volée, puis de rappeler
//     `installerIcones(monElement)`) ;
//   · en JS, pour une chaîne :  icone("sac")  →  le `<svg>` tout fait.
//
// COMMENT EN AJOUTER UNE
//   Une entrée dans TRACES : le contenu d'un `<svg viewBox="0 0 24 24">`, tracé
//   au trait (`stroke`), sans couleur en dur. Garder le style : trait de 1,6,
//   bouts arrondis, formes simples et lisibles à 20 px — une icône d'interface
//   se lit en un coup d'œil, elle n'est pas une illustration.
// ═══════════════════════════════════════════════════════════════════════════

// Le tracé de chaque icône, dans une grille de 24×24.
// `fill="currentColor"` ne sert qu'aux petits aplats (gemmes, pommeaux) ;
// tout le reste est au trait, pour rester net à toutes les tailles.
const TRACES = {
  // ---- La barre du bas -----------------------------------------------------
  // SAC : un havresac de cuir — anse, poche frontale, sangles de côté.
  // ⚠ Erreur déjà faite : première version, un rabat en travers plus une boucle
  // au centre. Ça ne ressemblait pas à un sac, ça ressemblait à un CADENAS. La
  // poche frontale, ouverte vers le bas, lève le doute d'un coup d'œil.
  sac: `
    <path d="M10 6.9q2-1.7 4 0"/>
    <path d="M6 21a2 2 0 0 1-2-2v-7a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v7a2 2 0 0 1-2 2z"/>
    <path d="M4.2 14.2h15.6"/>
    <path d="M9 7.1v7.1M15 7.1v7.1"/>
    <path d="M10.6 17.2h2.8"/>`,

  // TALENTS : un arbre — tronc, deux branches, trois bourgeons.
  talents: `
    <path d="M12 21v-6"/>
    <path d="M12 16.5 7.5 12M12 16.5 16.5 12M12 13V9.5"/>
    <circle cx="6.5" cy="10.5" r="2.2"/>
    <circle cx="17.5" cy="10.5" r="2.2"/>
    <circle cx="12" cy="7" r="2.6"/>`,

  // DECK : trois cartes en éventail.
  // ⚠ Première version : trois cartes à peine décalées. À 16 px, les trois se
  // superposaient en une seule — on voyait une boîte, pas un éventail. Il faut
  // des angles FRANCS (±22°) et des cartes qui démarrent plus bas sur les côtés.
  deck: `
    <rect x="3.6" y="7.4" width="8.8" height="12.6" rx="1.5" transform="rotate(-22 8 13.7)"/>
    <rect x="11.6" y="7.4" width="8.8" height="12.6" rx="1.5" transform="rotate(22 16 13.7)"/>
    <rect x="7.6" y="4.4" width="8.8" height="12.6" rx="1.5"/>
    <path d="M12 8 13.3 10.7 12 13.4 10.7 10.7z" fill="currentColor" stroke="none"/>`,

  // LIVRE : un grimoire ouvert, avec son signet.
  livre: `
    <path d="M12 7.5C10 5.8 7 5.2 4 5.8v12.4c3-.6 6 0 8 1.8"/>
    <path d="M12 7.5c2-1.7 5-2.3 8-1.7v12.4c-3-.6-6 0-8 1.8z"/>
    <path d="M12 7.5V20"/>
    <path d="M15.5 5.5v5l1.8-1.4 1.8 1.4v-5" fill="currentColor" stroke="none" opacity="0.75"/>`,

  // MENU : une herse — trois barreaux entre deux montants.
  menu: `
    <path d="M4.5 5.5v13M19.5 5.5v13"/>
    <path d="M4.5 8h15M4.5 12h15M4.5 16h15"/>`,

  // ---- Les catégories du marchand -----------------------------------------
  // ARMES : deux épées croisées, chacune avec sa garde et son pommeau.
  armes: `
    <path d="M4.8 19.2 17.2 6.8"/>
    <path d="M13.6 6.4 17.6 10.4"/>
    <path d="M19 19.2 6.6 6.8"/>
    <path d="M10.2 6.4 6.2 10.4"/>
    <circle cx="4.4" cy="19.6" r="1.4" fill="currentColor" stroke="none"/>
    <circle cx="19.4" cy="19.6" r="1.4" fill="currentColor" stroke="none"/>`,

  // ARMURES : un écu.
  armures: `
    <path d="M12 2.8 20 6v6.2c0 4.6-3.3 7.6-8 9-4.7-1.4-8-4.4-8-9V6z"/>
    <path d="M12 2.8V21"/>
    <path d="M4.2 11h15.6"/>`,

  // BIJOUX : une bague sertie. L'anneau INTÉRIEUR est ce qui en fait une bague
  // et pas un cadenas : un simple rond surmonté d'une pierre se lit mal.
  bijoux: `
    <circle cx="12" cy="15.6" r="5.4"/>
    <circle cx="12" cy="15.6" r="2.6"/>
    <path d="M12 3.2 15.2 6.8 12 10.4 8.8 6.8z"/>`,

  // SACS : le même havresac que la barre du bas.
  get sacs() { return TRACES.sac; },

  // RESSOURCES : un bloc de minerai brut, à facettes. Une pioche serait plus
  // parlante pour « miner », mais l'onglet vend du MINERAI, du bois, du cuir —
  // et tracée en petit, une pioche se réduit à une arabesque illisible.
  // ⚠ Première version : un hexagone régulier à facettes. Résultat, un deuxième
  // DIAMANT, impossible à distinguer de « trésors » dans la même liste. Un
  // caillou brut est ASYMÉTRIQUE — c'est tout ce qui fait la différence.
  ressources: `
    <path d="M3.9 13.1 7.6 6.3l5.3-1.5 5.5 3.1 1.7 6.3-4.6 5.3-7.5.6z"/>
    <path d="M7.6 6.3 11 11.4 3.9 13.1"/>
    <path d="M11 11.4 18.4 7.9M11 11.4l4.5 8.2"/>`,

  // TRÉSORS : une gemme taillée.
  tresors: `
    <path d="M8 3.5h8l4 5.5-8 11.5L4 9z"/>
    <path d="M4 9h16"/>
    <path d="M8 3.5 9.5 9 12 20.5 14.5 9 16 3.5"/>`,

  // OR : une bourse à cordon. Sert partout où l'on parle d'argent (vendre,
  // prix, banque), à la place du sac de billets vert des emoji.
  // ⚠ Première version : une bourse à cordon. Dans la même liste que « bijoux »
  // (une bague), les deux se réduisaient au même petit rond à 22 px. Une PILE DE
  // PIÈCES ne ressemble à rien d'autre.
  or: `
    <ellipse cx="12" cy="7" rx="7.2" ry="3"/>
    <path d="M4.8 7v4.2c0 1.7 3.2 3 7.2 3s7.2-1.3 7.2-3V7"/>
    <path d="M4.8 11.2v4.2c0 1.7 3.2 3 7.2 3s7.2-1.3 7.2-3v-4.2"/>`,

  // ---- Les lieux et les actions -------------------------------------------
  // ENCLUME : la forge. Marteau et enclume valent mieux qu'une flamme — la forge
  // de Brütàl se chauffe, mais c'est le MARTELAGE que le joueur y fait.
  enclume: `
    <path d="M3.5 8.5h11.5c2 0 2.6 2 5.5 2-1.2 2.4-3.6 3.5-6.5 3.5H9.5"/>
    <path d="M3.5 8.5c0 2 1.3 3.8 3.2 4.6"/>
    <path d="M9.5 14v2.5"/>
    <path d="M6 21h7l-.8-4.5H6.8z"/>`,

  // PIOCHE : le minage.
  pioche: `
    <path d="M5 20 14.5 10.5"/>
    <path d="M4 10.5c3.4-3.6 9-4.6 13.4-2.4"/>
    <path d="M9.5 4.5c4 .6 7.4 3.3 9 7"/>`,

  // COFFRE : le rangement (coffre de ville, consignation, caches).
  coffre: `
    <path d="M3.5 9.5a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>
    <path d="M3.5 11.5h17"/>
    <path d="M10.5 11.5h3v3h-3z"/>`,

  // BANQUE : une balance à deux plateaux. ⚠ Première version, un fronton à
  // colonnes — c'est le pictogramme « banque » MODERNE, un temple grec qui n'a
  // rien à faire dans une cité naine. La balance, elle, est le signe du
  // changeur depuis toujours, et elle ne ressemble à aucune autre icône d'ici.
  banque: `
    <path d="M12 4.5v15"/>
    <path d="M7 19.5h10"/>
    <path d="M4.5 7.5h15"/>
    <path d="M4.5 7.5 2 13.5h5z"/>
    <path d="M19.5 7.5 17 13.5h5z"/>
    <circle cx="12" cy="6" r="1.4" fill="currentColor" stroke="none"/>`,

  // CLOCHE : l'appel des enchères du soir.
  cloche: `
    <path d="M6 17.5c0-5 .8-9.5 6-9.5s6 4.5 6 9.5z"/>
    <path d="M4.5 17.5h15"/>
    <path d="M10.5 20.5h3"/>
    <circle cx="12" cy="5.8" r="1.6"/>`,

  // TICKET : l'entrée de la salle des ventes.
  ticket: `
    <path d="M3.5 8.5h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4z"/>
    <path d="M9.5 8.5v10"/>`,

  // GRAPHIQUE : le marché (hôtel des ventes, cours, tendances).
  graphique: `
    <path d="M3.5 19.5h17"/>
    <path d="M4.5 16.5l4.5-5 3.5 3 6.5-7.5"/>
    <path d="M14.5 7h4.5v4.5"/>`,

  // GOUTTE : la fontaine.
  goutte: `
    <path d="M12 3.5c3.4 4 5.8 7 5.8 10a5.8 5.8 0 0 1-11.6 0c0-3 2.4-6 5.8-10z"/>
    <path d="M9.2 14.5a2.8 2.8 0 0 0 2.8 2.8"/>`,

  // CADENAS : ce qui est verrouillé (talent pas encore débloqué).
  cadenas: `
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/>
    <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>
    <circle cx="12" cy="15.5" r="1.6" fill="currentColor" stroke="none"/>`,

  // SCIE : la scierie (bâtiment à revenus).
  // LA SCIERIE : une BÛCHE, pas une scie. ⚠ Deux essais de scie avant d'y
  // renoncer : lame en biais + manche = un crayon ; lame dentée + poignée
  // ronde = une clé. L'outil est trop fin pour 22 px ; son PRODUIT, lui, se
  // reconnaît tout de suite.
  scie: `
    <path d="M7 4.5h9a7.5 7.5 0 0 1 0 15H7"/>
    <ellipse cx="7" cy="12" rx="3.3" ry="7.5"/>
    <ellipse cx="7" cy="12" rx="1.3" ry="3"/>`,

  // BOTTE : la tannerie (bâtiment à revenus).
  botte: `
    <path d="M7 3.5h4.5v8.5c0 2 1 3 3 3.5l3.5 1.2c1.3.5 2 1.4 2 2.6v1.2H7z"/>
    <path d="M7 16.5h4.5"/>
    <path d="M7 20.5h13"/>`,

  // MAISON : un bâtiment en général.
  maison: `
    <path d="M3.5 11 12 4l8.5 7"/>
    <path d="M5.5 10v10h13V10"/>
    <path d="M10 20.5v-6h4v6"/>`,

  // SOLEIL / LUNE : la barre jour-nuit du HUD.
  soleil: `
    <circle cx="12" cy="12" r="4.2"/>
    <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4"/>
    <path d="M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/>`,
  lune: `
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>`,

  // ---- Le combat et les talents -------------------------------------------
  // Ces icônes-là sont surtout dessinées AU CANVAS (nombres flottants, intentions
  // des monstres, arbre de talents) : elles doivent rester lisibles à 14 px, au
  // milieu de l'action, sur un fond quelconque. D'où des formes très franches.
  // ÉTOILE : le légendaire, et le repli quand rien d'autre ne colle.
  etoile: `
    <path d="M12 3 14.6 9.2 21 9.8l-4.8 4.3 1.4 6.4L12 17.2 6.4 20.5l1.4-6.4L3 9.8l6.4-.6z"/>`,
  // CŒUR : la vie, et les soins.
  coeur: `
    <path d="M12 20.5S3.5 15.2 3.5 9.6a4.6 4.6 0 0 1 8.5-2.5 4.6 4.6 0 0 1 8.5 2.5c0 5.6-8.5 10.9-8.5 10.9z"/>`,
  // ÉCLAIR : l'agilité, la hâte.
  eclair: `
    <path d="M13.5 2.5 5 13.5h5.5L10 21.5 19 10h-5.5z"/>`,
  // FLAMME : la Chaleur de forge.
  flamme: `
    <path d="M12 2.8c3.5 4 6.2 6.6 6.2 10.3A6.2 6.2 0 0 1 12 21.3a6.2 6.2 0 0 1-6.2-8.2C5.8 9.4 8.5 6.8 12 2.8z"/>
    <path d="M12 21.3a2.8 2.8 0 0 1-2.8-3.7c0-1.6 1.2-2.8 2.8-4.6 1.6 1.8 2.8 3 2.8 4.6a2.8 2.8 0 0 1-2.8 3.7z"/>`,
  // FORCE : un marteau. ⚠ Première version, un bras replié : à 22 px ce n'était
  // plus rien du tout, juste une forme. Un marteau dit « force » d'un coup d'œil,
  // et il est chez lui dans une cité de forgerons.
  force: `
    <path d="M7 21 15.5 12.5"/>
    <path d="M12.5 3.5 20.5 11.5 17.5 14.5 9.5 6.5z"/>`,
  // CRÂNE : le poison, la mort.
  crane: `
    <path d="M12 2.8c4.5 0 7.5 3 7.5 7.2 0 2.6-1.2 4-2.4 5-0.6.5-1 1-1 1.8v1.7h-8.2v-1.7c0-.8-.4-1.3-1-1.8-1.2-1-2.4-2.4-2.4-5C4.5 5.8 7.5 2.8 12 2.8z"/>
    <circle cx="9" cy="10.5" r="1.8" fill="currentColor" stroke="none"/>
    <circle cx="15" cy="10.5" r="1.8" fill="currentColor" stroke="none"/>
    <path d="M8.5 18.5v2.7M12 18.5v2.7M15.5 18.5v2.7"/>`,
  // GOUTTE DE SANG : le saignement. (Volontairement plus petite que `goutte`,
  // qui sert à la fontaine : les deux ne se croisent jamais à l'écran.)
  sang: `
    <path d="M12 4.5c2.8 3.4 4.8 5.8 4.8 8.2a4.8 4.8 0 0 1-9.6 0c0-2.4 2-4.8 4.8-8.2z" fill="currentColor" stroke="none"/>`,
  // FLOCON : le gel.
  gel: `
    <path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8"/>
    <path d="M9.4 4.6 12 7.2l2.6-2.6M9.4 19.4 12 16.8l2.6 2.6"/>`,
  // ÉTOURDISSEMENT : les oiseaux qui tournent.
  // Trois étoiles en arc au-dessus d'une tête : la convention de la bande
  // dessinée, comprise sans légende. ⚠ Deux volutes ne l'étaient pas du tout.
  etourdi: `
    <path d="M4.5 9.3 5.4 11.2 7.3 12.1 5.4 13 4.5 14.9 3.6 13 1.7 12.1 3.6 11.2z" fill="currentColor" stroke="none"/>
    <path d="M12 3.6 13.1 6 15.5 7.1 13.1 8.2 12 10.6 10.9 8.2 8.5 7.1 10.9 6z" fill="currentColor" stroke="none"/>
    <path d="M19.5 9.3 20.4 11.2 22.3 12.1 20.4 13 19.5 14.9 18.6 13 16.7 12.1 18.6 11.2z" fill="currentColor" stroke="none"/>
    <path d="M7.8 20a4.5 4.5 0 0 1 8.4 0"/>`,
  // EXPLOSION : l'éclat de gel, les gros coups.
  explosion: `
    <path d="M12 2.5 14 8l5.5-2.5L17 11l5 2-5 2 2.5 5.5L14 18l-2 5.5"/>
    <path d="M12 2.5 10 8 4.5 5.5 7 11l-5 2 5 2-2.5 5.5L10 18l2 5.5"/>`,
  // BOMBE : la mèche allumée du monstre qui va sauter.
  // ⚠ DEUX versions ratées avant celle-ci, et toutes deux pour la même raison :
  // une bille avec quelque chose qui sort en haut À DROITE, c'est le symbole ♂,
  // et l'œil ne voit que ça. Ce qui règle le problème : le BOUCHON posé droit
  // sur le dessus, et la mèche qui part VERTICALEMENT avant de s'incurver.
  bombe: `
    <circle cx="11.5" cy="16" r="5.8"/>
    <path d="M9.7 8.8h3.6v2.6H9.7z"/>
    <path d="M11.5 8.6c0-2.2 1.5-3.8 3.6-4"/>
    <path d="M15.1 4.6c1.5-.1 2.6.6 3.1 1.5"/>
    <path d="M19.6 2.6 20.3 4.5 22.2 5.2 20.3 5.9 19.6 7.8 18.9 5.9 17 5.2 18.9 4.5z" fill="currentColor" stroke="none"/>`,
  // COR : l'appel aux renforts.
  // LE COR, pour l'appel aux renforts : un tube fermé à gauche, un pavillon qui
  // s'évase à droite. ⚠ Deux essais avant : une volute (on lisait une spirale)
  // puis un tube ouvert des deux côtés (un simple rond barré). Celui-ci tire un
  // peu sur le porte-voix, et c'est très bien : ce qu'il doit dire, c'est « on
  // appelle du monde ».
  cor: `
    <path d="M3.5 12a5.5 5.5 0 0 1 5.5-5.5h4v11H9A5.5 5.5 0 0 1 3.5 12z"/>
    <path d="M13 6.5 20.5 3v18L13 17.5z"/>`,
  // DRAPEAU : le monstre qui renforce ses alliés.
  drapeau: `
    <path d="M6 21.5V3"/>
    <path d="M6 4.5h12l-2.5 4 2.5 4H6z"/>`,
  // DÉ : le hasard (la carte « Dés », le Fou du roi).
  de: `
    <rect x="3.8" y="3.8" width="16.4" height="16.4" rx="3"/>
    <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/>
    <circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>`,
  // CHAMPIGNON : le bonus de force du champignon.
  champignon: `
    <path d="M3.8 11.5c0-4.3 3.7-7.7 8.2-7.7s8.2 3.4 8.2 7.7z"/>
    <path d="M9.5 11.5v6.2a2.5 2.5 0 0 0 5 0v-6.2"/>
    <path d="M9.5 20.5h5"/>`,
  // PATTE : l'évasion, la fuite.
  patte: `
    <ellipse cx="12" cy="16" rx="4.6" ry="3.8"/>
    <ellipse cx="6" cy="10.5" rx="2" ry="2.6"/>
    <ellipse cx="18" cy="10.5" rx="2" ry="2.6"/>
    <ellipse cx="9.5" cy="6.5" rx="2" ry="2.6"/>
    <ellipse cx="14.5" cy="6.5" rx="2" ry="2.6"/>`,
  // COURONNE : la noblesse.
  couronne: `
    <path d="M3.5 7.5 7 13l5-8 5 8 3.5-5.5v10.5h-17z"/>
    <path d="M3.5 20.5h17"/>`,
  // INTERDIT : ce qui est coupé (les rencontres, par exemple).
  interdit: `
    <circle cx="12" cy="12" r="8.8"/>
    <path d="M5.8 5.8 18.2 18.2"/>`,
  // TROU : le puits, la descente.
  // ⚠ Première version : une ellipse et deux flancs — un BOL. Le disque sombre
  // à l'intérieur fait le trou.
  trou: `
    <ellipse cx="12" cy="8.5" rx="8.5" ry="3.5"/>
    <ellipse cx="12" cy="9.2" rx="5" ry="2" fill="currentColor" stroke="none"/>
    <path d="M3.5 8.5c0 5 3.8 12 8.5 12s8.5-7 8.5-12"/>`,
  // LANTERNE : la vision dans la mine.
  lanterne: `
    <path d="M9 3.5h6"/>
    <path d="M12 3.5v3"/>
    <path d="M6.5 8.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5l1 10a1.8 1.8 0 0 1-1.8 2h-9.4a1.8 1.8 0 0 1-1.8-2z"/>
    <path d="M12 11v6"/>`,

  // RAPIDE : les tours bonus (double chevron, comme une avance rapide).
  rapide: `
    <path d="M4 5.5 11.5 12 4 18.5z"/>
    <path d="M12.5 5.5 20 12l-7.5 6.5z"/>`,

  // PARCHEMINS : un rouleau.
  parchemins: `
    <path d="M7 4.5h10a2 2 0 0 1 2 2v11a2 2 0 0 0 2 2H9a2 2 0 0 1-2-2z"/>
    <path d="M7 4.5a2 2 0 0 0-2 2v1.5h2"/>
    <path d="M10 9h6M10 12h6M10 15h4"/>`,
};

// Le `<svg>` complet d'une icône, prêt à poser dans du HTML.
// `classe` s'ajoute à la classe de base, pour le CSS d'un écran particulier.
export function icone(nom, classe = "") {
  const trace = TRACES[nom];
  if (!trace) {
    console.error(`⛔ icône « ${nom} » inconnue (cf. jeu/ui/icones.js).`);
    return "";
  }
  return `<svg class="ico${classe ? " " + classe : ""}" viewBox="0 0 24 24" `
    + `fill="none" stroke="currentColor" stroke-width="1.6" `
    + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${trace}</svg>`;
}

// ── LES MESSAGES ──────────────────────────────────────────────────────────
// Un message (toast, dialogue, confirmation) est du TEXTE BRUT : on ne peut pas
// y glisser un élément. C'est pour ça que les messages gardaient des emoji alors
// que le reste de l'interface n'en a plus. `enrichir` lève le blocage : elle
// échappe le texte (donc un nom d'objet ne peut pas injecter de balise), puis ne
// convertit QUE deux marqueurs :
//
//   [piece]     → la pièce d'or dessinée (la même que partout, cf. .icone-piece)
//   [ico:sac]   → l'icône « sac », à la taille du texte autour
//
// Tout le reste est affiché tel quel. Les textes de data/textes.js peuvent donc
// porter une icône sans qu'un seul caractère de style système traîne nulle part.
const ECHAPPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function enrichir(texte) {
  return marqueurs(String(texte).replace(/[&<>"']/g, (c) => ECHAPPES[c]));
}

// Les marqueurs SEULS, sans échapper. Pour un gabarit qui est DÉJÀ du HTML
// (les fenêtres de la banque, des enchères, des bâtiments…) : l'échapper
// afficherait ses propres balises en clair.
export function marqueurs(html) {
  return String(html)
    .replace(/\[piece\]/g, '<span class="icone-piece"></span>')
    .replace(/\[ico:([a-z]+)\]/g, (_, nom) => `<span class="ico-texte">${icone(nom)}</span>`);
}

// Pose un gabarit HTML en convertissant ses marqueurs. À utiliser à la place
// d'un `innerHTML = …` dès que le gabarit peut contenir [piece] ou [ico:…].
export function poserHtml(el, html) {
  el.innerHTML = marqueurs(html);
}

// Pose un texte enrichi dans un élément. À utiliser partout où l'on posait
// `textContent` sur un texte venu de data/textes.js.
export function poserTexte(el, texte) {
  el.innerHTML = enrichir(texte);
}

// ── LE CANVAS ─────────────────────────────────────────────────────────────
// Le combat et le HUD dessinent leurs icônes AU CANVAS : pas de HTML, donc pas
// de `<svg>`. On retrace donc les mêmes chemins avec Path2D — une seule
// définition d'icône sert les deux mondes.
// ⚠ Seuls `<path d="…">` et `<circle>` sont repris ; un `<rect transform=…>`
// (l'éventail de cartes) ne l'est pas, il n'en existe pas sur canvas.
const CHEMINS = new Map();   // nom → { traits: [Path2D], pleins: [Path2D] }

function chemins(nom) {
  if (CHEMINS.has(nom)) return CHEMINS.get(nom);
  const svg = TRACES[nom] ?? "";
  const traits = [], pleins = [];
  for (const m of svg.matchAll(/<path d="([^"]+)"([^>]*)\/>/g)) {
    (/fill="currentColor"/.test(m[2]) ? pleins : traits).push(new Path2D(m[1]));
  }
  for (const m of svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"([^>]*)\/>/g)) {
    const c = new Path2D();
    c.arc(Number(m[1]), Number(m[2]), Number(m[3]), 0, Math.PI * 2);
    (/fill="currentColor"/.test(m[4]) ? pleins : traits).push(c);
  }
  const r = { traits, pleins };
  CHEMINS.set(nom, r);
  return r;
}

// Dessine une icône sur un canvas : son COIN HAUT-GAUCHE en (x, y), dans un
// carré de `taille` pixels. L'épaisseur du trait suit la taille, comme en HTML.
export function dessinerIcone(ctx, nom, x, y, taille, couleur) {
  const c = chemins(nom);
  if (!c.traits.length && !c.pleins.length) return;
  const k = taille / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const p of c.pleins) ctx.fill(p);
  for (const p of c.traits) ctx.stroke(p);
  ctx.restore();
}

// Dessine, AU CANVAS, un texte qui contient des marqueurs `[ico:nom]` — le
// pendant exact de `enrichir` pour les nombres flottants du combat et les
// intentions des monstres. Le bloc entier (icônes + texte) est aligné selon
// `ctx.textAlign` courant, donc un « ⚔ 12 » centré reste centré.
//
// `contour` rejoue le `strokeText` du jeu (le liseré noir qui détache les
// nombres sur un fond chargé) : on le passe quand l'appelant en faisait un.
function decouperMarqueurs(texte) {
  const morceaux = [];
  let reste = String(texte), m;
  const re = /\[ico:([a-z]+)\]/;
  while ((m = re.exec(reste))) {
    if (m.index > 0) morceaux.push({ txt: reste.slice(0, m.index) });
    morceaux.push({ ico: m[1] });
    reste = reste.slice(m.index + m[0].length);
  }
  if (reste) morceaux.push({ txt: reste });
  return morceaux;
}

// La largeur que prendra ce texte-là, icônes comprises. Sert aux mises en page
// qui centrent ou alignent à la main (le badge « ALL » des sorts de groupe).
export function largeurTexteIcone(ctx, texte, taille) {
  let largeur = 0;
  for (const p of decouperMarqueurs(texte)) {
    largeur += p.ico ? taille : ctx.measureText(p.txt).width;
  }
  return largeur;
}

export function dessinerTexteIcone(ctx, texte, x, y, taille, contour = false) {
  const morceaux = decouperMarqueurs(texte);
  const largeur = largeurTexteIcone(ctx, texte, taille);
  const align = ctx.textAlign;
  let cx = align === "center" ? x - largeur / 2 : align === "right" ? x - largeur : x;
  ctx.textAlign = "left";
  for (const p of morceaux) {
    if (p.ico) {
      // L'icône est posée sur la ligne de base du texte : son bas tombe un poil
      // au-dessus, comme une majuscule.
      // On suit la LIGNE DE BASE demandée par l'appelant : « middle » centre
      // l'icône sur y (les pastilles d'état du combat), sinon elle se pose sur
      // la ligne de base comme une majuscule.
      const haut = ctx.textBaseline === "middle" ? y - taille / 2 : y - taille * 0.84;
      dessinerIcone(ctx, p.ico, cx, haut, taille, ctx.fillStyle);
      cx += taille;
    } else {
      if (contour) ctx.strokeText(p.txt, cx, y);
      ctx.fillText(p.txt, cx, y);
      cx += ctx.measureText(p.txt).width;
    }
  }
  ctx.textAlign = align;
}

// Remplit tous les `<… data-icone="nom">` d'un morceau de page. À rappeler sur
// un fragment construit à la volée ; sans argument, il traite la page entière.
export function installerIcones(racine = document) {
  for (const el of racine.querySelectorAll("[data-icone]")) {
    const nom = el.dataset.icone;
    if (el.firstElementChild?.tagName === "svg" && el.dataset.iconePosee === nom) continue;
    el.innerHTML = icone(nom);
    el.dataset.iconePosee = nom;
  }
}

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
  scie: `
    <path d="M3.5 15.5 13 6l4.5 4.5L8 20z"/>
    <path d="M13 6l3-2.5 5 5-2.5 3"/>
    <path d="M3.5 15.5 2 20l4.5-1.5"/>`,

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

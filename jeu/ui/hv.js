// L'HÔTEL DES VENTES (« Deep-Market Exchange ») — écran plein écran du pilier
// ÉCONOMIE. Ouvert en parlant à Baldrik le courtier.
//
// Colonne gauche : les RESSOURCES et leur prix VIVANT (tendance vs prix de base,
// quantité possédée, achat/vente à l'unité). Colonne droite : l'HISTORIQUE de la
// ressource sélectionnée + les ANNONCES d'objets en cours.
// Un bandeau signale l'ÉVÉNEMENT en cours (pénurie/surplus) — et Baldrik glisse
// l'indice dans son dialogue d'accueil (cf. phraseCourtier).
//
// ⚠ Pendant que l'écran est ouvert le jeu est en pause → l'horloge du marché est
// FIGÉE (principal.js ne tick pas) : les prix n'évoluent pas sous nos yeux.
//
// API alignée sur la forge : installerHV() / ouvrirHV(inv, marche, surFermer) /
// fermerHV() / hvActive() — plus phraseCourtier(marche) pour le dialogue.

import { itemDef, couleurRarete, prixVente, RARETES } from "../data/items.js";
import { poserTexte } from "./icones.js";
import { QUALITES } from "../data/recettes.js";
import {
  RESSOURCES_MARCHE, prixRessource, tendanceRessource, prixBaseRessource, variation30min,
  apercuAchat, apercuVente, acheterRessource, vendreRessource,
  valeurReelle, prixConseille, bornesPrixVente, estimerDelaiVente, mettreEnVente, collecterVente,
} from "../systems/marche.js";
import { ajouterObjet, compterRessource, retirerRessource, jeterObjet } from "../systems/inventaire.js";
import { police } from "../core/texte.js";
import { t } from "../systems/langue.js";

let overlay, elOr, elBandeau, elRessources, elHisto, elHistoTitre, elAnnonces,
    elBtnVendre, elVente, boutonFermer, elAide, elGraphe, elTri;
let actif = false;
let surFermerActif = null;
let inv = null, marche = null;
let selId = RESSOURCES_MARCHE[0]; // id de la ressource sélectionnée (historique, achat/vente clavier)
let triMode = "defaut";            // "defaut" | "hausse" | "baisse" (tri par variation 30 min)
let aideTimer = 0;         // restauration du texte d'aide après un message furtif
// Sous-fenêtre de mise en vente : null (fermée) | "liste" (choix de l'objet)
// | "prix" (réglage du prix). `venteObjet` = l'exemplaire du sac choisi.
let venteEtape = null;
let venteSel = 0;
let venteObjet = null;
let ventePrix = 0;
let elVenteListe, elVentePrix, elVenteNom, elVenteMontant, elVenteNote,
    elVenteConfirmer, elVenteAide, elVenteTitre;

const AIDE_DEFAUT = () => t("hv.aideDefaut");

export function installerHV() {
  overlay = document.getElementById("hv");
  elOr = document.getElementById("hv-or");
  elBandeau = document.getElementById("hv-bandeau");
  elRessources = document.getElementById("hv-ressources");
  elHisto = document.getElementById("hv-histo");
  elHistoTitre = document.getElementById("hv-histo-titre");
  elAnnonces = document.getElementById("hv-annonces");
  elBtnVendre = document.getElementById("hv-vendre-objet");
  elVente = document.getElementById("hv-vente");
  boutonFermer = document.getElementById("hv-fermer");
  elAide = overlay.querySelector(".forge-aide");
  elVenteListe = document.getElementById("hv-vente-liste");
  elVentePrix = document.getElementById("hv-vente-prix");
  elVenteNom = document.getElementById("hv-vente-nom");
  elVenteMontant = document.getElementById("hv-vente-montant");
  elVenteNote = document.getElementById("hv-vente-note");
  elVenteConfirmer = document.getElementById("hv-vente-confirmer");
  elVenteAide = document.getElementById("hv-vente-aide");
  elVenteTitre = document.getElementById("hv-vente-titre");
  elGraphe = document.getElementById("hv-graphe");
  elTri = document.getElementById("hv-tri");
  elTri.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".hv-tri-btn");
    if (!btn) return;
    triMode = btn.dataset.tri;
    [...elTri.children].forEach((b) => b.classList.toggle("hv-tri-btn--actif", b === btn));
    rendre();
  });
  boutonFermer.addEventListener("click", fermerHV);
  // Le graphique se recale si la fenêtre change de taille pendant que l'HV est ouvert.
  window.addEventListener("resize", () => { if (actif) rendre(); });
  elBtnVendre.addEventListener("click", ouvrirVente);
  document.getElementById("hv-prix-moins").addEventListener("click", () => bougerPrix(-1));
  document.getElementById("hv-prix-plus").addEventListener("click", () => bougerPrix(+1));
  elVenteConfirmer.addEventListener("click", confirmerVente);
}

export function ouvrirHV(inventaire, marcheJeu, surFermer = null) {
  if (actif) return;
  actif = true;
  inv = inventaire;
  marche = marcheJeu;
  surFermerActif = surFermer;
  venteEtape = null;
  elVente.hidden = true;
  // L'écran doit être VISIBLE avant rendre() : le graphique (canvas) lit
  // clientWidth/clientHeight, qui valent 0 tant que #hv est caché — sinon le
  // tout premier affichage reste vide jusqu'à la prochaine interaction.
  overlay.hidden = false;
  rendre();
  window.addEventListener("keydown", surTouche, true);
}

// Ordre d'affichage des ressources selon le tri choisi.
//  · « defaut » : l'ordre de RESSOURCES_MARCHE — par FAMILLE (les minerais, puis
//    les bois, puis les cuirs), chacune de la moins chère à la plus chère ;
//  · « rarete » : par RARETÉ, la plus précieuse en tête. Utile parce que l'ordre
//    par défaut sépare les familles : un bois enchanté (rare) se retrouve loin
//    d'un rubis (rare aussi). Là, tous les paliers sont regroupés ;
//  · « hausse » / « baisse » : par MOMENTUM récent (30 min) — ce qui grimpe
//    (vendre) ou s'effondre (acheter).
function listeAffichee() {
  if (triMode === "defaut") return RESSOURCES_MARCHE;
  if (triMode === "rarete") {
    return [...RESSOURCES_MARCHE].sort((a, b) =>
      rangRarete(b) - rangRarete(a) || prixBaseRessource(b) - prixBaseRessource(a));
  }
  const parVariationDesc = [...RESSOURCES_MARCHE]
    .sort((a, b) => variation30min(marche, b) - variation30min(marche, a));
  return triMode === "hausse" ? parVariationDesc : parVariationDesc.reverse();
}

// Rang de rareté d'une ressource (0 = commun … 4 = légendaire). Passe par RARETES
// plutôt que par une liste écrite ici : ajouter une ressource ne demande rien.
function rangRarete(id) {
  return RARETES[itemDef(id)?.rarete]?.rang ?? 0;
}

// Message furtif dans la barre d'aide (« pas assez d'or », « sac plein »…).
// `duree` plus longue pour un résumé à lire (ex. la plus-value d'une vente).
function noter(txt, duree = 2000) {
  poserTexte(elAide, txt);     // ces messages parlent d'or : [piece] doit s'y voir
  clearTimeout(aideTimer);
  aideTimer = setTimeout(() => { elAide.textContent = AIDE_DEFAUT(); }, duree);
}

// ----- Achat / vente d'une ressource -----------------------------------------

function acheter(id) {
  const cout = apercuAchat(marche, id, 1);
  if (inv.or < cout) { noter(t("hv.pasAssezOr",{cout})); return; }
  if (!ajouterObjet(inv, id)) { noter(t("hv.sacPlein")); return; }
  inv.or -= acheterRessource(marche, id, 1);
  rendre();
}

function vendre(id) {
  if (compterRessource(inv, id) < 1) { noter(t("hv.pasEnStock")); return; }
  retirerRessource(inv, id, 1);
  inv.or += vendreRessource(marche, id, 1);
  rendre();
}

// ----- Rendu -------------------------------------------------------------------

function rendre() {
  elOr.textContent = inv.or; // l'icône (#hv-or) est un élément statique du HTML — cf. index.html

  // Bandeau d'événement (pénurie/surplus) avec sa phrase-indice.
  const e = marche.evenement;
  if (e) {
    const nom = itemDef(e.id)?.nom ?? e.id;
    elBandeau.className = `hv-bandeau hv-bandeau--${e.type}`;
    elBandeau.textContent = e.type === "penurie"
      ? t("hv.penurie",{nom})
      : t("hv.surplus",{nom});
    elBandeau.hidden = false;
  } else {
    elBandeau.hidden = true;
  }

  // Colonne gauche : une ligne par ressource, dans l'ordre choisi par le tri.
  elRessources.replaceChildren();
  listeAffichee().forEach((id) => {
    const d = itemDef(id);
    const prix = prixRessource(marche, id);
    const tend = tendanceRessource(marche, id);
    const var30 = variation30min(marche, id);
    const possede = compterRessource(inv, id);
    const ligne = document.createElement("div");
    ligne.className = "hv-ligne" + (id === selId ? " sel" : "") +
      (e && e.id === id ? " hv-ligne--evt" : "");
    const clTend = tend > 2 ? "haut" : tend < -2 ? "bas" : "plat";
    const fleche = tend > 2 ? "▲" : tend < -2 ? "▼" : "＝";
    const cl30 = var30 > 2 ? "haut" : var30 < -2 ? "bas" : "plat";
    // En tri « Top gainers/losers », le CRITÈRE de classement est la variation
    // 30 min : on la met en avant et on estompe la tendance vs prix normal —
    // sinon l'œil suit le gros % vert et le classement paraît incohérent.
    const triPar30 = triMode !== "defaut";
    const past = d.image
      ? `<img class="hv-pastille hv-pastille--img" src="${d.image}">`
      : `<span class="hv-pastille" style="background:${d.icone}"></span>`;
    ligne.innerHTML =
      past +
      `<span class="hv-nom"></span>` +
      `<span class="hv-tendance hv-tendance--${clTend}${triPar30 ? " hv-tendance--estompe" : ""}" title="${t("hv.titreTendance")}">${fleche} ${tend > 0 ? "+" : ""}${tend}%</span>` +
      `<span class="hv-var30 hv-tendance--${cl30}${triPar30 ? " hv-var30--tri" : ""}" title="${t("hv.titreVar30")}">${t("hv.var30")}: ${var30 > 0 ? "+" : ""}${var30}%</span>` +
      `<span class="hv-prix">${prix} <span class="icone-piece"></span></span>` +
      `<span class="hv-possede">${t("hv.possede",{n: possede})}</span>`;
    ligne.querySelector(".hv-nom").textContent = d.nom;
    // NOM AU SURVOL, sur toute la ligne : la colonne du nom se resserre quand la
    // fenêtre rétrécit (les prix et les boutons, eux, ne bougent pas), et un nom
    // long finit en « Malac… ». L'infobulle donne le nom entier plus sa rareté —
    // et la pastille prend la couleur de rareté, pour la lire sans survoler.
    ligne.title = t("hv.titreRessource", {
      nom: d.nom, rarete: RARETES[d.rarete]?.nom ?? d.rarete,
    });
    const pastille = ligne.querySelector(".hv-pastille");
    if (pastille) pastille.style.borderColor = couleurRarete(id);
    const btnA = document.createElement("button");
    btnA.className = "hv-btn";
    btnA.textContent = t("hv.acheterBtn");
    btnA.disabled = inv.or < apercuAchat(marche, id, 1);
    btnA.addEventListener("click", (ev) => { ev.stopPropagation(); selId = id; acheter(id); });
    const btnV = document.createElement("button");
    btnV.className = "hv-btn";
    btnV.textContent = t("hv.vendreBtn");
    btnV.disabled = possede < 1;
    btnV.addEventListener("click", (ev) => { ev.stopPropagation(); selId = id; vendre(id); });
    ligne.append(btnA, btnV);
    ligne.addEventListener("click", () => { selId = id; rendre(); });
    elRessources.appendChild(ligne);
  });

  // Colonne droite : graphique des prix de la ressource sélectionnée.
  elHistoTitre.textContent = t("hv.histoDe",{nom: itemDef(selId)?.nom ?? selId});
  rendreGraphe(selId);

  rendreAnnonces();
}

// Graphique « façon trading » : la courbe du prix sur la DERNIÈRE HEURE de jeu
// actif (fenêtre fixe : les points plus vieux sortent par la gauche), ligne
// pointillée du prix de BASE en repère, point + étiquette sur le prix actuel.
// Netteté : le canvas est rendu à devicePixelRatio× sa taille affichée.

// Icône de monnaie en CANVAS (un seul coin, faute de place) : petit carré doré
// avec un trou sombre au centre — pendant canvas de l'icône CSS `.icone-piece`
// (cf. index.html) utilisée partout ailleurs. `x, y` = coin gauche/milieu vertical.
function dessinerIconePiece(ctx, x, y, taille) {
  ctx.save();
  ctx.fillStyle = "#e0a83a";
  ctx.strokeStyle = "#5a3a10";
  ctx.lineWidth = 1;
  ctx.fillRect(x, y - taille / 2, taille, taille);
  ctx.strokeRect(x, y - taille / 2, taille, taille);
  const trou = taille * 0.34;
  ctx.fillStyle = "#1f1710";
  ctx.fillRect(x + (taille - trou) / 2, y - trou / 2, trou, trou);
  ctx.restore();
}

function rendreGraphe(id) {
  const cv = elGraphe;
  const larg = cv.clientWidth, haut = cv.clientHeight;
  if (!larg || !haut) return;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(larg * dpr) || cv.height !== Math.round(haut * dpr)) {
    cv.width = Math.round(larg * dpr);
    cv.height = Math.round(haut * dpr);
  }
  const g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, larg, haut);

  const FENETRE = 3600; // 1 h de jeu actif
  const now = marche.temps;
  const pts = (marche.histo[id] ?? []).filter((p) => now - p.t <= FENETRE);
  pts.push({ t: now, prix: prixRessource(marche, id) }); // le point « maintenant »

  // Échelle Y : englobe la courbe ET le prix de base, avec une marge de respiration.
  const base = prixBaseRessource(id);
  let yMin = Math.min(base, ...pts.map((p) => p.prix));
  let yMax = Math.max(base, ...pts.map((p) => p.prix));
  const marge = Math.max(1, (yMax - yMin) * 0.18);
  yMin -= marge; yMax += marge;

  const M = { g: 8, d: 44, h: 10, b: 18 }; // marges internes (étiquettes à droite/bas)
  const X = (t) => M.g + (1 - (now - t) / FENETRE) * (larg - M.g - M.d);
  const Y = (p) => M.h + (1 - (p - yMin) / (yMax - yMin)) * (haut - M.h - M.b);

  // Grille horizontale discrète + repères de temps.
  g.strokeStyle = "rgba(58, 74, 122, 0.25)";
  g.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = M.h + (i / 3) * (haut - M.h - M.b);
    g.beginPath(); g.moveTo(M.g, y); g.lineTo(larg - M.d, y); g.stroke();
  }
  g.fillStyle = "#6a7290";
  g.font = police(10);
  g.textAlign = "center"; g.textBaseline = "top";
  const yTxt = haut - M.b + 4;
  g.fillText("-1h", X(now - FENETRE) + 12, yTxt);
  g.fillText("-30m", X(now - 1800), yTxt);
  g.fillText("now", X(now) - 12, yTxt);

  // Ligne pointillée du prix de BASE (le repère « zone normale »). Son étiquette
  // s'efface si le prix actuel est trop proche (les deux partagent la marge droite).
  g.strokeStyle = "rgba(143, 160, 200, 0.5)";
  g.setLineDash([4, 4]);
  g.beginPath(); g.moveTo(M.g, Y(base)); g.lineTo(larg - M.d, Y(base)); g.stroke();
  g.setLineDash([]);
  if (Math.abs(Y(base) - Y(pts[pts.length - 1].prix)) > 13) {
    g.textAlign = "left"; g.textBaseline = "middle";
    g.fillStyle = "#8fa0c8";
    g.fillText(`${base}`, larg - M.d + 6, Y(base));
  }

  // La courbe : aplat dégradé dessous + trait doré + point sur « maintenant ».
  if (pts.length > 1) {
    const degrade = g.createLinearGradient(0, M.h, 0, haut - M.b);
    degrade.addColorStop(0, "rgba(255, 207, 87, 0.28)");
    degrade.addColorStop(1, "rgba(255, 207, 87, 0)");
    g.beginPath();
    g.moveTo(X(pts[0].t), Y(pts[0].prix));
    for (const p of pts) g.lineTo(X(p.t), Y(p.prix));
    g.lineTo(X(now), haut - M.b);
    g.lineTo(X(pts[0].t), haut - M.b);
    g.closePath();
    g.fillStyle = degrade;
    g.fill();
  }
  g.beginPath();
  g.moveTo(X(pts[0].t), Y(pts[0].prix));
  for (const p of pts) g.lineTo(X(p.t), Y(p.prix));
  g.strokeStyle = "#ffcf57";
  g.lineWidth = 2;
  g.lineJoin = "round";
  g.stroke();

  // Le point « maintenant » + son étiquette de prix (dans la marge de droite).
  const xN = X(now), yN = Y(pts[pts.length - 1].prix);
  g.beginPath(); g.arc(xN, yN, 3.2, 0, Math.PI * 2);
  g.fillStyle = "#ffcf57"; g.fill();
  g.font = police(11);
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "#ffcf57";
  const txtPrix = `${pts[pts.length - 1].prix}`;
  const xEtiq = larg - M.d + 6, yEtiq = Math.max(M.h + 6, Math.min(haut - M.b - 6, yN));
  g.fillText(txtPrix, xEtiq, yEtiq);
  dessinerIconePiece(g, xEtiq + g.measureText(txtPrix).width + 4, yEtiq, 9);

  // Peu d'historique (partie fraîche) : petit mot pour expliquer la ligne courte.
  if (pts.length <= 2) {
    g.fillStyle = "#6a7290";
    g.font = police(10);
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText(t("hv.histoVide"), (M.g + larg - M.d) / 2, M.h + 14);
  }
}

function fmtReste(s) {
  if (s < 60) return "<1m";
  if (s < 3600) return `~${Math.round(s / 60)}m`;
  return `~${(s / 3600).toFixed(1)}h`;
}

function rendreAnnonces() {
  elAnnonces.replaceChildren();
  for (const v of marche.ventes) {
    const d = itemDef(v.id);
    const l = document.createElement("div");
    l.className = "hv-annonce" + (v.vendu ? " hv-annonce--vendue" : "");
    l.innerHTML = `<span>${d?.nom ?? v.id} · ${v.prix} <span class="icone-piece"></span></span>`;
    if (v.vendu) {
      // Vendue : on vient la RÉCOLTER soi-même (clic). On affiche DÈS ICI (avant de
      // cliquer) la PLUS-VALUE réalisée par la patience : % gagné par rapport à ce
      // que le marchand aurait payé pour le même objet (prixVente). Vert = bonus.
      const prixMarchand = prixVente(v.id, v.qualite ?? null);
      const pvPct = prixMarchand > 0 ? Math.round((v.prix - prixMarchand) / prixMarchand * 100) : 0;
      const actions = document.createElement("div");
      actions.className = "hv-annonce-actions";
      const pv = document.createElement("span");
      pv.className = "hv-annonce-pv " + (pvPct >= 0 ? "hv-annonce-pv--gain" : "hv-annonce-pv--perte");
      pv.textContent = `${pvPct >= 0 ? "+" : ""}${pvPct}%`;
      pv.title = t("hv.plusValueTip");
      const btn = document.createElement("button");
      btn.className = "hv-btn hv-btn--or";
      btn.textContent = t("hv.collectBtn");
      btn.addEventListener("click", () => collecter(v));
      actions.append(pv, btn);
      l.append(actions);
    } else {
      const reste = document.createElement("span");
      reste.className = "hv-annonce-reste";
      reste.textContent = fmtReste(v.reste);
      l.append(reste);
    }
    elAnnonces.appendChild(l);
  }
}

// Récolte une annonce vendue : crédite l'or et rappelle la PLUS-VALUE réalisée
// par la patience (prix obtenu vs ce que le marchand aurait payé).
function collecter(v) {
  const d = itemDef(v.id);
  const prixMarchand = prixVente(v.id, v.qualite ?? null);
  const res = collecterVente(marche, v);
  if (!res) return; // déjà récoltée entre-temps (ne devrait pas arriver, sécurité)
  inv.or += res.prix;
  const pvPct = prixMarchand > 0 ? Math.round((res.prix - prixMarchand) / prixMarchand * 100) : 0;
  noter(t("hv.collecte",{prix: res.prix, nom: d?.nom ?? v.id, pct: (pvPct>=0?"+":"")+pvPct}), 3500);
  rendre();
}

// ----- Mise en vente d'un objet (annonce à prix libre) ----------------------------

// Les objets du sac VENDABLES à l'annonce : tout sauf les ressources (elles ont
// leur marché vivant à gauche) — armes, armures, bijoux…
function objetsVendables() {
  return inv.objets.filter((o) => itemDef(o.id)?.categorie !== "ressource");
}

function ouvrirVente() {
  venteEtape = "liste";
  venteSel = 0;
  venteObjet = null;
  rendreVente();
  elVente.hidden = false;
}

function fermerVente() {
  venteEtape = null;
  elVente.hidden = true;
}

// Formatage d'une durée de jeu actif (estimations & fourchettes).
function fmtEstim(s) {
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  return `${(s / 3600).toFixed(s < 10 * 3600 ? 1 : 0)} h`;
}

function rendreVente() {
  const enListe = venteEtape === "liste";
  elVenteListe.hidden = !enListe;
  elVentePrix.hidden = enListe;
  elVenteTitre.textContent = enListe ? t("hv.venteTitre") : t("hv.fixePrix");
  elVenteAide.textContent = enListe
    ? t("hv.aideChoix")
    : t("hv.aidePrix");

  if (enListe) {
    elVenteListe.replaceChildren();
    objetsVendables().forEach((o, i) => {
      const d = itemDef(o.id);
      const q = o.qualite && o.qualite !== "normale" ? QUALITES[o.qualite] : null;
      const l = document.createElement("div");
      l.className = "hv-vente-item" + (i === venteSel ? " sel" : "");
      l.innerHTML = `<span></span><span style="color:#8fa0c8">${t("hv.valeur")} ${valeurReelle(o.id, o.qualite)} <span class="icone-piece"></span></span>`;
      poserTexte(l.children[0], d.nom + (q ? ` · [ico:enclume] ${q.nom}` : ""));
      l.children[0].style.color = couleurRarete(o.id);
      l.addEventListener("click", () => { venteSel = i; choisirObjetVente(); });
      elVenteListe.appendChild(l);
    });
    return;
  }

  // Étape prix : montant, estimation de délai, repères (conseillé / marchand).
  const id = venteObjet.id;
  const ql = venteObjet.qualite ?? null;
  const b = bornesPrixVente(id, ql);
  ventePrix = Math.min(b.max, Math.max(b.min, ventePrix));
  elVenteNom.textContent = itemDef(id).nom;
  elVenteNom.style.color = couleurRarete(id);
  elVenteMontant.innerHTML = `${ventePrix} <span class="icone-piece"></span>`;
  const e = estimerDelaiVente(id, ventePrix, ql);
  // Écart à la VALEUR : négatif = en dessous (vente sûre), positif = au-dessus (pari).
  const ecart = Math.round((ventePrix / valeurReelle(id, ql) - 1) * 100);
  const ecartTxt = ecart >= 0 ? t("hv.surValeur",{ecart}) : t("hv.sousValeur",{ecart});
  elVenteNote.innerHTML =
    t("hv.tempsEstime",{min: fmtEstim(e.min), max: fmtEstim(e.max)}) +
    ` &nbsp;(${ecartTxt})<br>` +
    t("hv.recommande",{conseil: prixConseille(id, ql), marchand: prixVente(id, ql)});
}

function choisirObjetVente() {
  const objets = objetsVendables();
  venteObjet = objets[venteSel] ?? null;
  if (!venteObjet) return;
  ventePrix = prixConseille(venteObjet.id, venteObjet.qualite ?? null);
  venteEtape = "prix";
  rendreVente();
}

// Ajuste le prix par CRAN de ~1 % du prix courant (min 1 pièce) : un clic bouge
// autant en proportion sur un petit objet que sur un gros (fini le +1 pièce qui
// prend une éternité sur les grosses sommes). `mult` accélère (Maj au clavier).
function bougerPrix(sens, mult = 1) {
  if (venteEtape !== "prix") return;
  const pas = Math.max(1, Math.round(ventePrix * 0.01)) * mult;
  ventePrix += Math.sign(sens) * pas;
  rendreVente(); // borné dans rendreVente
}

function confirmerVente() {
  if (venteEtape !== "prix" || !venteObjet) return;
  // L'objet quitte le sac et part à l'annonce (la qualité de forge voyage avec :
  // elle reviendra si on ajoute un jour l'annulation d'annonce).
  jeterObjet(inv, venteObjet);
  mettreEnVente(marche, venteObjet.id, ventePrix, venteObjet.qualite ?? null);
  noter(t("hv.listeConfirm",{nom: itemDef(venteObjet.id).nom, prix: ventePrix}));
  fermerVente();
  rendre();
}

// ----- Clavier -------------------------------------------------------------------

function surTouche(e) {
  if (!actif) return;

  // Sous-fenêtre de mise en vente ouverte : le clavier lui appartient.
  if (venteEtape) {
    e.preventDefault(); e.stopPropagation();
    if (e.code === "Escape") {
      if (venteEtape === "prix") { venteEtape = "liste"; rendreVente(); }
      else fermerVente();
    } else if (venteEtape === "liste") {
      const n = objetsVendables().length;
      if (e.code === "ArrowUp" && n)   { venteSel = (venteSel - 1 + n) % n; rendreVente(); }
      if (e.code === "ArrowDown" && n) { venteSel = (venteSel + 1) % n; rendreVente(); }
      if ((e.code === "Enter" || e.code === "Space") && n) choisirObjetVente();
    } else if (venteEtape === "prix") {
      const mult = e.shiftKey ? 10 : 1; // Maj = pas ×10 (~10 %) pour aller vite
      if (e.code === "ArrowLeft")  bougerPrix(-1, mult);
      if (e.code === "ArrowRight") bougerPrix(+1, mult);
      if (e.code === "Enter" || e.code === "Space") confirmerVente();
    }
    return;
  }

  if (e.code === "Escape") {
    e.preventDefault(); e.stopPropagation();
    fermerHV();
    return;
  }
  const k = e.key.toLowerCase();
  if (e.code === "ArrowUp" || e.code === "ArrowDown") {
    e.preventDefault(); e.stopPropagation();
    const liste = listeAffichee();
    const n = liste.length;
    const i = Math.max(0, liste.indexOf(selId));
    selId = liste[(i + (e.code === "ArrowDown" ? 1 : -1) + n) % n];
    rendre();
    // garde la ligne sélectionnée visible dans la liste
    elRessources.children[liste.indexOf(selId)]?.scrollIntoView({ block: "nearest" });
  } else if (k === "a") {
    e.preventDefault(); e.stopPropagation();
    acheter(selId);
  } else if (k === "v") {
    e.preventDefault(); e.stopPropagation();
    vendre(selId);
  } else if (k === "c") {
    // Récolte la PREMIÈRE annonce vendue prête à collecter (équivalent clavier
    // du clic sur « 💰 Collect » — appuyer plusieurs fois collecte les suivantes).
    e.preventDefault(); e.stopPropagation();
    const v = marche.ventes.find((v) => v.vendu);
    if (v) collecter(v);
    else noter(t("hv.rienACollecter"));
  }
}

// ----- Ouverture / fermeture --------------------------------------------------------

export function fermerHV() {
  if (!actif) return;
  actif = false;
  overlay.hidden = true;
  window.removeEventListener("keydown", surTouche, true);
  clearTimeout(aideTimer);
  elAide.textContent = AIDE_DEFAUT();
  const cb = surFermerActif;
  surFermerActif = null;
  inv = null; marche = null;
  if (cb) cb();
}

export function hvActive() {
  return actif;
}

// ----- La voix de Baldrik ------------------------------------------------------------

// Les 2 lignes d'accueil du courtier. S'il y a un ÉVÉNEMENT en cours, la seconde
// ligne GLISSE L'INDICE (sans donner les chiffres) — c'est la récompense du
// joueur attentif qui passe lui parler.
export function phraseCourtier(marche) {
  const e = marche?.evenement;
  if (e?.type === "penurie") {
    const nom = itemDef(e.id)?.nom ?? e.id;
    return [
      t("hv.bienvenue"),
      t("hv.penurieDialogue",{nom}),
    ];
  }
  if (e?.type === "surplus") {
    const nom = itemDef(e.id)?.nom ?? e.id;
    return [
      t("hv.bienvenue"),
      t("hv.surplusDialogue",{nom}),
    ];
  }
  return [
    t("hv.bienvenue"),
    t("hv.tagline"),
  ];
}

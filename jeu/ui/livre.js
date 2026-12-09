// LE LIVRE D'ARTISANAT (« Craftsman's Book ») : l'écran qui liste les recettes
// APPRISES (cf. systems/bibliotheque.js), rangées par catégorie, avec leur MOTIF
// visible — pour pouvoir recopier le pattern à la forge sans tout retenir.
//
// Deux usages :
//   • BROWSE (touche L / bouton de la barre) : on feuillette, lecture seule.
//   • PICK (depuis la forge) : on CHOISIT une recette → `surChoix(recette)` (la
//     forge l'affiche alors en petit comme référence à copier).

import { itemDef, couleurRarete, RARETES } from "../data/items.js";
import { brancherInfobulles, cacherInfobulle } from "./infobulle.js";
import { t } from "../systems/langue.js";

// Catégories de recettes (clé interne anglaise → clé de traduction).
const CAT_I18N = {
  "Weapons": "cat.armes", "Two-Handed Weapons": "cat.grp.armes2m", "Off-Hand": "cat.grp.mainGauche",
  "Armor": "cat.armures", "Gloves": "cat.grp.gants", "Boots": "cat.grp.bottes",
  "Rings": "cat.grp.bagues", "Amulets": "cat.grp.amulettes", "Other": "cat.autres",
};
import { recettesParCategorie, compteBibliotheque } from "../systems/bibliotheque.js";

let overlay, elTitre, elCorps, elAide;
let biblioRef = null, surChoixActif = null, surFermerActif = null;
let recettesPlates = [], selCarte = 0; // navigation CLAVIER en mode PICK

export function livreActif() { return overlay && !overlay.hidden; }

export function installerLivre() {
  overlay = document.getElementById("livre");
  elTitre = document.getElementById("livre-titre");
  elCorps = document.getElementById("livre-corps");
  elAide = document.getElementById("livre-aide");
  document.getElementById("livre-fermer").addEventListener("click", fermer);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) fermer(); });
  // Survoler une pastille d'ingrédient la NOMME (bulle d'objet partagée).
  brancherInfobulles(elCorps);
}

// Pastille d'un ingrédient / résultat (image si dispo, sinon carré de couleur).
// `data-tip` fait apparaître la bulle d'objet au survol (cf. brancherInfobulles) :
// à 18 px, fer, argent et titane se ressemblent beaucoup.
function pastille(id, taille) {
  const d = itemDef(id);
  if (!d) return "";
  const bord = couleurRarete(id);
  if (d.image) return `<img class="livre-past" data-tip="${id}" style="width:${taille}px;height:${taille}px;border-color:${bord}" src="${d.image}" alt="">`;
  return `<span class="livre-past" data-tip="${id}" style="width:${taille}px;height:${taille}px;background:${d.icone};border-color:${bord}"></span>`;
}

// Le MOTIF d'une recette en petite grille + la légende (×3 Iron…).
function motifHtml(recette, taille) {
  const forme = recette.forme;
  const cols = Math.max(...forme.map((r) => r.length));
  const compte = {};
  let cells = "";
  for (const ligne of forme) {
    for (let c = 0; c < cols; c++) {
      const car = ligne[c] ?? ".";
      if (car === "." || !recette.legende[car]) {
        cells += `<span class="livre-case livre-case--vide"></span>`;
      } else {
        const id = recette.legende[car];
        compte[id] = (compte[id] ?? 0) + 1;
        cells += `<span class="livre-case">${pastille(id, taille)}</span>`;
      }
    }
  }
  const grille = `<div class="livre-grille" style="grid-template-columns:repeat(${cols},1fr)">${cells}</div>`;
  // La légende NOMME chaque ingrédient (comme le parchemin) : la grille seule
  // ne montrait que des pastilles muettes, impossibles à distinguer entre elles.
  const legende = Object.entries(compte)
    .map(([id, n]) => `<span class="livre-ingr" data-tip="${id}">${pastille(id, 14)}×${n} ${itemDef(id)?.nom ?? id}</span>`).join("");
  return `<div class="livre-motif">${grille}<div class="livre-legende">${legende}</div></div>`;
}

// Une CARTE de recette (résultat + motif). Cliquable en mode PICK.
function carteHtml(recette) {
  const d = itemDef(recette.resultat);
  const nom = d?.nom ?? recette.resultat;
  const rar = RARETES[d?.rarete]?.nom ?? "";
  return (
    `<div class="livre-carte" data-id="${recette.resultat}">
       <div class="livre-carte-tete">
         ${pastille(recette.resultat, 26)}
         <div class="livre-carte-txt">
           <span class="livre-carte-nom" style="color:${couleurRarete(recette.resultat)}">${nom}</span>
           <small class="livre-carte-rar">${rar}</small>
         </div>
       </div>
       ${motifHtml(recette, 18)}
     </div>`
  );
}

function rendre() {
  const groupes = recettesParCategorie(biblioRef);
  const { connues, total } = compteBibliotheque(biblioRef);
  elTitre.innerHTML = t("livre.titreCompte", { connues, total });

  if (!groupes.length) {
    elCorps.innerHTML = t("livre.vide");
    return;
  }
  elCorps.innerHTML = groupes.map((g) =>
    `<div class="livre-section">
       <div class="livre-section-tete">${CAT_I18N[g.categorie] ? t(CAT_I18N[g.categorie]) : g.categorie} <small>(${g.recettes.length})</small></div>
       <div class="livre-cartes">${g.recettes.map(carteHtml).join("")}</div>
     </div>`).join("");

  // Liste PLATE (ordre d'affichage) pour la navigation clavier en mode PICK.
  recettesPlates = groupes.flatMap((g) => g.recettes);

  // En mode PICK : cartes cliquables (souris) ET sélectionnables au clavier.
  if (surChoixActif) {
    selCarte = Math.max(0, Math.min(recettesPlates.length - 1, selCarte));
    const cartes = [...elCorps.querySelectorAll(".livre-carte")];
    cartes.forEach((el, i) => {
      el.classList.add("livre-carte--choisir");
      el.classList.toggle("livre-carte--sel", i === selCarte);
      el.addEventListener("click", () => choisir(i));
    });
    cartes[selCarte]?.scrollIntoView({ block: "nearest" });
  }
}

// Valide la Nᵉ carte (souris ou clavier) → référence pour la forge.
function choisir(i) {
  const rec = recettesPlates[i];
  if (!rec) return;
  const cb = surChoixActif;
  fermer();
  cb(rec);
}

// `opts.surChoix` (optionnel) → mode PICK depuis la forge.
export function ouvrirLivre(biblio, opts = {}) {
  if (livreActif()) return;
  biblioRef = biblio;
  surChoixActif = opts.surChoix ?? null;
  surFermerActif = opts.surFermer ?? null;
  selCarte = 0;
  rendre();
  // L'aide change selon le mode. On déplace aussi le `data-i18n` : si le joueur
  // change de langue livre ouvert, c'est bien CETTE ligne qui est retraduite.
  const cleAide = surChoixActif ? "livre.aideChoisir" : "livre.aide";
  elAide.dataset.i18n = cleAide;
  elAide.textContent = t(cleAide);
  overlay.hidden = false;
  window.addEventListener("keydown", surTouche, true);
}

function fermer() {
  if (!livreActif()) return;
  window.removeEventListener("keydown", surTouche, true);
  cacherInfobulle();   // sinon la bulle reste à l'écran après la fermeture
  overlay.hidden = true;
  const cb = surFermerActif;
  surChoixActif = null; surFermerActif = null; biblioRef = null;
  if (cb) cb();
}

const DIRS_LIVRE = { ArrowLeft: -1, KeyA: -1, KeyQ: -1, ArrowUp: -1, KeyW: -1, KeyZ: -1,
                     ArrowRight: 1, KeyD: 1, ArrowDown: 1, KeyS: 1 };
function surTouche(e) {
  if (e.code === "Escape" || e.code === "KeyL") {
    e.preventDefault(); e.stopPropagation();
    fermer();
    return;
  }
  // Mode PICK : flèches pour choisir une carte, Entrée/Espace pour valider.
  if (surChoixActif && recettesPlates.length) {
    if (DIRS_LIVRE[e.code] !== undefined) {
      e.preventDefault(); e.stopPropagation();
      selCarte = (selCarte + DIRS_LIVRE[e.code] + recettesPlates.length) % recettesPlates.length;
      rendre();
    } else if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault(); e.stopPropagation();
      choisir(selCarte);
    }
  }
}

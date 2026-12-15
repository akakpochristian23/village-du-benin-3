
// ==========================================
// GESTION DES ÉTUDIANTS ET DES GROUPES
// VILLAGE DU BENIN
// ==========================================

// ==========================================
// SESSION ET AUTHENTIFICATION
// ==========================================

const token = localStorage.getItem("token");

let utilisateur = null;

try {
    utilisateur = JSON.parse(localStorage.getItem("utilisateur"));
} catch (error) {
    utilisateur = null;
}

if (
    !token ||
    !utilisateur ||
    !["admin", "agent"].includes(utilisateur.role)
) {
    window.location.href = "connexion.html";
}

// ==========================================
// ÉLÉMENTS HTML
// ==========================================

const tableauEtudiants = document.getElementById("etudiants-table");
const tableauEntete = document.getElementById("tableau-entete");

const rechercheEtudiant = document.getElementById("recherche-etudiant");
const labelRecherche = document.getElementById("label-recherche");
const nombreEtudiants = document.getElementById("nombre-etudiants");

const boutonActualiser = document.getElementById("refresh-button");
const boutonDeconnexion = document.getElementById("logout-button");

const filtreProgramme = document.getElementById("filtre-programme");
const filtreAnnee = document.getElementById("filtre-annee");
const boutonReset = document.getElementById("reset-filtres");

const boutonExport = document.getElementById("export-csv");
const boutonImprimer = document.getElementById("print-button");

const boutonPrecedent = document.getElementById("page-precedente");
const boutonSuivant = document.getElementById("page-suivante");

const paginationInfo = document.getElementById("pagination-info");
const pageActuelle = document.getElementById("page-actuelle");

const modalEtudiant = document.getElementById("modal-etudiant");
const detailsEtudiant = document.getElementById("details-etudiant");
const titreModal = document.getElementById("titre-modal");

// ==========================================
// CONFIGURATION DES API
// ==========================================

const API_INSCRIPTIONS = "http://localhost:5000/api/inscriptions";
const API_SEJOURS_GROUPES = "http://localhost:5000/api/sejours-groupes";
const API_ETUDIANTS = "http://localhost:5000/api/etudiants";

const PROGRAMMES_LINGUISTIQUES = [
    "Cours de français",
    "Programme d'immersion francophone",
    "Cours d'anglais"
];

const PROGRAMMES_PROFESSIONNELS = [
    "Licence professionnelle Assistantat Administratif",
    "BTS Secrétariat Commercial Bilingue",
    "BTS Tourisme et Loisirs"
];

const ELEMENTS_PAR_PAGE = 10;

// ==========================================
// DONNÉES
// ==========================================

let toutesLesInscriptions = [];
let toutesLesDemandesGroupes = [];

let categorieActive = "linguistique";
let pageCourante = 1;

let resultatsAffiches = [];

let erreurInscriptions = false;
let erreurDemandesGroupes = false;

// ==========================================
// INFORMATIONS UTILISATEUR
// ==========================================

document.getElementById("admin-name").textContent =
    `${utilisateur?.nom || ""} ${utilisateur?.prenom || ""}`.trim() ||
    "Utilisateur";

document.getElementById("admin-role").textContent =
    utilisateur.role === "admin"
        ? "Administrateur"
        : "Agent";

document.getElementById("current-year").textContent =
    new Date().getFullYear();

// ==========================================
// OUTILS
// ==========================================

function echapperHTML(valeur) {
    return String(valeur ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

function formaterDate(date) {
    if (!date) return "Non renseignée";

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return "Non renseignée";
    }

    return valeur.toLocaleDateString("fr-FR");
}

function obtenirNomComplet(etudiant) {
    return `${etudiant?.nom || ""} ${etudiant?.prenom || ""}`.trim();
}

function obtenirIdentifiantEtudiant(inscription) {
    const etudiant = inscription?.etudiant;

    if (!etudiant) return null;

    return etudiant._id || etudiant.id || null;
}

function obtenirIdentifiantGroupe(demande) {
    return demande?._id || demande?.id || null;
}

function obtenirStatutClasse(statut) {
    switch (statut) {
        case "Validée":
            return "status-validee";

        case "Rejetée":
            return "status-rejetee";

        default:
            return "status-attente";
    }
}

function protegerValeurCSV(valeur) {
    let texte = String(valeur ?? "");

    if (/^[=+\-@]/.test(texte)) {
        texte = "'" + texte;
    }

    return `"${texte.replace(/"/g, '""')}"`;
}

function afficherMessageTableau(message) {
    tableauEtudiants.innerHTML = `
        <tr>
            <td colspan="8" class="empty-message">
                ${echapperHTML(message)}
            </td>
        </tr>
    `;
}

async function requeteAPI(url, options = {}) {
    const reponse = await fetch(url, {
        ...options,
        headers: {
            "Authorization": `Bearer ${token}`,
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
    });

    const donnees = await reponse.json().catch(() => ({}));

    if (!reponse.ok) {
        throw new Error(
            donnees.message || "Une erreur est survenue lors de la requête."
        );
    }

    return donnees;
}

// ==========================================
// CHARGEMENT DES DONNÉES
// ==========================================

async function chargerEtudiants() {

    afficherMessageTableau("Chargement des dossiers...");
    nombreEtudiants.textContent = "Chargement...";

    try {

        const [resultatInscriptions, resultatGroupes] =
            await Promise.allSettled([
                requeteAPI(API_INSCRIPTIONS),
                requeteAPI(API_SEJOURS_GROUPES)
            ]);

        // Inscriptions professionnelles
        erreurInscriptions = resultatInscriptions.status === "rejected";

        if (!erreurInscriptions) {
            const donnees = resultatInscriptions.value;

            toutesLesInscriptions = Array.isArray(donnees.inscriptions)
                ? donnees.inscriptions.filter(inscription =>
                    inscription.etudiant &&
                    PROGRAMMES_PROFESSIONNELS.includes(inscription.programme)
                )
                : [];

            toutesLesInscriptions.sort((a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

        } else {
            toutesLesInscriptions = [];
            console.error(
                "Erreur inscriptions :",
                resultatInscriptions.reason
            );
        }

        // Demandes de groupes linguistiques
        erreurDemandesGroupes = resultatGroupes.status === "rejected";

        if (!erreurDemandesGroupes) {
            const donnees = resultatGroupes.value;

            toutesLesDemandesGroupes = Array.isArray(donnees.demandes)
                ? donnees.demandes
                : [];

            toutesLesDemandesGroupes.sort((a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

        } else {
            toutesLesDemandesGroupes = [];
            console.error(
                "Erreur demandes de groupes :",
                resultatGroupes.reason
            );
        }

        remplirFiltres();
        afficherStatistiques();
        afficherEtudiants();

    } catch (erreur) {
        console.error("Erreur générale :", erreur);

        afficherMessageTableau(
            "Impossible de charger les données. Vérifiez votre connexion au serveur."
        );

        nombreEtudiants.textContent = "Chargement impossible.";
    }
}

// ==========================================
// REGROUPER LES ÉTUDIANTS PROFESSIONNELS
// ==========================================

function obtenirEtudiantsProfessionnels(inscriptions = toutesLesInscriptions) {

    const groupes = new Map();

    inscriptions.forEach(inscription => {

        if (!PROGRAMMES_PROFESSIONNELS.includes(inscription.programme)) {
            return;
        }

        const etudiant = inscription.etudiant;
        const id = obtenirIdentifiantEtudiant(inscription);

        if (!etudiant || !id) return;

        const cle = String(id);

        if (!groupes.has(cle)) {
            groupes.set(cle, {
                etudiant,
                inscriptionPrincipale: inscription,
                inscriptions: [inscription]
            });

        } else {
            groupes.get(cle).inscriptions.push(inscription);
        }
    });

    return Array.from(groupes.values());
}

// ==========================================
// STATISTIQUES
// ==========================================

function afficherStatistiques() {

    const etudiantsUniques = obtenirEtudiantsProfessionnels().length;
    const nombreDemandes = toutesLesDemandesGroupes.length;

    const derniereInscription = toutesLesInscriptions[0];

    document.getElementById("stat-total").textContent =
        etudiantsUniques + nombreDemandes;

    document.getElementById("stat-linguistique").textContent =
        nombreDemandes;

    document.getElementById("stat-professionnelle").textContent =
        etudiantsUniques;

    document.getElementById("stat-annee").textContent =
        derniereInscription?.anneeAcademique || "Non définie";

    document.getElementById("count-linguistique").textContent =
        nombreDemandes;

    document.getElementById("count-professionnelle").textContent =
        etudiantsUniques;
}

// ==========================================
// GESTION DES FILTRES
// ==========================================

function remplirFiltres() {

    const programmes = categorieActive === "linguistique"
        ? PROGRAMMES_LINGUISTIQUES
        : PROGRAMMES_PROFESSIONNELS;

    const programmeSelectionne = filtreProgramme.value;

    filtreProgramme.innerHTML = `
        <option value="">Tous les programmes</option>

        ${programmes.map(programme => `
            <option value="${echapperHTML(programme)}">
                ${echapperHTML(programme)}
            </option>
        `).join("")}
    `;

    if (programmes.includes(programmeSelectionne)) {
        filtreProgramme.value = programmeSelectionne;
    }

    const donnees = categorieActive === "linguistique"
        ? toutesLesDemandesGroupes
        : toutesLesInscriptions;

    const annees = [
        ...new Set(
            donnees
                .map(item => item.anneeAcademique)
                .filter(Boolean)
        )
    ].sort((a, b) => b.localeCompare(a));

    const anneeSelectionnee = filtreAnnee.value;

    filtreAnnee.innerHTML = `
        <option value="">Toutes les années</option>

        ${annees.map(annee => `
            <option value="${echapperHTML(annee)}">
                ${echapperHTML(annee)}
            </option>
        `).join("")}
    `;

    if (annees.includes(anneeSelectionnee)) {
        filtreAnnee.value = anneeSelectionnee;
    }

    if (categorieActive === "linguistique") {

        labelRecherche.textContent = "Rechercher une demande de groupe";

        rechercheEtudiant.placeholder =
            "Encadreur, établissement, pays, e-mail...";

    } else {

        labelRecherche.textContent = "Rechercher un étudiant";

        rechercheEtudiant.placeholder =
            "Nom, prénom, e-mail ou téléphone...";
    }
}

// ==========================================
// FILTRER LES DEMANDES DE GROUPES
// ==========================================

function obtenirDemandesGroupesFiltrees() {

    const recherche = rechercheEtudiant.value.toLowerCase().trim();
    const programme = filtreProgramme.value;
    const annee = filtreAnnee.value;

    return toutesLesDemandesGroupes.filter(demande => {

        if (programme && demande.formation !== programme) {
            return false;
        }

        if (annee && demande.anneeAcademique !== annee) {
            return false;
        }

        const encadrant = demande.encadrant || {};

        const texteRecherche = [
            encadrant.nom,
            encadrant.prenom,
            encadrant.email,
            demande.etablissement,
            demande.paysOrigine,
            demande.formation,
            demande.statut
        ].join(" ").toLowerCase();

        return texteRecherche.includes(recherche);
    });
}

// ==========================================
// FILTRER LES ÉTUDIANTS PROFESSIONNELS
// ==========================================

function obtenirEtudiantsFiltres() {

    const recherche = rechercheEtudiant.value.toLowerCase().trim();
    const programme = filtreProgramme.value;
    const annee = filtreAnnee.value;

    const inscriptionsFiltrees = toutesLesInscriptions.filter(inscription => {

        const etudiant = inscription.etudiant;

        if (!etudiant) return false;

        if (!PROGRAMMES_PROFESSIONNELS.includes(inscription.programme)) {
            return false;
        }

        if (programme && inscription.programme !== programme) {
            return false;
        }

        if (annee && inscription.anneeAcademique !== annee) {
            return false;
        }

        const texteRecherche = [
            etudiant.nom,
            etudiant.prenom,
            etudiant.email,
            etudiant.telephone,
            etudiant.nationalite,
            etudiant.pays,
            inscription.programme,
            inscription.anneeAcademique
        ].join(" ").toLowerCase();

        return texteRecherche.includes(recherche);
    });

    const groupes = new Map();

    inscriptionsFiltrees.forEach(inscription => {

        const id = obtenirIdentifiantEtudiant(inscription);

        if (!id) return;

        const cle = String(id);

        if (!groupes.has(cle)) {
            groupes.set(cle, {
                etudiant: inscription.etudiant,
                inscriptionPrincipale: inscription,
                inscriptions: [inscription]
            });

        } else {
            groupes.get(cle).inscriptions.push(inscription);
        }
    });

    return Array.from(groupes.values()).sort((a, b) =>
        new Date(b.inscriptionPrincipale.createdAt || 0) -
        new Date(a.inscriptionPrincipale.createdAt || 0)
    );
}

// ==========================================
// OBTENIR LES RÉSULTATS ACTIFS
// ==========================================

function obtenirResultatsFiltres() {

    return categorieActive === "linguistique"
        ? obtenirDemandesGroupesFiltrees()
        : obtenirEtudiantsFiltres();
}

// ==========================================
// TABLEAU DES DEMANDES DE GROUPES
// ==========================================

function afficherEnteteGroupes() {

    tableauEntete.innerHTML = `
        <tr>
            <th>Encadreur</th>
            <th>Établissement</th>
            <th>Formation</th>
            <th>Effectif</th>
            <th>Période du séjour</th>
            <th>Année académique</th>
            <th>Statut</th>
            <th>Action</th>
        </tr>
    `;
}

function afficherLignesGroupes(demandes) {

    if (erreurDemandesGroupes) {
        afficherMessageTableau(
            "Impossible de charger les demandes de groupes. Vérifiez l'API des séjours de groupes."
        );
        return;
    }

    if (demandes.length === 0) {
        afficherMessageTableau(
            "Aucune demande de groupe ne correspond à votre recherche."
        );
        return;
    }

    tableauEtudiants.innerHTML = demandes.map(demande => {

        const encadrant = demande.encadrant || {};

        const nomEncadrant =
            `${encadrant.nom || ""} ${encadrant.prenom || ""}`.trim();

        const periode =
            `${formaterDate(demande.dateArrivee)} au ${formaterDate(demande.dateDepart)}`;

        const statut = demande.statut || "En attente";

        const id = obtenirIdentifiantGroupe(demande);

        return `
            <tr>

                <td class="student-name">
                    ${echapperHTML(nomEncadrant || "Non renseigné")}
                    <small>${echapperHTML(encadrant.email || "")}</small>
                </td>

                <td>
                    ${echapperHTML(demande.etablissement || "Non renseigné")}
                    <small>${echapperHTML(demande.paysOrigine || "")}</small>
                </td>

                <td class="programme-cell">
                    ${echapperHTML(demande.formation || "Non renseignée")}
                </td>

                <td>
                    <strong>${echapperHTML(demande.effectifEtudiants ?? 0)}</strong>
                    étudiant(s)
                </td>

                <td>
                    ${echapperHTML(periode)}
                    <small>${echapperHTML(demande.dureeSejourJours ?? "—")} jour(s)</small>
                </td>

                <td>
                    ${echapperHTML(demande.anneeAcademique || "Non renseignée")}
                </td>

                <td>
                    <span class="status ${obtenirStatutClasse(statut)}">
                        ${echapperHTML(statut)}
                    </span>
                </td>

                <td class="actions-cell">

                    <button
                        type="button"
                        class="action-button"
                        data-groupe-id="${echapperHTML(id)}">
                        Voir les détails
                    </button>

                    ${utilisateur.role === "admin" ? `
                        <button
                            type="button"
                            class="delete-button"
                            data-delete-groupe="${echapperHTML(id)}">
                            Supprimer
                        </button>
                    ` : ""}

                </td>

            </tr>
        `;
    }).join("");
}

// ==========================================
// TABLEAU DES ÉTUDIANTS PROFESSIONNELS
// ==========================================

function afficherEnteteProfessionnels() {

    tableauEntete.innerHTML = `
        <tr>
            <th>Étudiant</th>
            <th>Programme</th>
            <th>Année académique</th>
            <th>Nationalité</th>
            <th>Téléphone</th>
            <th>E-mail</th>
            <th>Statut</th>
            <th>Action</th>
        </tr>
    `;
}

function afficherLignesProfessionnels(groupes) {

    if (erreurInscriptions) {
        afficherMessageTableau(
            "Impossible de charger les inscriptions professionnelles."
        );
        return;
    }

    if (groupes.length === 0) {
        afficherMessageTableau(
            "Aucun étudiant ne correspond à votre recherche."
        );
        return;
    }

    tableauEtudiants.innerHTML = groupes.map(groupe => {

        const etudiant = groupe.etudiant;
        const inscription = groupe.inscriptionPrincipale;

        const nomComplet = obtenirNomComplet(etudiant);
        const statut = inscription.statut || "En attente";

        const id = obtenirIdentifiantEtudiant(inscription);

        return `
            <tr>

                <td class="student-name">
                    ${echapperHTML(nomComplet || "Nom non renseigné")}
                </td>

                <td class="programme-cell">
                    ${echapperHTML(inscription.programme)}
                </td>

                <td>
                    ${echapperHTML(inscription.anneeAcademique || "Non renseignée")}
                </td>

                <td>
                    ${echapperHTML(etudiant.nationalite || "Non renseignée")}
                </td>

                <td>
                    ${echapperHTML(etudiant.telephone || "Non renseigné")}
                </td>

                <td>
                    ${echapperHTML(etudiant.email || "Non renseigné")}
                </td>

                <td>
                    <span class="status ${obtenirStatutClasse(statut)}">
                        ${echapperHTML(statut)}
                    </span>
                </td>

                <td class="actions-cell">

                    <button
                        type="button"
                        class="action-button"
                        data-etudiant-id="${echapperHTML(id)}">
                        Voir le dossier
                    </button>

                    ${utilisateur.role === "admin" ? `
                        <button
                            type="button"
                            class="delete-button"
                            data-delete-etudiant="${echapperHTML(id)}">
                            Supprimer
                        </button>
                    ` : ""}

                </td>

            </tr>
        `;
    }).join("");
}

// ==========================================
// AFFICHER LE TABLEAU ET LA PAGINATION
// ==========================================

function afficherEtudiants() {

    const resultats = obtenirResultatsFiltres();
    const total = resultats.length;

    const nombrePages = Math.max(
        1,
        Math.ceil(total / ELEMENTS_PAR_PAGE)
    );

    if (pageCourante > nombrePages) {
        pageCourante = nombrePages;
    }

    const debut = (pageCourante - 1) * ELEMENTS_PAR_PAGE;

    const pageResultats = resultats.slice(
        debut,
        debut + ELEMENTS_PAR_PAGE
    );

    resultatsAffiches = pageResultats;

    if (categorieActive === "linguistique") {

        afficherEnteteGroupes();
        afficherLignesGroupes(pageResultats);

        nombreEtudiants.textContent =
            `${total} demande${total > 1 ? "s" : ""} de groupe`;

    } else {

        afficherEnteteProfessionnels();
        afficherLignesProfessionnels(pageResultats);

        nombreEtudiants.textContent =
            `${total} étudiant${total > 1 ? "s" : ""} trouvé${total > 1 ? "s" : ""}`;
    }

    paginationInfo.textContent = total === 0
        ? "0 résultat"
        : `Affichage de ${debut + 1} à ${Math.min(debut + ELEMENTS_PAR_PAGE, total)} sur ${total}`;

    pageActuelle.textContent =
        `${pageCourante} / ${nombrePages}`;

    boutonPrecedent.disabled = pageCourante <= 1;
    boutonSuivant.disabled = pageCourante >= nombrePages;
}

// ==========================================
// CHANGEMENT DE CATÉGORIE
// ==========================================

document.querySelectorAll(".tab-button").forEach(bouton => {

    bouton.addEventListener("click", () => {

        categorieActive = bouton.dataset.category;
        pageCourante = 1;

        document.querySelectorAll(".tab-button").forEach(tab => {

            const actif = tab === bouton;

            tab.classList.toggle("active", actif);
            tab.setAttribute("aria-selected", String(actif));
        });

        rechercheEtudiant.value = "";
        filtreProgramme.value = "";
        filtreAnnee.value = "";

        remplirFiltres();
        afficherEtudiants();
    });
});

// ==========================================
// RECHERCHE ET FILTRES
// ==========================================

rechercheEtudiant.addEventListener("input", () => {
    pageCourante = 1;
    afficherEtudiants();
});

filtreProgramme.addEventListener("change", () => {
    pageCourante = 1;
    afficherEtudiants();
});

filtreAnnee.addEventListener("change", () => {
    pageCourante = 1;
    afficherEtudiants();
});

boutonReset.addEventListener("click", () => {

    rechercheEtudiant.value = "";
    filtreProgramme.value = "";
    filtreAnnee.value = "";

    pageCourante = 1;

    afficherEtudiants();
});

// ==========================================
// PAGINATION
// ==========================================

boutonPrecedent.addEventListener("click", () => {

    if (pageCourante > 1) {
        pageCourante--;
        afficherEtudiants();
    }
});

boutonSuivant.addEventListener("click", () => {

    const total = obtenirResultatsFiltres().length;

    const nombrePages = Math.max(
        1,
        Math.ceil(total / ELEMENTS_PAR_PAGE)
    );

    if (pageCourante < nombrePages) {
        pageCourante++;
        afficherEtudiants();
    }
});

// ==========================================
// DÉTAILS D'UN DOSSIER
// ==========================================

function champDetail(titre, valeur) {
    return `
        <div class="detail-item">
            <span>${echapperHTML(titre)}</span>
            <strong>${echapperHTML(valeur || "Non renseigné")}</strong>
        </div>
    `;
}

// ==========================================
// DÉTAILS D'UNE DEMANDE DE GROUPE
// ==========================================

function voirDemandeGroupe(id) {

    const demande = toutesLesDemandesGroupes.find(item =>
        String(obtenirIdentifiantGroupe(item)) === String(id)
    );

    if (!demande) {
        alert("Demande de groupe introuvable.");
        return;
    }

    const encadrant = demande.encadrant || {};

    titreModal.textContent = "Détails de la demande de groupe";

    detailsEtudiant.innerHTML = `

        <section class="details-section">

            <h3>Informations sur l'encadreur</h3>

            <div class="details-grille">
                ${champDetail("Nom", encadrant.nom)}
                ${champDetail("Prénom", encadrant.prenom)}
                ${champDetail("Adresse e-mail", encadrant.email)}
            </div>

        </section>

        <section class="details-section">

            <h3>Informations sur l'établissement</h3>

            <div class="details-grille">
                ${champDetail("Établissement", demande.etablissement)}
                ${champDetail("Pays d'origine", demande.paysOrigine)}
            </div>

        </section>

        <section class="details-section">

            <h3>Informations sur la formation</h3>

            <div class="details-grille">
                ${champDetail("Formation demandée", demande.formation)}
                ${champDetail("Nombre total d'étudiants", demande.effectifEtudiants)}
                ${champDetail("Année académique", demande.anneeAcademique)}
            </div>

        </section>

        <section class="details-section">

            <h3>Organisation du séjour</h3>

            <div class="details-grille">
                ${champDetail("Date d'arrivée", formaterDate(demande.dateArrivee))}
                ${champDetail("Date de départ", formaterDate(demande.dateDepart))}
                ${champDetail("Durée du séjour", demande.dureeSejourJours ? `${demande.dureeSejourJours} jour(s)` : "")}
                ${champDetail("Hébergement", demande.hebergement)}
                ${champDetail("Détails de l'hébergement", demande.detailsHebergement)}
            </div>

        </section>

        <section class="details-section">

            <h3>Gestion de la demande</h3>

            <div class="details-grille">
                ${champDetail("Statut actuel", demande.statut || "En attente")}
                ${champDetail("Date de soumission", formaterDate(demande.createdAt))}
            </div>

            <div class="gestion-statut-groupe">

                <label for="statut-demande-groupe">
                    Modifier le statut de la demande
                </label>

                <select id="statut-demande-groupe">

                    <option value="En attente"
                        ${demande.statut === "En attente" || !demande.statut ? "selected" : ""}>
                        En attente
                    </option>

                    <option value="Validée"
                        ${demande.statut === "Validée" ? "selected" : ""}>
                        Validée
                    </option>

                    <option value="Rejetée"
                        ${demande.statut === "Rejetée" ? "selected" : ""}>
                        Rejetée
                    </option>

                </select>

                <button
                    type="button"
                    class="action-button"
                    id="enregistrer-statut-groupe"
                    data-groupe-id="${echapperHTML(id)}">

                    Enregistrer le statut

                </button>

            </div>

        </section>
    `;

    modalEtudiant.classList.add("active");
}

// ==========================================
// DÉTAILS D'UN ÉTUDIANT PROFESSIONNEL
// ==========================================

function voirEtudiant(id) {

    const inscriptionsEtudiant = toutesLesInscriptions.filter(inscription =>
        String(obtenirIdentifiantEtudiant(inscription)) === String(id)
    );

    if (inscriptionsEtudiant.length === 0) {
        alert("Dossier étudiant introuvable.");
        return;
    }

    const etudiant = inscriptionsEtudiant[0].etudiant;

    const historique = [...inscriptionsEtudiant].sort((a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    );

    titreModal.textContent = "Informations de l'étudiant";

    detailsEtudiant.innerHTML = `

        <section class="details-section">

            <h3>Informations personnelles</h3>

            <div class="details-grille">
                ${champDetail("Nom", etudiant.nom)}
                ${champDetail("Prénom", etudiant.prenom)}
                ${champDetail("Date de naissance", formaterDate(etudiant.dateNaissance))}
                ${champDetail("Lieu de naissance", etudiant.lieuNaissance)}
                ${champDetail("Nationalité", etudiant.nationalite)}
                ${champDetail("Sexe", etudiant.sexe)}
            </div>

        </section>

        <section class="details-section">

            <h3>Coordonnées</h3>

            <div class="details-grille">
                ${champDetail("Adresse e-mail", etudiant.email)}
                ${champDetail("Téléphone", etudiant.telephone)}
                ${champDetail("Pays", etudiant.pays)}
            </div>

        </section>

        <section class="details-section">

            <h3>Parcours scolaire</h3>

            <div class="details-grille">
                ${champDetail("Niveau d'études", etudiant.niveauEtudes)}
                ${champDetail("Dernier établissement", etudiant.dernierEtablissement)}
                ${champDetail("Dernier diplôme", etudiant.dernierDiplome)}
                ${champDetail("Année d'obtention", etudiant.anneeDiplome)}
            </div>

        </section>

        <section class="details-section">

            <h3>Historique des inscriptions</h3>

            ${historique.map(inscription => `

                <div class="inscription-historique">

                    <strong>${echapperHTML(inscription.programme)}</strong>

                    <p>
                        Année académique :
                        ${echapperHTML(inscription.anneeAcademique || "Non renseignée")}
                    </p>

                    <p>
                        Statut :
                        ${echapperHTML(inscription.statut || "En attente")}
                    </p>

                    <p>
                        Date d'inscription :
                        ${formaterDate(inscription.createdAt)}
                    </p>

                </div>

            `).join("")}

        </section>
    `;

    modalEtudiant.classList.add("active");
}

// ==========================================
// SUPPRESSION DES DOSSIERS
// ADMINISTRATEUR UNIQUEMENT
// ==========================================

async function supprimerDemandeGroupe(id) {

    if (utilisateur.role !== "admin") {
        alert("Vous n'avez pas l'autorisation de supprimer cette demande.");
        return;
    }

    const demande = toutesLesDemandesGroupes.find(item =>
        String(obtenirIdentifiantGroupe(item)) === String(id)
    );

    if (!demande) {
        alert("Demande de groupe introuvable.");
        return;
    }

    const confirmation = confirm(
        `Êtes-vous sûr de vouloir supprimer la demande de ${demande.etablissement || "cet établissement"} ?\n\nAttention : cette action est irréversible.`
    );

    if (!confirmation) return;

    try {

        await requeteAPI(
            `${API_SEJOURS_GROUPES}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        fermerModal();

        alert("La demande de groupe a été supprimée avec succès.");

        await chargerEtudiants();

    } catch (erreur) {

        console.error("Erreur de suppression de la demande :", erreur);

        alert(
            erreur.message || "Impossible de supprimer cette demande."
        );
    }
}

async function supprimerDossierEtudiant(id) {

    if (utilisateur.role !== "admin") {
        alert("Vous n'avez pas l'autorisation de supprimer ce dossier.");
        return;
    }

    const groupe = obtenirEtudiantsProfessionnels().find(item =>
        String(obtenirIdentifiantEtudiant(item.inscriptionPrincipale)) === String(id)
    );

    if (!groupe) {
        alert("Dossier étudiant introuvable.");
        return;
    }

    const nom = obtenirNomComplet(groupe.etudiant) || "cet étudiant";

    // CONFIRMATION AVANT LA SUPPRESSION
    const confirmation = confirm(
        `Êtes-vous sûr de vouloir supprimer cet étudiant : ${nom} ?\n\nAttention : cette action est irréversible.\n\nCliquez sur OK pour confirmer ou sur Annuler pour conserver le dossier.`
    );

    // Si l'administrateur annule, aucune suppression n'est effectuée
    if (!confirmation) {
        return;
    }

    try {

        await requeteAPI(
            `${API_ETUDIANTS}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        fermerModal();

        alert("Le dossier de l'étudiant a été supprimé avec succès.");

        await chargerEtudiants();

    } catch (erreur) {

        console.error("Erreur de suppression de l'étudiant :", erreur);

        alert(
            erreur.message || "Impossible de supprimer ce dossier."
        );
    }
}

// ==========================================
// CLICS SUR LES BOUTONS DU TABLEAU
// ==========================================

tableauEtudiants.addEventListener("click", event => {

    const boutonSupprimerGroupe =
        event.target.closest("[data-delete-groupe]");

    const boutonSupprimerEtudiant =
        event.target.closest("[data-delete-etudiant]");

    const boutonGroupe =
        event.target.closest("[data-groupe-id]");

    const boutonEtudiant =
        event.target.closest("[data-etudiant-id]");

    // Suppression d'une demande de groupe
    if (boutonSupprimerGroupe) {

        supprimerDemandeGroupe(
            boutonSupprimerGroupe.dataset.deleteGroupe
        );

        return;
    }

    // Suppression d'un dossier étudiant
    if (boutonSupprimerEtudiant) {

        supprimerDossierEtudiant(
            boutonSupprimerEtudiant.dataset.deleteEtudiant
        );

        return;
    }

    // Consultation d'une demande de groupe
    if (boutonGroupe) {

        voirDemandeGroupe(
            boutonGroupe.dataset.groupeId
        );

        return;
    }

    // Consultation d'un dossier étudiant
    if (boutonEtudiant) {

        voirEtudiant(
            boutonEtudiant.dataset.etudiantId
        );
    }
});

// ==========================================
// MODIFIER LE STATUT D'UNE DEMANDE
// ==========================================

detailsEtudiant.addEventListener("click", async event => {

    const bouton = event.target.closest("#enregistrer-statut-groupe");

    if (!bouton) return;

    const id = bouton.dataset.groupeId;

    const selectStatut = document.getElementById("statut-demande-groupe");

    const nouveauStatut = selectStatut.value;

    const statutsAutorises = [
        "En attente",
        "Validée",
        "Rejetée"
    ];

    if (!statutsAutorises.includes(nouveauStatut)) {
        alert("Statut invalide.");
        return;
    }

    const ancienTexte = bouton.textContent;

    bouton.disabled = true;
    bouton.textContent = "Enregistrement...";

    try {

        await requeteAPI(
            `${API_SEJOURS_GROUPES}/${encodeURIComponent(id)}/statut`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    statut: nouveauStatut
                })
            }
        );

        const demande = toutesLesDemandesGroupes.find(item =>
            String(obtenirIdentifiantGroupe(item)) === String(id)
        );

        if (demande) {
            demande.statut = nouveauStatut;
        }

        afficherStatistiques();
        afficherEtudiants();
        voirDemandeGroupe(id);

        alert("Le statut de la demande a été mis à jour.");

    } catch (erreur) {

        console.error("Erreur de modification du statut :", erreur);

        alert(
            erreur.message || "Impossible de modifier le statut."
        );

        bouton.disabled = false;
        bouton.textContent = ancienTexte;
    }
});

// ==========================================
// FERMETURE DE LA MODALE
// ==========================================

function fermerModal() {
    modalEtudiant.classList.remove("active");
}

document.getElementById("fermer-modal")
    .addEventListener("click", fermerModal);

document.getElementById("bouton-fermer-modal")
    .addEventListener("click", fermerModal);

modalEtudiant.addEventListener("click", event => {

    if (event.target === modalEtudiant) {
        fermerModal();
    }
});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        fermerModal();
    }
});

// ==========================================
// EXPORT CSV
// ==========================================

boutonExport.addEventListener("click", () => {

    const resultats = obtenirResultatsFiltres();

    if (resultats.length === 0) {
        alert("Aucun dossier à exporter.");
        return;
    }

    let lignes = [];

    if (categorieActive === "linguistique") {

        lignes.push([
            "Nom encadreur",
            "Prénom encadreur",
            "E-mail",
            "Établissement",
            "Pays d'origine",
            "Formation",
            "Effectif",
            "Date arrivée",
            "Date départ",
            "Durée du séjour",
            "Hébergement",
            "Année académique",
            "Statut"
        ]);

        resultats.forEach(demande => {

            const encadrant = demande.encadrant || {};

            lignes.push([
                encadrant.nom,
                encadrant.prenom,
                encadrant.email,
                demande.etablissement,
                demande.paysOrigine,
                demande.formation,
                demande.effectifEtudiants,
                formaterDate(demande.dateArrivee),
                formaterDate(demande.dateDepart),
                demande.dureeSejourJours,
                demande.hebergement,
                demande.anneeAcademique,
                demande.statut
            ]);
        });

    } else {

        lignes.push([
            "Nom",
            "Prénom",
            "Date de naissance",
            "Nationalité",
            "Téléphone",
            "E-mail",
            "Programme",
            "Année académique",
            "Statut"
        ]);

        resultats.forEach(groupe => {

            const etudiant = groupe.etudiant;
            const inscription = groupe.inscriptionPrincipale;

            lignes.push([
                etudiant.nom,
                etudiant.prenom,
                formaterDate(etudiant.dateNaissance),
                etudiant.nationalite,
                etudiant.telephone,
                etudiant.email,
                inscription.programme,
                inscription.anneeAcademique,
                inscription.statut
            ]);
        });
    }

    const contenu = "\uFEFF" + lignes
        .map(ligne => ligne.map(protegerValeurCSV).join(";"))
        .join("\r\n");

    const fichier = new Blob([contenu], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement("a");

    lien.href = url;

    lien.download =
        `${categorieActive}-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(lien);
    lien.click();
    lien.remove();

    URL.revokeObjectURL(url);
});

// ==========================================
// IMPRESSION / PDF
// ==========================================

boutonImprimer.addEventListener("click", () => {

    const resultats = obtenirResultatsFiltres();

    if (resultats.length === 0) {
        alert("Aucun dossier à imprimer.");
        return;
    }

    window.print();
});

// ==========================================
// ACTUALISER
// ==========================================

boutonActualiser.addEventListener("click", chargerEtudiants);

// ==========================================
// DÉCONNEXION
// ==========================================

boutonDeconnexion.addEventListener("click", () => {

    if (confirm("Voulez-vous vraiment vous déconnecter ?")) {

        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");

        window.location.href = "connexion.html";
    }
});

// ==========================================
// INITIALISATION
// ==========================================

remplirFiltres();
chargerEtudiants();

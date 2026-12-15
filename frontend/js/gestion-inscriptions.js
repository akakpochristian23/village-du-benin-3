
document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // 1. VÉRIFICATION DE LA SESSION
    // =========================================

    const token = localStorage.getItem("token");
    const utilisateurJSON = localStorage.getItem("utilisateur");

    if (!token || !utilisateurJSON) {
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    let utilisateur;

    try {
        utilisateur = JSON.parse(utilisateurJSON);
    } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    if (!["admin", "agent"].includes(utilisateur.role)) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    // =========================================
    // 2. RÉCUPÉRATION DES ÉLÉMENTS HTML
    // =========================================

    const tableau = document.getElementById("inscriptions-table");
    const recherche = document.getElementById("recherche-inscription");
    const filtreStatut = document.getElementById("filtre-statut");
    const nombreInscriptions = document.getElementById("nombre-inscriptions");

    const tableauSejours = document.getElementById("sejours-table");
    const rechercheSejour = document.getElementById("recherche-sejour");
    const filtreStatutSejour = document.getElementById("filtre-statut-sejour");
    const nombreSejours = document.getElementById("nombre-sejours");

    const boutonActualiser = document.getElementById("refresh-button");
    const boutonDeconnexion = document.getElementById("logout-button");

    const nomAdmin = document.getElementById("admin-name");
    const roleAdmin = document.getElementById("admin-role");
    const avatarAdmin = document.querySelector(".admin-avatar");

    const annee = document.getElementById("current-year");

    const API_URL = "http://localhost:5000";

    // =========================================
    // 3. INFORMATIONS DE L'UTILISATEUR
    // =========================================

    if (nomAdmin) nomAdmin.textContent = utilisateur.nom || "Utilisateur";

    if (roleAdmin) {
        roleAdmin.textContent =
            utilisateur.role === "admin" ? "Administrateur" : "Agent";
    }

    if (avatarAdmin) {
        avatarAdmin.textContent =
            (utilisateur.nom || "U").charAt(0).toUpperCase();
    }

    if (annee) {
        annee.textContent = new Date().getFullYear();
    }

    // =========================================
    // 4. STOCKAGE DES DOSSIERS
    // =========================================

    let toutesLesInscriptions = [];
    let toutesLesDemandesSejours = [];

    // =========================================
    // 5. FONCTIONS UTILITAIRES
    // =========================================

    function formaterDate(date) {
        if (!date) return "Non renseignée";

        const valeur = new Date(date);

        if (Number.isNaN(valeur.getTime())) {
            return "Non renseignée";
        }

        return valeur.toLocaleDateString("fr-FR");
    }

    function obtenirClasseStatut(statut) {
        if (statut === "Validée") return "validee";
        if (statut === "Rejetée") return "rejetee";
        return "attente";
    }

    async function requeteAPI(url, options = {}) {
        const response = await fetch(`${API_URL}${url}`, {
            ...options,
            headers: {
                "Authorization": `Bearer ${token}`,
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Une erreur est survenue.");
        }

        return data;
    }

    function afficherMessageTableau(element, message, colonnes) {
        if (!element) return;

        element.innerHTML = "";

        const ligne = document.createElement("tr");
        const cellule = document.createElement("td");

        cellule.colSpan = colonnes;
        cellule.textContent = message;

        ligne.appendChild(cellule);
        element.appendChild(ligne);
    }

    function creerCellule(texte) {
        const cellule = document.createElement("td");
        cellule.textContent = texte || "Non renseigné";
        return cellule;
    }

    function creerBadgeStatut(statut) {
        const badge = document.createElement("span");

        badge.className = `statut-badge ${obtenirClasseStatut(statut)}`;
        badge.textContent = statut || "En attente";

        return badge;
    }

    // =========================================
    // 6. CRÉATION DE LA FENÊTRE DE CONSULTATION
    // =========================================

    const modal = document.createElement("div");
    modal.className = "modal-dossier";
    modal.setAttribute("aria-hidden", "true");

    const contenuModal = document.createElement("div");
    contenuModal.className = "modal-contenu";

    const enteteModal = document.createElement("div");
    enteteModal.className = "modal-entete";

    const titreModal = document.createElement("h2");
    titreModal.textContent = "Détails du dossier";

    const boutonFermer = document.createElement("button");
    boutonFermer.className = "modal-fermer";
    boutonFermer.textContent = "×";
    boutonFermer.type = "button";
    boutonFermer.setAttribute("aria-label", "Fermer");

    const corpsModal = document.createElement("div");
    corpsModal.className = "modal-corps";

    const actionsModal = document.createElement("div");
    actionsModal.className = "modal-actions";

    enteteModal.append(titreModal, boutonFermer);
    contenuModal.append(enteteModal, corpsModal, actionsModal);
    modal.appendChild(contenuModal);
    document.body.appendChild(modal);

    function fermerModal() {
        modal.classList.remove("active");
        modal.setAttribute("aria-hidden", "true");
    }

    boutonFermer.addEventListener("click", fermerModal);

    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            fermerModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") fermerModal();
    });

    function ajouterDetail(titre, valeur) {
        const ligne = document.createElement("div");
        ligne.className = "detail-ligne";

        const libelle = document.createElement("strong");
        libelle.textContent = titre;

        const texte = document.createElement("span");
        texte.textContent =
            valeur !== undefined && valeur !== null && valeur !== ""
                ? String(valeur)
                : "Non renseigné";

        ligne.append(libelle, texte);
        corpsModal.appendChild(ligne);
    }

    function ajouterTitreSection(titre) {
        const sousTitre = document.createElement("h3");
        sousTitre.className = "detail-section-titre";
        sousTitre.textContent = titre;

        corpsModal.appendChild(sousTitre);
    }

    // =========================================
    // 7. MODIFICATION DU STATUT
    // =========================================

    async function modifierStatut(type, dossier, nouveauStatut) {

        const nomDossier =
            type === "inscription"
                ? "cette inscription"
                : "cette demande de séjour";

        if (!confirm(`Voulez-vous vraiment ${nouveauStatut.toLowerCase()} ${nomDossier} ?`)) {
            return;
        }

        try {

            const route =
                type === "inscription"
                    ? "/api/inscriptions"
                    : "/api/sejours-groupes";

            await requeteAPI(
                `${route}/${encodeURIComponent(dossier._id)}/statut`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        statut: nouveauStatut
                    })
                }
            );

            alert(`${nomDossier.charAt(0).toUpperCase() + nomDossier.slice(1)} a été mise à jour avec succès.`);

            fermerModal();
            await chargerToutesLesDonnees();

        } catch (error) {

            console.error("Erreur de modification :", error);
            alert(error.message);
        }
    }

    // =========================================
// SUPPRIMER UN DOSSIER
// =========================================

async function supprimerDossier(type, dossier) {

    const nomDossier = type === "inscription"
        ? "cette inscription professionnelle"
        : "cette demande de séjour";

    const confirmation = confirm(
        `Attention ! Voulez-vous vraiment supprimer ${nomDossier} ? Cette action est irréversible.`
    );

    if (!confirmation) return;

    try {
        const route = type === "inscription"
            ? "/api/inscriptions"
            : "/api/sejours-groupes";

        await requeteAPI(
            `${route}/${encodeURIComponent(dossier._id)}`,
            {
                method: "DELETE"
            }
        );

        alert("Le dossier a été supprimé avec succès.");

        fermerModal();
        await chargerToutesLesDonnees();

    } catch (error) {
        console.error("Erreur de suppression :", error);
        alert(error.message);
    }
}

    function ajouterActionsStatut(type, dossier) {

        const statutActuel = dossier.statut || "En attente";

        const boutonValider = document.createElement("button");
        boutonValider.type = "button";
        boutonValider.className = "bouton-valider";
        boutonValider.textContent = "Valider le dossier";
        boutonValider.disabled = statutActuel === "Validée";

        boutonValider.addEventListener("click", () => {
            modifierStatut(type, dossier, "Validée");
        });

        const boutonRejeter = document.createElement("button");
        boutonRejeter.type = "button";
        boutonRejeter.className = "bouton-rejeter";
        boutonRejeter.textContent = "Rejeter le dossier";
        boutonRejeter.disabled = statutActuel === "Rejetée";

        boutonRejeter.addEventListener("click", () => {
            modifierStatut(type, dossier, "Rejetée");
        });

        actionsModal.append(boutonValider, boutonRejeter);
    }

    // =========================================
    // 8. CONSULTATION D'UNE INSCRIPTION
    // =========================================

    function voirInscription(inscription) {

        const etudiant = inscription.etudiant || {};

        titreModal.textContent = "Dossier d'inscription professionnelle";
        corpsModal.innerHTML = "";
        actionsModal.innerHTML = "";

        ajouterTitreSection("Informations de l'étudiant");

        ajouterDetail("Nom", etudiant.nom);
        ajouterDetail("Prénom", etudiant.prenom);
        ajouterDetail("Date de naissance", formaterDate(etudiant.dateNaissance));
        ajouterDetail("Lieu de naissance", etudiant.lieuNaissance);
        ajouterDetail("Nationalité", etudiant.nationalite);
        ajouterDetail("Sexe", etudiant.sexe);

        ajouterTitreSection("Coordonnées");

        ajouterDetail("Email", etudiant.email);
        ajouterDetail("Téléphone", etudiant.telephone);
        ajouterDetail("Pays", etudiant.pays);

        ajouterTitreSection("Informations académiques");

        ajouterDetail("Niveau d'études", etudiant.niveauEtudes);
        ajouterDetail("Dernier établissement", etudiant.dernierEtablissement);
        ajouterDetail("Dernier diplôme", etudiant.dernierDiplome);
        ajouterDetail("Année du diplôme", etudiant.anneeDiplome);

        ajouterTitreSection("Informations de l'inscription");

        ajouterDetail("Programme", inscription.programme);
        ajouterDetail("Année académique", inscription.anneeAcademique);
        ajouterDetail("Date de demande", formaterDate(inscription.createdAt));
        ajouterDetail("Statut", inscription.statut || "En attente");

        ajouterActionsStatut("inscription", inscription);

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");
    }

    // =========================================
    // 9. CONSULTATION D'UNE DEMANDE DE SÉJOUR
    // =========================================

    function voirSejour(demande) {

        const encadrant = demande.encadrant || {};

        titreModal.textContent = "Détails de la demande de séjour";
        corpsModal.innerHTML = "";
        actionsModal.innerHTML = "";

        ajouterTitreSection("Informations sur l'encadreur");

        ajouterDetail("Nom", encadrant.nom);
        ajouterDetail("Prénom", encadrant.prenom);

        ajouterTitreSection("Informations du séjour");

        ajouterDetail("Programme", demande.formation);
        ajouterDetail("Pays d'origine", demande.paysOrigine);
        ajouterDetail("Effectif des étudiants", demande.effectifEtudiants);

        ajouterDetail("Date d'arrivée", formaterDate(demande.dateArrivee));
        ajouterDetail("Date de départ", formaterDate(demande.dateDepart));
        ajouterDetail("Durée du séjour", demande.dureeSejourJours ? `${demande.dureeSejourJours} jours` : "Non renseignée");

        ajouterTitreSection("Hébergement");

        ajouterDetail("Type d'hébergement", demande.hebergement);
        ajouterDetail("Détails de l'hébergement", demande.detailsHebergement);

        ajouterTitreSection("Suivi de la demande");

        ajouterDetail("Année académique", demande.anneeAcademique);
        ajouterDetail("Date de soumission", formaterDate(demande.createdAt));
        ajouterDetail("Statut", demande.statut || "En attente");

        ajouterActionsStatut("sejour", demande);

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");
    }

    // =========================================
    // 10. CHARGEMENT DES INSCRIPTIONS
    // =========================================

    async function chargerInscriptions() {

        afficherMessageTableau(tableau, "Chargement des inscriptions...", 6);

        try {

            const data = await requeteAPI("/api/inscriptions");

            toutesLesInscriptions = data.inscriptions || [];

            afficherInscriptions();

        } catch (error) {

            console.error("Erreur inscriptions :", error);

            afficherMessageTableau(tableau, error.message, 6);

            if (nombreInscriptions) {
                nombreInscriptions.textContent = "Impossible de charger les inscriptions.";
            }
        }
    }

    // =========================================
    // 11. AFFICHAGE DES INSCRIPTIONS
    // =========================================

    function afficherInscriptions() {

        if (!tableau) return;

        const texteRecherche = recherche
            ? recherche.value.trim().toLowerCase()
            : "";

        const statutRecherche = filtreStatut
            ? filtreStatut.value
            : "";

        const inscriptionsFiltrees = toutesLesInscriptions.filter(inscription => {

            const etudiant = inscription.etudiant || {};

            const nomComplet =
                `${etudiant.prenom || ""} ${etudiant.nom || ""}`.toLowerCase();

            const correspondRecherche =
                nomComplet.includes(texteRecherche) ||
                (inscription.programme || "").toLowerCase().includes(texteRecherche) ||
                (etudiant.email || "").toLowerCase().includes(texteRecherche);

            const correspondStatut =
                !statutRecherche || inscription.statut === statutRecherche;

            return correspondRecherche && correspondStatut;
        });

        tableau.innerHTML = "";

        if (inscriptionsFiltrees.length === 0) {

            afficherMessageTableau(tableau, "Aucune inscription correspondante.", 6);

            if (nombreInscriptions) {
                nombreInscriptions.textContent = "0 dossier affiché.";
            }

            return;
        }

        inscriptionsFiltrees.forEach(inscription => {

            const etudiant = inscription.etudiant || {};

            const nomComplet =
                `${etudiant.prenom || ""} ${etudiant.nom || ""}`.trim()
                || "Étudiant inconnu";

            const ligne = document.createElement("tr");

            const celluleEtudiant = creerCellule(nomComplet);
            const celluleProgramme = creerCellule(inscription.programme);
            const celluleAnnee = creerCellule(inscription.anneeAcademique);
            const celluleDate = creerCellule(formaterDate(inscription.createdAt));

            const celluleStatut = document.createElement("td");
            celluleStatut.appendChild(
                creerBadgeStatut(inscription.statut || "En attente")
            );

            const celluleAction = document.createElement("td");

            const boutonVoir = document.createElement("button");
            boutonVoir.type = "button";
            boutonVoir.className = "action-button";
            boutonVoir.textContent = "Voir le dossier";

            boutonVoir.addEventListener("click", () => {
                voirInscription(inscription);
            });

           celluleAction.appendChild(boutonVoir);

        if (utilisateur.role === "admin") {
            const boutonSupprimer = document.createElement("button");
            boutonSupprimer.type = "button";
            boutonSupprimer.className = "bouton-rejeter";
            boutonSupprimer.textContent = "Supprimer";

            boutonSupprimer.addEventListener("click", () => {
            supprimerDossier("inscription", inscription);
            });

        celluleAction.appendChild(boutonSupprimer);
        }

            ligne.append(
                    celluleEtudiant,
                    celluleProgramme,
                    celluleAnnee,
                    celluleDate,
                    celluleStatut,
                    celluleAction
                );

            tableau.appendChild(ligne);
        });

        if (nombreInscriptions) {
            nombreInscriptions.textContent =
                `${inscriptionsFiltrees.length} dossier(s) affiché(s) sur ${toutesLesInscriptions.length}.`;
        }
    }

    // =========================================
    // 12. CHARGEMENT DES DEMANDES DE SÉJOUR
    // =========================================

    async function chargerSejours() {

        afficherMessageTableau(tableauSejours, "Chargement des demandes de séjours...", 7);

        try {

            const data = await requeteAPI("/api/sejours-groupes");

            toutesLesDemandesSejours = data.demandes || [];

            afficherSejours();

        } catch (error) {

            console.error("Erreur séjours :", error);

            afficherMessageTableau(tableauSejours, error.message, 7);

            if (nombreSejours) {
                nombreSejours.textContent = "Impossible de charger les demandes.";
            }
        }
    }

    // =========================================
    // 13. AFFICHAGE DES DEMANDES DE SÉJOUR
    // =========================================

    function afficherSejours() {

        if (!tableauSejours) return;

        const texteRecherche = rechercheSejour
            ? rechercheSejour.value.trim().toLowerCase()
            : "";

        const statutRecherche = filtreStatutSejour
            ? filtreStatutSejour.value
            : "";

        const demandesFiltrees = toutesLesDemandesSejours.filter(demande => {

            const encadrant = demande.encadrant || {};

            const nomComplet =
                `${encadrant.prenom || ""} ${encadrant.nom || ""}`.toLowerCase();

            const correspondRecherche =
                nomComplet.includes(texteRecherche) ||
                (demande.formation || "").toLowerCase().includes(texteRecherche) ||
                (demande.paysOrigine || "").toLowerCase().includes(texteRecherche);

            const correspondStatut =
                !statutRecherche || demande.statut === statutRecherche;

            return correspondRecherche && correspondStatut;
        });

        tableauSejours.innerHTML = "";

        if (demandesFiltrees.length === 0) {

            afficherMessageTableau(
                tableauSejours,
                "Aucune demande de séjour correspondante.",
                7
            );

            if (nombreSejours) {
                nombreSejours.textContent = "0 demande affichée.";
            }

            return;
        }

        demandesFiltrees.forEach(demande => {

            const encadrant = demande.encadrant || {};

            const nomComplet =
                `${encadrant.prenom || ""} ${encadrant.nom || ""}`.trim()
                || "Encadreur inconnu";

            const dates =
                `${formaterDate(demande.dateArrivee)} au ${formaterDate(demande.dateDepart)}`;

            const ligne = document.createElement("tr");

            const celluleEncadrant = creerCellule(nomComplet);
            const celluleProgramme = creerCellule(demande.formation);
            const cellulePays = creerCellule(demande.paysOrigine);
            const celluleEffectif = creerCellule(demande.effectifEtudiants);
            const celluleDates = creerCellule(dates);

            const celluleStatut = document.createElement("td");
            celluleStatut.appendChild(
                creerBadgeStatut(demande.statut || "En attente")
            );

            const celluleAction = document.createElement("td");

            const boutonVoir = document.createElement("button");
            boutonVoir.type = "button";
            boutonVoir.className = "action-button";
            boutonVoir.textContent = "Voir le dossier";

            boutonVoir.addEventListener("click", () => {
                voirSejour(demande);
            });

            celluleAction.appendChild(boutonVoir);

        if (utilisateur.role === "admin") {
            const boutonSupprimer = document.createElement("button");
            boutonSupprimer.type = "button";
            boutonSupprimer.className = "bouton-rejeter";
            boutonSupprimer.textContent = "Supprimer";

            boutonSupprimer.addEventListener("click", () => {
            supprimerDossier("sejour", demande);
            });

    celluleAction.appendChild(boutonSupprimer);
}

            ligne.append(
                celluleEncadrant,
                celluleProgramme,
                cellulePays,
                celluleEffectif,
                celluleDates,
                celluleStatut,
                celluleAction
            );

            tableauSejours.appendChild(ligne);
        });

        if (nombreSejours) {
            nombreSejours.textContent =
                `${demandesFiltrees.length} demande(s) affichée(s) sur ${toutesLesDemandesSejours.length}.`;
        }
    }

    // =========================================
    // 14. ACTUALISATION DES DEUX TABLEAUX
    // =========================================

    async function chargerToutesLesDonnees() {
        await Promise.all([
            chargerInscriptions(),
            chargerSejours()
        ]);
    }

    // =========================================
    // 15. RECHERCHE ET FILTRAGE
    // =========================================

    if (recherche) {
        recherche.addEventListener("input", afficherInscriptions);
    }

    if (filtreStatut) {
        filtreStatut.addEventListener("change", afficherInscriptions);
    }

    if (rechercheSejour) {
        rechercheSejour.addEventListener("input", afficherSejours);
    }

    if (filtreStatutSejour) {
        filtreStatutSejour.addEventListener("change", afficherSejours);
    }

    if (boutonActualiser) {
        boutonActualiser.addEventListener("click", chargerToutesLesDonnees);
    }

    // =========================================
    // 16. DÉCONNEXION
    // =========================================

    if (boutonDeconnexion) {
        boutonDeconnexion.addEventListener("click", () => {

            localStorage.removeItem("token");
            localStorage.removeItem("utilisateur");

            window.location.href = "/frontend/html/connexion.html";
        });
    }

    // =========================================
    // 17. DÉMARRAGE
    // =========================================

    chargerToutesLesDonnees();

});

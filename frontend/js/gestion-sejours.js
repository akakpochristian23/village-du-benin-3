
document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // 1. CONFIGURATION
    // =========================================

    const API_URL = "http://localhost:5000/api/sejours-groupes";
    const token = localStorage.getItem("token");

    let utilisateur = null;

    try {
        utilisateur = JSON.parse(
            localStorage.getItem("utilisateur") || "null"
        );
    } catch (error) {
        console.error("Erreur de lecture de la session :", error);
    }

    const listeSejours = document.getElementById("listeSejours");
    const rechercheSejour = document.getElementById("rechercheSejour");
    const filtreStatut = document.getElementById("filtreStatut");

    let demandesSejours = [];

    if (!listeSejours || !rechercheSejour || !filtreStatut) {
        console.error(
            "Certains éléments HTML de gestion des séjours sont introuvables."
        );
        return;
    }

    // =========================================
    // 2. VÉRIFICATION DE LA SESSION
    // =========================================

    if (
        !token ||
        !utilisateur ||
        !["admin", "agent"].includes(utilisateur.role)
    ) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");

        window.location.href = "connexion.html";
        return;
    }

    // =========================================
    // 3. OUTILS
    // =========================================

    function echapper(valeur) {
        return String(valeur ?? "").replace(/[&<>"']/g, caractere => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[caractere]);
    }

    function formaterDate(date) {
        if (!date) return "Non renseignée";

        const valeur = new Date(date);

        if (Number.isNaN(valeur.getTime())) {
            return "Date invalide";
        }

        return valeur.toLocaleDateString("fr-FR");
    }

    function lireEmail(encadrant) {
        const email = String(encadrant?.email || "")
            .trim()
            .toLowerCase();

        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
            ? email
            : "";
    }

    async function lireReponse(response) {
        const texte = await response.text();

        if (!texte) return {};

        try {
            return JSON.parse(texte);
        } catch {
            throw new Error(
                "Le serveur a retourné une réponse invalide."
            );
        }
    }

    // =========================================
    // 4. CHARGEMENT DES DEMANDES
    // =========================================

    async function chargerSejours() {

        listeSejours.innerHTML = `
            <tr>
                <td colspan="8" class="message-vide">
                    Chargement des demandes...
                </td>
            </tr>
        `;

        try {
            const response = await fetch(API_URL, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Accept": "application/json"
                }
            });

            const data = await lireReponse(response);

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("token");
                localStorage.removeItem("utilisateur");

                window.location.href = "connexion.html";
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Impossible de charger les demandes."
                );
            }

            demandesSejours = Array.isArray(data.demandes)
                ? data.demandes
                : [];

            filtrerSejours();

        } catch (error) {
            console.error("Erreur de chargement :", error);

            listeSejours.innerHTML = `
                <tr>
                    <td colspan="8" class="message-vide">
                        ${echapper(error.message)}
                    </td>
                </tr>
            `;
        }
    }

    // =========================================
    // 5. AFFICHAGE DES DEMANDES
    // =========================================

    function afficherSejours(demandes) {

        if (!demandes.length) {
            listeSejours.innerHTML = `
                <tr>
                    <td colspan="8" class="message-vide">
                        Aucune demande de séjour trouvée.
                    </td>
                </tr>
            `;
            return;
        }

        listeSejours.innerHTML = demandes.map(demande => {

            const encadreur = [
                demande.encadrant?.prenom,
                demande.encadrant?.nom
            ].filter(Boolean).join(" ") || "Non renseigné";

            const email = lireEmail(demande.encadrant);

            const etablissement =
                demande.etablissement ||
                demande.encadrant?.etablissement ||
                "Non renseigné";

            const statut = demande.statut || "En attente";

            const statutClasse = {
                "En attente": "statut-attente",
                "Validée": "statut-validee",
                "Rejetée": "statut-rejetee"
            }[statut] || "statut-attente";

            const actions = `
                <button
                    type="button"
                    class="btn-action btn-details"
                    data-action="details"
                    data-id="${echapper(demande._id)}">
                    Détails
                </button>

                ${statut === "En attente" ? `
                    <button
                        type="button"
                        class="btn-action btn-valider"
                        data-action="valider"
                        data-id="${echapper(demande._id)}">
                        Valider
                    </button>

                    <button
                        type="button"
                        class="btn-action btn-rejeter"
                        data-action="rejeter"
                        data-id="${echapper(demande._id)}">
                        Rejeter
                    </button>
                ` : ""}

                ${utilisateur.role === "admin" ? `
                    <button
                        type="button"
                        class="btn-action btn-supprimer"
                        data-action="supprimer"
                        data-id="${echapper(demande._id)}">
                        Supprimer
                    </button>
                ` : ""}
            `;

            return `
                <tr>
                    <td>
                        <strong>${echapper(encadreur)}</strong>
                        ${email ? `
                            <br>
                            <a
                                href="mailto:${echapper(email)}"
                                title="Envoyer un e-mail à l'encadreur">
                                ${echapper(email)}
                            </a>
                        ` : `
                            <br>
                            <small>Adresse e-mail non renseignée</small>
                        `}
                    </td>

                    <td>${echapper(etablissement)}</td>
                    <td>${echapper(demande.paysOrigine || "Non renseigné")}</td>
                    <td>${echapper(demande.effectifEtudiants ?? 0)}</td>
                    <td>${echapper(formaterDate(demande.dateArrivee))}</td>
                    <td>${echapper(formaterDate(demande.dateDepart))}</td>

                    <td>
                        <span class="statut ${statutClasse}">
                            ${echapper(statut)}
                        </span>
                    </td>

                    <td>${actions}</td>
                </tr>
            `;

        }).join("");
    }

    // =========================================
    // 6. RECHERCHE ET FILTRAGE
    // =========================================

    function filtrerSejours() {

        const recherche = rechercheSejour.value
            .trim()
            .toLowerCase();

        const statutSelectionne = filtreStatut.value;

        const resultats = demandesSejours.filter(demande => {

            const encadreur = [
                demande.encadrant?.prenom,
                demande.encadrant?.nom
            ].filter(Boolean).join(" ");

            const email = lireEmail(demande.encadrant);

            const etablissement =
                demande.etablissement ||
                demande.encadrant?.etablissement ||
                "";

            const texteRecherche = [
                encadreur,
                email,
                etablissement,
                demande.paysOrigine,
                demande.formation,
                demande.statut
            ].filter(Boolean).join(" ").toLowerCase();

            const correspondRecherche =
                texteRecherche.includes(recherche);

            const correspondStatut =
                !statutSelectionne ||
                demande.statut === statutSelectionne;

            return correspondRecherche && correspondStatut;
        });

        afficherSejours(resultats);
    }

    rechercheSejour.addEventListener("input", filtrerSejours);
    filtreStatut.addEventListener("change", filtrerSejours);

    // =========================================
    // 7. CONSULTATION DES DÉTAILS
    // =========================================

    function consulterDetails(demande) {

        const encadreur = [
            demande.encadrant?.prenom,
            demande.encadrant?.nom
        ].filter(Boolean).join(" ") || "Non renseigné";

        const email = lireEmail(demande.encadrant);

        const etablissement =
            demande.etablissement ||
            demande.encadrant?.etablissement ||
            "Non renseigné";

        alert(`
DÉTAILS DE LA DEMANDE DE SÉJOUR

ENCADREUR
Nom et prénom : ${encadreur}
Adresse e-mail : ${email || "Non renseignée"}

ÉTABLISSEMENT
Établissement : ${etablissement}
Pays d'origine : ${demande.paysOrigine || "Non renseigné"}

FORMATION
Programme : ${demande.formation || "Non renseignée"}

SÉJOUR
Effectif : ${demande.effectifEtudiants ?? 0} étudiants
Date d'arrivée : ${formaterDate(demande.dateArrivee)}
Date de départ : ${formaterDate(demande.dateDepart)}
Durée : ${demande.dureeSejourJours ?? "Non renseignée"} jours

HÉBERGEMENT
Type : ${demande.hebergement || "Non renseigné"}
Précisions : ${demande.detailsHebergement || "Aucune"}

INFORMATIONS ADMINISTRATIVES
Année académique : ${demande.anneeAcademique || "Non renseignée"}
Statut : ${demande.statut || "En attente"}
        `);
    }

    // =========================================
    // 8. MODIFICATION DU STATUT
    // =========================================

    async function modifierStatut(id, nouveauStatut) {

        const confirmation = confirm(
            `Voulez-vous vraiment ${
                nouveauStatut === "Validée" ? "valider" : "rejeter"
            } cette demande ?`
        );

        if (!confirmation) return;

        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(id)}/statut`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({
                        statut: nouveauStatut
                    })
                }
            );

            const data = await lireReponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Impossible de modifier le statut."
                );
            }

            alert(data.message || "Statut modifié avec succès.");

            await chargerSejours();

        } catch (error) {
            console.error("Erreur de modification :", error);
            alert(error.message);
        }
    }

    // =========================================
    // 9. SUPPRESSION D'UNE DEMANDE
    // =========================================

    async function supprimerSejour(id) {

        if (utilisateur.role !== "admin") {
            alert("Seul l'administrateur peut supprimer une demande.");
            return;
        }

        const confirmation = confirm(
            "Attention ! Cette suppression est définitive. Voulez-vous continuer ?"
        );

        if (!confirmation) return;

        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(id)}`,
                {
                    method: "DELETE",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Accept": "application/json"
                    }
                }
            );

            const data = await lireReponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Impossible de supprimer cette demande."
                );
            }

            alert(data.message || "Demande supprimée avec succès.");

            await chargerSejours();

        } catch (error) {
            console.error("Erreur de suppression :", error);
            alert(error.message);
        }
    }

    // =========================================
    // 10. GESTION DES CLICS
    // =========================================

    listeSejours.addEventListener("click", async event => {

        const bouton = event.target.closest("button[data-action]");

        if (!bouton) return;

        const action = bouton.dataset.action;
        const id = bouton.dataset.id;

        const demande = demandesSejours.find(
            element => String(element._id) === String(id)
        );

        if (!demande) {
            alert("Cette demande est introuvable.");
            return;
        }

        bouton.disabled = true;

        try {
            if (action === "details") {
                consulterDetails(demande);
            }

            else if (action === "valider") {
                await modifierStatut(id, "Validée");
            }

            else if (action === "rejeter") {
                await modifierStatut(id, "Rejetée");
            }

            else if (action === "supprimer") {
                await supprimerSejour(id);
            }

        } finally {
            bouton.disabled = false;
        }
    });

    // =========================================
    // 11. INITIALISATION
    // =========================================

    chargerSejours();

});

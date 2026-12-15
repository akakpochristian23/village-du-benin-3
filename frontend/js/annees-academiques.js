document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    const utilisateurJSON = localStorage.getItem("utilisateur");

    const PAGE_CONNEXION = "/frontend/html/connexion.html";
    const API_URL = "http://localhost:5000/api/annees-academiques";

    // Vérification de la session
    if (!token || !utilisateurJSON) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = PAGE_CONNEXION;
        return;
    }

    let utilisateur;

    try {
        utilisateur = JSON.parse(utilisateurJSON);
    } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = PAGE_CONNEXION;
        return;
    }

    const role = utilisateur.role;
    const estAdmin = role === "admin";
    const estAgent = role === "agent";

    if (!estAdmin && !estAgent) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = PAGE_CONNEXION;
        return;
    }

    // Éléments HTML
    const anneeForm = document.getElementById("annee-form");
    const anneesTable = document.getElementById("annees-table");
    const formMessage = document.getElementById("form-message");

    const activeYearLabel = document.getElementById("active-year-label");
    const activeYearDates = document.getElementById("active-year-dates");
    const activeYearStatus = document.getElementById("active-year-status");

    const refreshButton = document.getElementById("refresh-button");
    const logoutButton = document.getElementById("logout-button");

    const editModal = document.getElementById("edit-modal");
    const editForm = document.getElementById("edit-annee-form");
    const editMessage = document.getElementById("edit-form-message");

    const closeEditModal = document.getElementById("close-edit-modal");
    const cancelEditButton = document.getElementById("cancel-edit-button");

    const currentYear = document.getElementById("current-year");

    let anneesAcademiques = [];

    // Informations de l'utilisateur
    const adminName = document.getElementById("admin-name");
    const adminRole = document.getElementById("admin-role");

    if (adminName) {
        adminName.textContent =
            utilisateur.nomComplet ||
            utilisateur.nom ||
            utilisateur.email ||
            "Utilisateur";
    }

    if (adminRole) {
        adminRole.textContent = estAdmin ? "Administrateur" : "Agent";
    }

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // Masquer les fonctions réservées à l'administrateur
    if (!estAdmin) {
        document.querySelectorAll(".form-section").forEach(section => {
            section.style.display = "none";
        });

        if (editModal) {
            editModal.style.display = "none";
        }
    }

    // Gestion de la déconnexion
    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            localStorage.removeItem("token");
            localStorage.removeItem("utilisateur");
            window.location.href = PAGE_CONNEXION;
        });
    }

    // Requêtes API
    async function requeteAPI(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("utilisateur");
            window.location.href = PAGE_CONNEXION;
            throw new Error("Session expirée. Veuillez vous reconnecter.");
        }

        const donnees = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                donnees.message || "Une erreur est survenue."
            );
        }

        return donnees;
    }

    // Affichage des messages
    function afficherMessage(element, message, type = "success") {
        if (!element) return;

        element.textContent = message;
        element.className = `form-message ${type}`;
        element.style.display = "block";
    }

    function effacerMessage(element) {
        if (!element) return;

        element.textContent = "";
        element.style.display = "none";
        element.className = "form-message";
    }

    // Formatage des dates
    function formaterDate(date) {
        if (!date) return "Non renseignée";

        return new Date(date).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    // Chargement de l'année active
    async function chargerAnneeActive() {
        try {
            const donnees = await requeteAPI(`${API_URL}/active`);

            const annee =
                donnees.annee ||
                donnees.anneeAcademique ||
                donnees.data ||
                donnees;

            if (!annee || !annee.libelle) {
                afficherAnneeInactive();
                return;
            }

            if (activeYearLabel) {
                activeYearLabel.textContent = annee.libelle;
            }

            if (activeYearDates) {
                activeYearDates.textContent =
                    `${formaterDate(annee.dateDebut)} au ${formaterDate(annee.dateFin)}`;
            }

            if (activeYearStatus) {
                activeYearStatus.textContent = "Année active";
                activeYearStatus.className = "status-badge active";
            }

        } catch (error) {
            console.error("Erreur année active :", error);
            afficherAnneeInactive();
        }
    }

    function afficherAnneeInactive() {
        if (activeYearLabel) {
            activeYearLabel.textContent = "Aucune année active";
        }

        if (activeYearDates) {
            activeYearDates.textContent =
                "Aucune année académique n'a encore été activée.";
        }

        if (activeYearStatus) {
            activeYearStatus.textContent = "Inactive";
            activeYearStatus.className = "status-badge inactive";
        }
    }

    // Chargement de toutes les années
    async function chargerAnnees() {
        if (!anneesTable) return;

        anneesTable.innerHTML = `
            <tr>
                <td colspan="5">Chargement des années académiques...</td>
            </tr>
        `;

        try {
            const donnees = await requeteAPI(API_URL);

            anneesAcademiques = Array.isArray(donnees)
                ? donnees
                : donnees.annees ||
                  donnees.anneesAcademiques ||
                  donnees.data ||
                  [];

            afficherAnnees();
            await chargerAnneeActive();

        } catch (error) {
            console.error("Erreur chargement :", error);

            anneesTable.innerHTML = `
                <tr>
                    <td colspan="5">
                        Impossible de charger les années académiques.
                    </td>
                </tr>
            `;
        }
    }

    // Affichage du tableau
    function afficherAnnees() {
        if (!anneesTable) return;

        if (anneesAcademiques.length === 0) {
            anneesTable.innerHTML = `
                <tr>
                    <td colspan="5">Aucune année académique enregistrée.</td>
                </tr>
            `;
            return;
        }

        anneesTable.innerHTML = anneesAcademiques.map(annee => {
            const statut = annee.active
                ? `<span class="status-badge active">Active</span>`
                : `<span class="status-badge inactive">Inactive</span>`;

            let actions = "";

            if (estAdmin) {
                actions = `
                    <button
                        class="action-button edit-button"
                        data-action="modifier"
                        data-id="${annee._id}">
                        Modifier
                    </button>

                    ${
                        !annee.active
                            ? `
                                <button
                                    class="action-button activate-button"
                                    data-action="activer"
                                    data-id="${annee._id}">
                                    Activer
                                </button>

                                <button
                                    class="action-button delete-button"
                                    data-action="supprimer"
                                    data-id="${annee._id}">
                                    Supprimer
                                </button>
                            `
                            : ""
                    }
                `;
            }

            return `
                <tr>
                    <td>${annee.libelle}</td>
                    <td>${formaterDate(annee.dateDebut)}</td>
                    <td>${formaterDate(annee.dateFin)}</td>
                    <td>${statut}</td>
                    <td>${actions || "Consultation uniquement"}</td>
                </tr>
            `;
        }).join("");
    }

    // Validation des informations
    function validerAnnee(libelle, dateDebut, dateFin) {
        const formatValide = /^\d{4}-\d{4}$/;

        if (!formatValide.test(libelle)) {
            return "Le libellé doit respecter le format 2026-2027.";
        }

        const [debut, fin] = libelle.split("-").map(Number);

        if (fin !== debut + 1) {
            return "Les années doivent être consécutives.";
        }

        if (!dateDebut || !dateFin) {
            return "Veuillez renseigner les deux dates.";
        }

        if (new Date(dateFin) <= new Date(dateDebut)) {
            return "La date de fin doit être postérieure à la date de début.";
        }

        return null;
    }

    // Création d'une année académique
    if (anneeForm && estAdmin) {
        anneeForm.addEventListener("submit", async event => {
            event.preventDefault();

            effacerMessage(formMessage);

            const libelle = document.getElementById("libelle").value.trim();
            const dateDebut = document.getElementById("date-debut").value;
            const dateFin = document.getElementById("date-fin").value;

            const erreur = validerAnnee(libelle, dateDebut, dateFin);

            if (erreur) {
                afficherMessage(formMessage, erreur, "error");
                return;
            }

            const bouton = anneeForm.querySelector('button[type="submit"]');

            try {
                if (bouton) bouton.disabled = true;

                await requeteAPI(API_URL, {
                    method: "POST",
                    body: JSON.stringify({
                        libelle,
                        dateDebut,
                        dateFin
                    })
                });

                afficherMessage(
                    formMessage,
                    "Année académique créée avec succès.",
                    "success"
                );

                anneeForm.reset();
                await chargerAnnees();

            } catch (error) {
                afficherMessage(formMessage, error.message, "error");
            } finally {
                if (bouton) bouton.disabled = false;
            }
        });
    }

    // Ouverture de la fenêtre de modification
    function ouvrirModal(annee) {
        if (!estAdmin || !editModal) return;

        document.getElementById("edit-annee-id").value = annee._id;
        document.getElementById("edit-libelle").value = annee.libelle;
        document.getElementById("edit-date-debut").value =
            new Date(annee.dateDebut).toISOString().split("T")[0];
        document.getElementById("edit-date-fin").value =
            new Date(annee.dateFin).toISOString().split("T")[0];

        effacerMessage(editMessage);

        editModal.style.display = "flex";
    }

    function fermerModal() {
        if (editModal) {
            editModal.style.display = "none";
        }
    }

    if (closeEditModal) {
        closeEditModal.addEventListener("click", fermerModal);
    }

    if (cancelEditButton) {
        cancelEditButton.addEventListener("click", fermerModal);
    }

    if (editModal) {
        editModal.addEventListener("click", event => {
            if (event.target === editModal) {
                fermerModal();
            }
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            fermerModal();
        }
    });

    // Modification d'une année
    if (editForm && estAdmin) {
        editForm.addEventListener("submit", async event => {
            event.preventDefault();

            effacerMessage(editMessage);

            const id = document.getElementById("edit-annee-id").value;
            const libelle = document.getElementById("edit-libelle").value.trim();
            const dateDebut = document.getElementById("edit-date-debut").value;
            const dateFin = document.getElementById("edit-date-fin").value;

            const erreur = validerAnnee(libelle, dateDebut, dateFin);

            if (erreur) {
                afficherMessage(editMessage, erreur, "error");
                return;
            }

            try {
                await requeteAPI(`${API_URL}/${id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        libelle,
                        dateDebut,
                        dateFin
                    })
                });

                fermerModal();
                await chargerAnnees();

                alert("Année académique modifiée avec succès.");

            } catch (error) {
                afficherMessage(editMessage, error.message, "error");
            }
        });
    }

    // Actions du tableau : modification, activation et suppression
    if (anneesTable && estAdmin) {
        anneesTable.addEventListener("click", async event => {
            const bouton = event.target.closest("button[data-action]");

            if (!bouton) return;

            const action = bouton.dataset.action;
            const id = bouton.dataset.id;

            const annee = anneesAcademiques.find(item => item._id === id);

            if (!annee) return;

            if (action === "modifier") {
                ouvrirModal(annee);
                return;
            }

            if (action === "activer") {
                const confirmation = confirm(
                    `Voulez-vous vraiment activer l'année ${annee.libelle} ?`
                );

                if (!confirmation) return;

                try {
                    await requeteAPI(`${API_URL}/${id}/activer`, {
                        method: "PATCH"
                    });

                    alert("Année académique activée avec succès.");

                    await chargerAnnees();

                } catch (error) {
                    alert(error.message);
                }
            }

            if (action === "supprimer") {
                const confirmation = confirm(
                    `Voulez-vous vraiment supprimer l'année ${annee.libelle} ?`
                );

                if (!confirmation) return;

                try {
                    await requeteAPI(`${API_URL}/${id}`, {
                        method: "DELETE"
                    });

                    alert("Année académique supprimée avec succès.");

                    await chargerAnnees();

                } catch (error) {
                    alert(error.message);
                }
            }
        });
    }

    // Actualisation
    if (refreshButton) {
        refreshButton.addEventListener("click", chargerAnnees);
    }

    // Initialisation
    chargerAnnees();
});
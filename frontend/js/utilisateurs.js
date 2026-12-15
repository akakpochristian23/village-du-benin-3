
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. VÉRIFICATION DE LA SESSION
    // ==========================================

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

    // Seuls les administrateurs peuvent gérer les comptes.
    if (utilisateur.role !== "admin") {
        alert("Accès réservé aux administrateurs.");

        window.location.href = "/frontend/html/dashboard.html";
        return;
    }


    // ==========================================
    // 2. INFORMATIONS ADMINISTRATEUR
    // ==========================================

    const adminName = document.getElementById("admin-name");
    const adminRole = document.getElementById("admin-role");
    const adminAvatars = document.querySelectorAll(".admin-avatar");

    if (adminName) {
        adminName.textContent = utilisateur.nom || "Administrateur";
    }

    if (adminRole) {
        adminRole.textContent = "Administrateur";
    }

    adminAvatars.forEach(avatar => {
        avatar.textContent =
            (utilisateur.nom || "A").charAt(0).toUpperCase();
    });

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // ==========================================
    // 3. RÉCUPÉRATION DES ÉLÉMENTS HTML
    // ==========================================

    const tableau = document.getElementById("users-table-body");

    const totalUsers = document.getElementById("total-users");
    const activeUsers = document.getElementById("active-users");
    const inactiveUsers = document.getElementById("inactive-users");

    const searchInput = document.getElementById("search-user");
    const filterRole = document.getElementById("filter-role");
    const filterStatus = document.getElementById("filter-status");

    const refreshButton = document.getElementById("refresh-users");
    const addButton = document.getElementById("add-user-button");

    const modal = document.getElementById("user-modal");
    const modalTitle = document.getElementById("modal-title");

    const closeModalButton = document.getElementById("close-user-modal");
    const cancelButton = document.getElementById("cancel-user-form");

    const form = document.getElementById("user-form");

    const userIdInput = document.getElementById("user-id");
    const userNameInput = document.getElementById("user-name");
    const userEmailInput = document.getElementById("user-email");
    const userPasswordInput = document.getElementById("user-password");
    const userRoleInput = document.getElementById("user-role");

    const passwordHelp = document.getElementById("password-help");
    const saveButton = document.getElementById("save-user-button");

    const message = document.getElementById("users-message");


    // ==========================================
    // 4. VARIABLES
    // ==========================================

    const API_URL = "http://localhost:5000/api/utilisateurs";

    let utilisateurs = [];


    // ==========================================
    // 5. REQUÊTE API
    // ==========================================

    async function requeteAPI(url, method = "GET", body = null) {

        const options = {
            method: method,

            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        };

        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Une erreur est survenue."
            );
        }

        return data;
    }


    // ==========================================
    // 6. AFFICHER UN MESSAGE
    // ==========================================

    function afficherMessage(texte, erreur = false) {

        message.textContent = texte;

        message.classList.toggle("error", erreur);

        if (texte) {
            setTimeout(() => {
                message.textContent = "";
                message.classList.remove("error");
            }, 5000);
        }
    }


    // ==========================================
    // 7. CHARGER LES UTILISATEURS
    // ==========================================

    async function chargerUtilisateurs() {

        tableau.innerHTML = `
            <tr>
                <td colspan="6">Chargement des utilisateurs...</td>
            </tr>
        `;

        try {

            const data = await requeteAPI(API_URL);

            utilisateurs = Array.isArray(data) ? data : (data.utilisateurs || []);

            afficherStatistiques();
            afficherUtilisateurs();

        } catch (error) {

            console.error("Erreur utilisateurs :", error);

            tableau.innerHTML = `
                <tr>
                    <td colspan="6">
                        Impossible de charger les utilisateurs.
                    </td>
                </tr>
            `;

            afficherMessage(error.message, true);
        }
    }


    // ==========================================
    // 8. STATISTIQUES DES UTILISATEURS
    // ==========================================

    function afficherStatistiques() {

        const total = utilisateurs.length;

        const actifs = utilisateurs.filter(
            user => user.actif === true
        ).length;

        const inactifs = utilisateurs.filter(
            user => user.actif === false
        ).length;

        totalUsers.textContent = total;
        activeUsers.textContent = actifs;
        inactiveUsers.textContent = inactifs;
    }


    // ==========================================
    // 9. AFFICHER LE TABLEAU
    // ==========================================

    function afficherUtilisateurs() {

        const recherche = searchInput.value
            .trim()
            .toLowerCase();

        const roleChoisi = filterRole.value;
        const statutChoisi = filterStatus.value;

        const resultat = utilisateurs.filter(user => {

            const correspondRecherche =
                (user.nom || "").toLowerCase().includes(recherche) ||
                (user.email || "").toLowerCase().includes(recherche);

            const correspondRole =
                roleChoisi === "tous" ||
                user.role === roleChoisi;

            const correspondStatut =
                statutChoisi === "tous" ||
                (statutChoisi === "actif" && user.actif === true) ||
                (statutChoisi === "inactif" && user.actif === false);

            return (
                correspondRecherche &&
                correspondRole &&
                correspondStatut
            );

        });


        if (resultat.length === 0) {

            tableau.innerHTML = `
                <tr>
                    <td colspan="6">
                        Aucun utilisateur trouvé.
                    </td>
                </tr>
            `;

            return;
        }

        tableau.innerHTML = "";

        resultat.forEach(user => {

            const ligne = document.createElement("tr");

            // Nom
            const celluleNom = document.createElement("td");
            celluleNom.textContent = user.nom || "Non renseigné";

            // Email
            const celluleEmail = document.createElement("td");
            celluleEmail.textContent = user.email || "Non renseigné";

            // Rôle
            const celluleRole = document.createElement("td");

            const badgeRole = document.createElement("span");

            badgeRole.className =
                user.role === "admin"
                    ? "user-role-badge role-admin"
                    : "user-role-badge role-agent";

            badgeRole.textContent =
                user.role === "admin"
                    ? "Administrateur"
                    : "Agent";

            celluleRole.appendChild(badgeRole);

            // Statut
            const celluleStatut = document.createElement("td");

            const badgeStatut = document.createElement("span");

            badgeStatut.className =
                user.actif
                    ? "user-status-badge status-active"
                    : "user-status-badge status-inactive";

            badgeStatut.textContent =
                user.actif ? "Actif" : "Désactivé";

            celluleStatut.appendChild(badgeStatut);

            // Date de création
            const celluleDate = document.createElement("td");

            celluleDate.textContent = user.createdAt
                ? new Date(user.createdAt).toLocaleDateString("fr-FR")
                : "Non renseignée";

            // Actions
            const celluleActions = document.createElement("td");

            const actions = document.createElement("div");
            actions.className = "user-actions";

            const estMonCompte =
                String(user._id) === String(utilisateur.id || utilisateur._id);

            // Bouton modifier
            const modifierButton = document.createElement("button");

            modifierButton.type = "button";
            modifierButton.className = "user-action-btn edit-user-btn";
            modifierButton.textContent = "Modifier";

            modifierButton.addEventListener("click", () => {
                ouvrirModification(user);
            });

            actions.appendChild(modifierButton);


            // Les actions de statut et suppression sont interdites
            // sur le compte actuellement connecté.

            if (!estMonCompte) {

                // Activer / désactiver
                const statutButton = document.createElement("button");

                statutButton.type = "button";
                statutButton.className = "user-action-btn toggle-user-btn";

                statutButton.textContent =
                    user.actif ? "Désactiver" : "Activer";

                statutButton.addEventListener("click", () => {
                    changerStatut(user);
                });

                actions.appendChild(statutButton);


                // Supprimer
                const supprimerButton = document.createElement("button");

                supprimerButton.type = "button";
                supprimerButton.className = "user-action-btn delete-user-btn";
                supprimerButton.textContent = "Supprimer";

                supprimerButton.addEventListener("click", () => {
                    supprimerUtilisateur(user);
                });

                actions.appendChild(supprimerButton);

            }

            celluleActions.appendChild(actions);

            ligne.append(
                celluleNom,
                celluleEmail,
                celluleRole,
                celluleStatut,
                celluleDate,
                celluleActions
            );

            tableau.appendChild(ligne);

        });
    }


    // ==========================================
    // 10. OUVRIR LA FENÊTRE D'AJOUT
    // ==========================================

    function ouvrirAjout() {

        form.reset();

        userIdInput.value = "";

        modalTitle.textContent = "Ajouter un utilisateur";

        userPasswordInput.required = true;

        passwordHelp.textContent =
            "Le mot de passe doit contenir au moins 8 caractères.";

        saveButton.textContent = "Créer le compte";

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");

    }


    // ==========================================
    // 11. OUVRIR LA FENÊTRE DE MODIFICATION
    // ==========================================

    function ouvrirModification(user) {

        form.reset();

        userIdInput.value = user._id;

        userNameInput.value = user.nom || "";
        userEmailInput.value = user.email || "";
        userRoleInput.value = user.role || "agent";

        userPasswordInput.value = "";
        userPasswordInput.required = false;

        modalTitle.textContent = "Modifier un utilisateur";

        passwordHelp.textContent =
            "Laissez vide pour conserver le mot de passe actuel.";

        saveButton.textContent = "Enregistrer les modifications";

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");

    }


    // ==========================================
    // 12. FERMER LA FENÊTRE
    // ==========================================

    function fermerModal() {

        modal.classList.remove("active");
        modal.setAttribute("aria-hidden", "true");

        form.reset();
        userIdInput.value = "";
    }


    // ==========================================
    // 13. ENREGISTRER UN UTILISATEUR
    // ==========================================

    async function enregistrerUtilisateur(event) {

        event.preventDefault();

        const id = userIdInput.value;

        const nom = userNameInput.value.trim();
        const email = userEmailInput.value.trim();
        const motDePasse = userPasswordInput.value;
        const role = userRoleInput.value;

        if (!nom || !email) {
            afficherMessage("Veuillez remplir tous les champs obligatoires.", true);
            return;
        }

        if (!id && motDePasse.length < 8) {
            afficherMessage("Le mot de passe doit contenir au moins 8 caractères.", true);
            return;
        }

        if (id && motDePasse && motDePasse.length < 8) {
            afficherMessage("Le nouveau mot de passe doit contenir au moins 8 caractères.", true);
            return;
        }

        const donnees = {
            nom,
            email,
            role
        };

        if (motDePasse) {
            donnees.motDePasse = motDePasse;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Enregistrement...";

        try {

            if (id) {

                await requeteAPI(
                    `${API_URL}/${encodeURIComponent(id)}`,
                    "PUT",
                    donnees
                );

                afficherMessage("Utilisateur modifié avec succès.");

            } else {

                await requeteAPI(
                    API_URL,
                    "POST",
                    donnees
                );

                afficherMessage("Utilisateur créé avec succès.");

            }

            fermerModal();

            await chargerUtilisateurs();

        } catch (error) {

            console.error("Erreur enregistrement :", error);

            afficherMessage(error.message, true);

        } finally {

            saveButton.disabled = false;

            saveButton.textContent = id
                ? "Enregistrer les modifications"
                : "Créer le compte";
        }
    }


    // ==========================================
    // 14. ACTIVER / DÉSACTIVER UN UTILISATEUR
    // ==========================================

    async function changerStatut(user) {

        const action = user.actif ? "désactiver" : "activer";

        const confirmation = confirm(
            `Voulez-vous vraiment ${action} le compte de ${user.nom} ?`
        );

        if (!confirmation) return;

        try {
            
            await requeteAPI(
            `${API_URL}/${encodeURIComponent(user._id)}/statut`,
            "PATCH",
            { actif: !user.actif }
            );

            afficherMessage(
                user.actif
                    ? "Compte désactivé avec succès."
                    : "Compte activé avec succès."
            );

            await chargerUtilisateurs();

        } catch (error) {

            console.error("Erreur changement statut :", error);

            afficherMessage(error.message, true);
        }
    }


    // ==========================================
    // 15. SUPPRIMER UN UTILISATEUR
    // ==========================================

    async function supprimerUtilisateur(user) {

        const confirmation = confirm(
            `Attention ! Voulez-vous vraiment supprimer définitivement le compte de ${user.nom} (${user.email}) ?`
        );

        if (!confirmation) return;

        try {

            await requeteAPI(
                `${API_URL}/${encodeURIComponent(user._id)}`,
                "DELETE"
            );

            afficherMessage("Utilisateur supprimé avec succès.");

            await chargerUtilisateurs();

        } catch (error) {

            console.error("Erreur suppression :", error);

            afficherMessage(error.message, true);
        }
    }


    // ==========================================
    // 16. RECHERCHE ET FILTRES
    // ==========================================

    searchInput.addEventListener("input", afficherUtilisateurs);

    filterRole.addEventListener("change", afficherUtilisateurs);

    filterStatus.addEventListener("change", afficherUtilisateurs);


    // ==========================================
    // 17. BOUTONS DE LA FENÊTRE
    // ==========================================

    addButton.addEventListener("click", ouvrirAjout);

    closeModalButton.addEventListener("click", fermerModal);

    cancelButton.addEventListener("click", fermerModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            fermerModal();
        }

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && modal.classList.contains("active")) {
            fermerModal();
        }

    });

    form.addEventListener("submit", enregistrerUtilisateur);


    // ==========================================
    // 18. ACTUALISATION
    // ==========================================

    refreshButton.addEventListener("click", async () => {

        refreshButton.disabled = true;
        refreshButton.textContent = "Actualisation...";

        await chargerUtilisateurs();

        refreshButton.disabled = false;
        refreshButton.textContent = "Actualiser";

    });


    // ==========================================
    // 19. DÉCONNEXION
    // ==========================================

    const logoutButton = document.getElementById("logout-button");

    if (logoutButton) {

        logoutButton.addEventListener("click", () => {

            localStorage.removeItem("token");
            localStorage.removeItem("utilisateur");

            window.location.href = "/frontend/html/connexion.html";

        });

    }


    // ==========================================
    // 20. DÉMARRAGE
    // ==========================================

    chargerUtilisateurs();

});

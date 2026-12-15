
// ==========================================
// 1. CONFIGURATION DE L'API
// ==========================================

const API_URL = "http://localhost:5000/api/actualites";
const API_ADMIN_URL = `${API_URL}/admin/toutes`;
const API_ORIGIN = new URL(API_URL).origin;


// ==========================================
// 2. ÉLÉMENTS HTML
// ==========================================

const tableau = document.getElementById("actualites-table");
const formulaire = document.getElementById("actualite-form");
const modal = document.getElementById("actualite-modal");

const imageInput = document.getElementById("image");
const imagePreview = document.getElementById("image-preview");
const previewContainer = document.getElementById("image-preview-container");
const removeImageBtn = document.getElementById("remove-image-button");

const searchInput = document.getElementById("search-actualite");
const filterPublication = document.getElementById("filter-publication");
const filterCategorie = document.getElementById("filter-categorie");

let actualites = [];
let actualiteEnCours = null;


// ==========================================
// 3. AUTHENTIFICATION
// ==========================================

const token = localStorage.getItem("token");

let utilisateur = {};

try {
    utilisateur = JSON.parse(localStorage.getItem("user") || "{}");
} catch (error) {
    console.error("Informations utilisateur invalides :", error);
}

if (!token) {
    window.location.href = "connexion.html";
}


// ==========================================
// 4. FONCTIONS UTILITAIRES
// ==========================================

// Construire l'URL complète d'une image
function obtenirUrlImage(image) {

    if (!image) return "";

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    return `${API_ORIGIN}/${image.replace(/^\/+/, "")}`;
}


// Afficher un message
function afficherMessage(message, type = "success") {

    const container = document.getElementById("message-container");

    if (!container) {
        alert(message);
        return;
    }

    container.textContent = message;
    container.className = `message-container ${type}`;
    container.hidden = false;
}


// Lire correctement la réponse du serveur
async function lireReponse(response) {

    const texte = await response.text();

    if (!texte) return {};

    try {
        return JSON.parse(texte);
    } catch {
        return { message: texte };
    }
}


// Récupérer une valeur d'un champ HTML
function valeurChamp(id) {

    const champ = document.getElementById(id);

    return champ ? champ.value.trim() : "";
}


// ==========================================
// 5. CHARGEMENT DES ACTUALITÉS ADMIN
// ==========================================

async function chargerActualites() {

    if (!tableau || !token) return;

    try {

        const response = await fetch(API_ADMIN_URL, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const resultat = await lireReponse(response);

        if (!response.ok) {

            throw new Error(
                resultat.message || "Impossible de charger les actualités."
            );

        }

        // Le serveur renvoie :
        // { message, total, actualites }

        actualites = Array.isArray(resultat)
            ? resultat
            : (
                Array.isArray(resultat.actualites)
                    ? resultat.actualites
                    : []
            );

        remplirFiltreCategories();

        afficherActualites();

    } catch (error) {

        console.error("Erreur chargement actualités :", error);

        tableau.innerHTML = `
            <tr>
                <td colspan="7">
                    Erreur de chargement des actualités.
                </td>
            </tr>
        `;

        afficherMessage(error.message, "error");

    }

}


// ==========================================
// 6. FILTRE DES CATÉGORIES
// ==========================================

function remplirFiltreCategories() {

    if (!filterCategorie) return;

    const categorieSelectionnee = filterCategorie.value;

    const categories = [
        ...new Set(
            actualites
                .map(actualite => actualite.categorie)
                .filter(Boolean)
        )
    ];

    filterCategorie.innerHTML =
        '<option value="toutes">Toutes les catégories</option>';

    categories.forEach(categorie => {

        const option = document.createElement("option");

        option.value = categorie;
        option.textContent = categorie;

        filterCategorie.appendChild(option);

    });

    filterCategorie.value = categories.includes(categorieSelectionnee)
        ? categorieSelectionnee
        : "toutes";

}


// ==========================================
// 7. AFFICHAGE DES ACTUALITÉS
// ==========================================

function afficherActualites() {

    if (!tableau) return;

    tableau.innerHTML = "";

    const recherche = (searchInput?.value || "")
        .toLowerCase()
        .trim();

    const publication = filterPublication?.value || "toutes";
    const categorie = filterCategorie?.value || "toutes";

    const resultats = actualites.filter(actualite => {

        const titre = (actualite.titre || "").toLowerCase();
        const contenu = (actualite.contenu || "").toLowerCase();

        const correspondRecherche =
            titre.includes(recherche) ||
            contenu.includes(recherche);

        const correspondPublication =
            publication === "toutes" ||
            (publication === "publie" && actualite.publie) ||
            (publication === "brouillon" && !actualite.publie);

        const correspondCategorie =
            categorie === "toutes" ||
            actualite.categorie === categorie;

        return (
            correspondRecherche &&
            correspondPublication &&
            correspondCategorie
        );

    });


    if (resultats.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7">
                    Aucune actualité trouvée.
                </td>
            </tr>
        `;

    }


    resultats.forEach(actualite => {

        const ligne = document.createElement("tr");


        // IMAGE

        const imageCell = document.createElement("td");

        if (actualite.image) {

            const lien = document.createElement("a");

            lien.href = obtenirUrlImage(actualite.image);
            lien.textContent = "Voir l'image";
            lien.target = "_blank";
            lien.rel = "noopener noreferrer";
            lien.className = "image-view-link";

            imageCell.appendChild(lien);

        } else {

            imageCell.textContent = "Sans image";

        }


        // TITRE

        const titreCell = document.createElement("td");

        titreCell.textContent = actualite.titre || "";


        // CATÉGORIE

        const categorieCell = document.createElement("td");

        categorieCell.textContent = actualite.categorie || "";


        // AUTEUR

        const auteurCell = document.createElement("td");

        auteurCell.textContent = actualite.auteur || "";


        // DATE

        const dateCell = document.createElement("td");

        dateCell.textContent = actualite.createdAt
            ? new Date(actualite.createdAt).toLocaleDateString("fr-FR")
            : "—";


        // PUBLICATION

        const publicationCell = document.createElement("td");

        publicationCell.textContent = actualite.publie
            ? "Publié"
            : "Brouillon";


        // ==========================================
// ACTIONS : MODIFIER ET SUPPRIMER
// ==========================================

const actionsCell = document.createElement("td");

// BOUTON MODIFIER
const modifierBtn = document.createElement("button");

modifierBtn.type = "button";
modifierBtn.textContent = "Modifier";
modifierBtn.className = "btn-modifier";

modifierBtn.addEventListener("click", () => {
    modifierActualite(actualite);
});

actionsCell.appendChild(modifierBtn);

// BOUTON SUPPRIMER
const supprimerBtn = document.createElement("button");

supprimerBtn.type = "button";
supprimerBtn.textContent = "Supprimer";
supprimerBtn.className = "btn-supprimer";

supprimerBtn.addEventListener("click", () => {
    supprimerActualite(actualite._id);
});

actionsCell.appendChild(supprimerBtn);


        // Seul l'administrateur peut supprimer selon la route backend

        if (String(utilisateur.role || "").trim().toLowerCase() === "admin") {

            const supprimerBtn = document.createElement("button");

            supprimerBtn.type = "button";
            supprimerBtn.textContent = "Supprimer";

            supprimerBtn.addEventListener("click", () => {

                supprimerActualite(actualite._id);

            });

            actionsCell.appendChild(supprimerBtn);

        }


        // AJOUTER LES CELLULES

        ligne.append(
            imageCell,
            titreCell,
            categorieCell,
            auteurCell,
            dateCell,
            publicationCell,
            actionsCell
        );

        tableau.appendChild(ligne);

    });


    // COMPTEUR

    const compteur = document.getElementById("actualites-count");

    if (compteur) {

        compteur.textContent = `${resultats.length} actualité(s)`;

    }

}


// ==========================================
// 8. OUVRIR LE FORMULAIRE
// ==========================================

function ouvrirFormulaire() {

    actualiteEnCours = null;

    formulaire?.reset();

    const idInput = document.getElementById("actualite-id");

    if (idInput) {
        idInput.value = "";
    }

    if (imageInput) {
        imageInput.value = "";
    }

    if (imagePreview) {
        imagePreview.src = "";
    }

    if (previewContainer) {
        previewContainer.hidden = true;
    }

    const titreModal = document.getElementById("modal-title");

    if (titreModal) {
        titreModal.textContent = "Nouvelle actualité";
    }

    modal?.classList.add("active");

}


// ==========================================
// 9. FERMER LE FORMULAIRE
// ==========================================

function fermerFormulaire() {

    modal?.classList.remove("active");

    actualiteEnCours = null;

}


// ==========================================
// 10. MODIFIER UNE ACTUALITÉ
// ==========================================

function modifierActualite(actualite) {

    actualiteEnCours = actualite;

    document.getElementById("actualite-id").value =
        actualite._id || "";

    document.getElementById("titre").value =
        actualite.titre || "";

    document.getElementById("categorie").value =
        actualite.categorie || "";

    document.getElementById("auteur").value =
        actualite.auteur || "";

    document.getElementById("contenu").value =
        actualite.contenu || "";

    document.getElementById("publie").checked =
        Boolean(actualite.publie);


    if (imageInput) {
        imageInput.value = "";
    }

    if (actualite.image) {

        imagePreview.src = obtenirUrlImage(actualite.image);

        previewContainer.hidden = false;

    } else {

        imagePreview.src = "";

        previewContainer.hidden = true;

    }


    document.getElementById("modal-title").textContent =
        "Modifier l'actualité";

    modal.classList.add("active");

}


// ==========================================
// 11. PRÉVISUALISATION DE L'IMAGE
// ==========================================

if (imageInput) {

    imageInput.addEventListener("change", () => {

        const fichier = imageInput.files[0];

        if (!fichier) return;


        // Formats autorisés

        const formatsAutorises = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];


        if (!formatsAutorises.includes(fichier.type)) {

            afficherMessage(
                "Format d'image non autorisé.",
                "error"
            );

            imageInput.value = "";

            return;

        }


        // Taille maximale : 5 Mo

        if (fichier.size > 5 * 1024 * 1024) {

            afficherMessage(
                "L'image ne doit pas dépasser 5 Mo.",
                "error"
            );

            imageInput.value = "";

            return;

        }


        // Lire l'image

        const lecteur = new FileReader();

        lecteur.onload = event => {

            imagePreview.src = event.target.result;

            imagePreview.style.objectFit = "contain";

            previewContainer.hidden = false;

        };

        lecteur.readAsDataURL(fichier);

    });

}


// ==========================================
// 12. RETIRER L'IMAGE DE LA PRÉVISUALISATION
// ==========================================

if (removeImageBtn) {

    removeImageBtn.addEventListener("click", () => {

        if (imageInput) {
            imageInput.value = "";
        }

        if (imagePreview) {
            imagePreview.src = "";
        }

        if (previewContainer) {
            previewContainer.hidden = true;
        }

    });

}


// ==========================================
// 13. AJOUTER / MODIFIER UNE ACTUALITÉ
// ==========================================

if (formulaire) {

    formulaire.addEventListener("submit", async event => {

        event.preventDefault();


        // Récupérer les données

        const formData = new FormData();

        formData.append("titre", valeurChamp("titre"));

        formData.append("categorie", valeurChamp("categorie"));

        formData.append("auteur", valeurChamp("auteur"));

        formData.append("contenu", valeurChamp("contenu"));

        formData.append(
            "publie",
            document.getElementById("publie").checked
                ? "true"
                : "false"
        );


        // Ajouter une image si elle existe

        if (imageInput?.files?.length > 0) {

            formData.append(
                "image",
                imageInput.files[0]
            );

        }


        // Déterminer l'action

        const modification = Boolean(actualiteEnCours);

        const url = modification
            ? `${API_URL}/${actualiteEnCours._id}`
            : API_URL;


        const bouton = document.getElementById("save-button");


        if (bouton) {

            bouton.disabled = true;

            bouton.textContent = "Enregistrement...";

        }


        try {

            const response = await fetch(url, {

                method: modification ? "PUT" : "POST",

                headers: {
                    Authorization: `Bearer ${token}`
                },

                body: formData

            });


            const resultat = await lireReponse(response);


            if (!response.ok) {

                const details = Array.isArray(resultat.erreurs)
                    ? ` ${resultat.erreurs.join(" ")}`
                    : "";

                throw new Error(
                    (resultat.message ||
                        "Erreur lors de l'enregistrement.") +
                    details
                );

            }


            // Succès

            afficherMessage(
                modification
                    ? "Actualité modifiée avec succès."
                    : "Actualité ajoutée avec succès."
            );


            fermerFormulaire();

            await chargerActualites();


        } catch (error) {

            console.error("Erreur enregistrement :", error);

            afficherMessage(error.message, "error");


        } finally {

            if (bouton) {

                bouton.disabled = false;

                bouton.textContent = "Enregistrer";

            }

        }

    });

}


// ==========================================
// 14. SUPPRIMER UNE ACTUALITÉ
// ==========================================

async function supprimerActualite(id) {

    if (!confirm(
        "Voulez-vous vraiment supprimer cette actualité ?"
    )) {
        return;
    }


    try {

        const response = await fetch(`${API_URL}/${id}`, {

            method: "DELETE",

            headers: {
                Authorization: `Bearer ${token}`
            }

        });


        const resultat = await lireReponse(response);


        if (!response.ok) {

            throw new Error(
                resultat.message ||
                "Erreur lors de la suppression."
            );

        }


        afficherMessage(
            "Actualité supprimée avec succès."
        );

        await chargerActualites();


    } catch (error) {

        console.error("Erreur suppression :", error);

        afficherMessage(error.message, "error");

    }

}


// ==========================================
// 15. BOUTONS ET ÉVÉNEMENTS
// ==========================================


// Ajouter une actualité

document.getElementById("add-actualite-button")
    ?.addEventListener("click", ouvrirFormulaire);


// Actualiser la liste

document.getElementById("refresh-button")
    ?.addEventListener("click", chargerActualites);


// Fermer le modal

document.getElementById("close-modal")
    ?.addEventListener("click", fermerFormulaire);


// Annuler

document.getElementById("cancel-modal")
    ?.addEventListener("click", fermerFormulaire);


// Fermer en cliquant à l'extérieur

modal?.addEventListener("click", event => {

    if (event.target === modal) {

        fermerFormulaire();

    }

});


// Recherche

searchInput?.addEventListener("input", afficherActualites);


// Filtre publication

filterPublication?.addEventListener(
    "change",
    afficherActualites
);


// Filtre catégorie

filterCategorie?.addEventListener(
    "change",
    afficherActualites
);


// ==========================================
// 16. ANNÉE DU PIED DE PAGE
// ==========================================

const currentYear = document.getElementById("current-year");

if (currentYear) {

    currentYear.textContent = new Date().getFullYear();

}


// ==========================================
// 17. DÉCONNEXION
// ==========================================

const logoutButton = document.getElementById("logout-button");

if (logoutButton) {

    logoutButton.addEventListener("click", () => {

        localStorage.removeItem("token");

        localStorage.removeItem("user");

        window.location.href = "connexion.html";

    });

}


// ==========================================
// 18. INFORMATIONS ADMINISTRATEUR
// ==========================================

const adminName = document.getElementById("admin-name");

const adminRole = document.getElementById("admin-role");

const adminAvatar = document.getElementById("admin-avatar");


if (adminName && utilisateur.nom) {

    adminName.textContent = utilisateur.nom;

}


if (adminRole && utilisateur.role) {

    adminRole.textContent = utilisateur.role;

}


if (adminAvatar && utilisateur.nom) {

    adminAvatar.textContent =
        utilisateur.nom.charAt(0).toUpperCase();

}


// ==========================================
// 19. CHARGEMENT INITIAL
// ==========================================

if (token) {

    chargerActualites();

}


// ==========================================
// PARAMÈTRES - VILLAGE DU BÉNIN
// ==========================================

// Vérification de la session
const token = localStorage.getItem("token");
let utilisateur = null;

try {
    utilisateur = JSON.parse(localStorage.getItem("utilisateur"));
} catch (erreur) {
    utilisateur = null;
}

if (!token || !utilisateur || !["admin", "agent"].includes(utilisateur.role)) {
    localStorage.removeItem("token");
    localStorage.removeItem("utilisateur");
    window.location.href = "connexion.html";
}

// Afficher les informations du compte
if (utilisateur) {
    document.getElementById("nom").value = utilisateur.nom || "";
    document.getElementById("prenom").value = utilisateur.prenom || "";
    document.getElementById("email").value = utilisateur.email || "";
    document.getElementById("role").value =
        utilisateur.role === "admin" ? "Administrateur" : "Agent";

    const nomComplet = `${utilisateur.prenom || ""} ${utilisateur.nom || ""}`.trim();

    document.getElementById("admin-name").textContent =
        nomComplet || "Utilisateur";

    document.getElementById("admin-role").textContent =
        utilisateur.role === "admin" ? "Administrateur" : "Agent";
}

// Année actuelle
document.getElementById("current-year").textContent =
    new Date().getFullYear();

// Déconnexion
document.getElementById("logout-button").addEventListener("click", () => {
    const confirmation = confirm("Voulez-vous vraiment vous déconnecter ?");

    if (confirmation) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = "connexion.html";
    }
});

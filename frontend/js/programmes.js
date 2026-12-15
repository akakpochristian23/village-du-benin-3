
/* =========================================
   1. MENU HAMBURGER RESPONSIVE
========================================= */

const menuToggle = document.querySelector(".header .menu-toggle");
const navLinks = document.querySelector(".header .nav-links");

if (menuToggle && navLinks) {

    // Ouvrir et fermer le menu
    menuToggle.addEventListener("click", (event) => {

        event.stopPropagation();

        navLinks.classList.toggle("active");

        const menuOuvert = navLinks.classList.contains("active");

        menuToggle.setAttribute("aria-expanded", menuOuvert);

        menuToggle.setAttribute(
            "aria-label",
            menuOuvert ? "Fermer le menu" : "Ouvrir le menu"
        );

    });

    // Fermer le menu après un clic sur un lien
    navLinks.querySelectorAll("a").forEach((lien) => {

        lien.addEventListener("click", () => {

            navLinks.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");

        });

    });

    // Fermer le menu en cliquant à l'extérieur
    document.addEventListener("click", (event) => {

        const clicDansMenu = navLinks.contains(event.target);
        const clicSurBouton = menuToggle.contains(event.target);

        if (!clicDansMenu && !clicSurBouton) {

            navLinks.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");

        }

    });

    // Fermer le menu avec la touche Échap
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {

            navLinks.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");

        }

    });

}


/* =========================================
   2. ANNÉE AUTOMATIQUE DU FOOTER
========================================= */

const annee = document.getElementById("annee");

if (annee) {

    annee.textContent = new Date().getFullYear();

}


/* =========================================
   3. ANIMATION DES CARTES AU DÉFILEMENT
========================================= */

const elementsAnimes = document.querySelectorAll(
    ".formation-card, .avantage-card"
);

if ("IntersectionObserver" in window) {

    const observateur = new IntersectionObserver((entrees) => {

        entrees.forEach((entree) => {

            if (entree.isIntersecting) {

                entree.target.classList.add("visible");

                observateur.unobserve(entree.target);

            }

        });

    }, {
        threshold: 0.15
    });

    elementsAnimes.forEach((element) => {

        element.classList.add("apparition");

        observateur.observe(element);

    });

} else {

    elementsAnimes.forEach((element) => {

        element.classList.add("visible");

    });

}


/* =========================================
   4. ACCESSIBILITÉ DU MENU
========================================= */

// Réinitialiser le menu lorsqu'on revient sur grand écran
window.addEventListener("resize", () => {

    if (window.innerWidth > 900 && menuToggle && navLinks) {

        navLinks.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Ouvrir le menu");

    }

});

/* =========================================
   ANIMATIONS FORMATIONS LINGUISTIQUES
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const elements = document.querySelectorAll(
        ".linguistique-entete, .linguistique-carte, .linguistique-atouts, .linguistique-action"
    );

    elements.forEach((element) => {
        element.style.opacity = "0";
        element.style.transform = "translateY(35px)";
        element.style.transition = "opacity 0.8s ease, transform 0.8s ease";
    });

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {
                entry.target.style.opacity = "1";
                entry.target.style.transform = "translateY(0)";
                observer.unobserve(entry.target);
            }

        });

    }, {
        threshold: 0.15
    });

    elements.forEach((element) => observer.observe(element));

});
document.addEventListener("DOMContentLoaded", () => {

    const logo = document.querySelector(".logo");
    const imageLogo = document.querySelector(".logo img");

    if (!logo || !imageLogo) {
        return;
    }

    // Animation à l'apparition
    logo.classList.add("logo-visible");

    // Vérifier le chargement du logo
    imageLogo.addEventListener("error", () => {
        console.error("Erreur : impossible de charger le logo.");
    });

    // Effet au survol
    logo.addEventListener("mouseenter", () => {
        imageLogo.style.transform = "scale(1.05)";
    });

    logo.addEventListener("mouseleave", () => {
        imageLogo.style.transform = "scale(1)";
    });

});


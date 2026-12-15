
/* =========================================
   VILLAGE DU BÉNIN
   HISTOIRE — ANIMATIONS ET MENU RESPONSIVE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       1. ANIMATIONS AU DÉFILEMENT
    ===================================== */

    const elements = document.querySelectorAll(`
        .histoire-introduction,
        .chronologie-card,
        .cinquantenaire,
        .mission-objectif,
        .evolution-card,
        .statut-contenu,
        .partenaire-card,
        .mission-card,
        .enseignement-activites,
        .enseignement-stages,
        .enseignement-methodes,
        .enseignement-personnel,
        .enseignement-evaluation,
        .enseignement-organisation,
        .information-bloc,
        .information-note,
        .histoire-cta
    `);

    // Préparation des éléments animés

    elements.forEach((element, index) => {

        element.classList.add("reveal");

        if (
            element.classList.contains("chronologie-card") ||
            element.classList.contains("evolution-card") ||
            element.classList.contains("mission-card") ||
            element.classList.contains("partenaire-card")
        ) {
            element.style.transitionDelay = `${(index % 3) * 100}ms`;
        }

    });

    // Déclenchement des animations pendant le défilement

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0.12
        });

        elements.forEach(element => {
            observer.observe(element);
        });

    } else {

        elements.forEach(element => {
            element.classList.add("visible");
        });

    }


    /* =====================================
       2. MENU HAMBURGER RESPONSIVE
    ===================================== */

    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.querySelector(".nav-links");

    if (menuToggle && navLinks) {

        // Ouvrir et fermer le menu

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("active");

            menuToggle.innerHTML = isOpen ? "✕" : "☰";

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Fermer le menu" : "Ouvrir le menu"
            );

        });


        // Fermer le menu après un clic sur un lien

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("active");

                menuToggle.innerHTML = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute(
                    "aria-label",
                    "Ouvrir le menu"
                );

            });

        });


        // Fermer le menu lorsqu'on repasse sur ordinateur

        window.addEventListener("resize", () => {

            if (window.innerWidth > 700) {

                navLinks.classList.remove("active");

                menuToggle.innerHTML = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute(
                    "aria-label",
                    "Ouvrir le menu"
                );

            }

        });

    }

});

document.addEventListener("DOMContentLoaded", () => {

    const logos = document.querySelectorAll(".logo");

    logos.forEach((logo) => {

        const image = logo.querySelector("img");

        if (!image) return;

        // Animation à l'apparition
        logo.classList.add("logo-visible");

        // Vérification du chargement de l'image
        image.addEventListener("error", () => {
            console.error("Impossible de charger le logo du Village du Bénin.");
        });

        // Effet au survol
        logo.addEventListener("mouseenter", () => {
            image.style.transform = "scale(1.05)";
        });

        logo.addEventListener("mouseleave", () => {
            image.style.transform = "scale(1)";
        });

    });

});



/* =========================================
   VILLAGE DU BÉNIN
   JAVASCRIPT — VIE ÉTUDIANTE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // 1. MENU MOBILE

    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("active");

            menuToggle.textContent = isOpen ? "✕" : "☰";
            menuToggle.setAttribute("aria-expanded", isOpen);

        });

        // Fermer le menu après un clic sur un lien

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("active");
                menuToggle.textContent = "☰";
                menuToggle.setAttribute("aria-expanded", "false");

            });

        });

        // Fermer le menu avec la touche Échap

        document.addEventListener("keydown", event => {

            if (event.key === "Escape") {

                navLinks.classList.remove("active");
                menuToggle.textContent = "☰";
                menuToggle.setAttribute("aria-expanded", "false");

            }

        });

    }


    // 2. ANIMATIONS AU DÉFILEMENT

    const revealElements = document.querySelectorAll(".reveal");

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

        revealElements.forEach(element => {
            observer.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    // 3. ANNÉE AUTOMATIQUE DANS LE FOOTER

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // 4. FERMER LE MENU LORS D'UN REDIMENSIONNEMENT

    window.addEventListener("resize", () => {

        if (window.innerWidth > 760 && navLinks && menuToggle) {

            navLinks.classList.remove("active");
            menuToggle.textContent = "☰";
            menuToggle.setAttribute("aria-expanded", "false");

        }

    });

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
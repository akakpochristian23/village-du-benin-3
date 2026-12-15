
document.addEventListener("DOMContentLoaded", () => {

    // MENU MOBILE
    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("active");
            menuToggle.classList.toggle("active");
        });

        // Fermer le menu après un clic sur un lien
        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("active");
                menuToggle.classList.remove("active");
            });
        });

        // Fermer avec la touche Échap
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                navLinks.classList.remove("active");
                menuToggle.classList.remove("active");
            }
        });

        // Fermer le menu lors du retour sur grand écran
        window.addEventListener("resize", () => {
            if (window.innerWidth > 768) {
                navLinks.classList.remove("active");
                menuToggle.classList.remove("active");
            }
        });
    }

    // ANIMATIONS AU DÉFILEMENT
    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.15
        });

        revealElements.forEach(element => {
            observer.observe(element);
        });
    } else {
        revealElements.forEach(element => {
            element.classList.add("visible");
        });
    }

    // ANNÉE AUTOMATIQUE DANS LE FOOTER
    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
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
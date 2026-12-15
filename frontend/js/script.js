
document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       1. MENU MOBILE
    ===================================== */

    const menuToggle = document.getElementById("menu-toggle");
    const navigation = document.querySelector(".navigation");
    const navLinks = document.querySelectorAll("#nav-links a");

    function closeMenu() {
        if (!menuToggle || !navigation) return;

        menuToggle.classList.remove("active");
        navigation.classList.remove("open");
        document.body.classList.remove("menu-open");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Ouvrir le menu");
    }

    function openMenu() {
        if (!menuToggle || !navigation) return;

        menuToggle.classList.add("active");
        navigation.classList.add("open");
        document.body.classList.add("menu-open");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Fermer le menu");
    }

    if (menuToggle && navigation) {

        // Ouverture et fermeture du menu
        menuToggle.addEventListener("click", (event) => {
            event.stopPropagation();

            const isOpen = navigation.classList.contains("open");

            if (isOpen) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        // Fermer après sélection d'un lien
        navLinks.forEach(link => {
            link.addEventListener("click", () => {
                closeMenu();
            });
        });

        // Fermer avec la touche Échap
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeMenu();
            }
        });

        // Fermer en cliquant à l'extérieur
        document.addEventListener("click", event => {

            if (
                navigation.classList.contains("open") &&
                !navigation.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeMenu();
            }

        });

        // Fermer le menu lors du retour sur ordinateur
        window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        closeMenu();
    }
});

    }


    /* =====================================
       2. ANIMATIONS AU DÉFILEMENT
    ===================================== */

    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("visible");

                        observer.unobserve(entry.target);
                    }

                });

            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    /* =====================================
       3. ANNÉE AUTOMATIQUE
    ===================================== */

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    /* =====================================
       4. LIEN ACTIF DU MENU
    ===================================== */

    const pageSections = document.querySelectorAll(
        "main section[id]"
    );

    if ("IntersectionObserver" in window && pageSections.length > 0) {

        const sectionObserver = new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        const sectionId = entry.target.id;

                        navLinks.forEach(link => {

                            const href = link.getAttribute("href");

                            link.classList.toggle(
                                "active",
                                href === `#${sectionId}`
                            );

                        });

                    }

                });

            },
            {
                rootMargin: "-30% 0px -60% 0px"
            }
        );

        pageSections.forEach(section => {
            sectionObserver.observe(section);
        });

    }


    /* =====================================
       5. FORMULAIRE DE CONTACT
       ENVOI DIRECT PAR LE BACKEND NODE.JS
    ===================================== */

    const contactForm = document.getElementById("contact-form");
    const formStatus = document.getElementById("form-status");

    if (contactForm) {

        contactForm.addEventListener("submit", async event => {

            event.preventDefault();

            // Vérification des champs obligatoires
            if (!contactForm.checkValidity()) {
                contactForm.reportValidity();
                return;
            }

            const submitButton = contactForm.querySelector(
                'button[type="submit"]'
            );

            const originalButtonText = submitButton
                ? submitButton.innerHTML
                : "";

            // Récupération des informations du formulaire
            const formData = new FormData(contactForm);

            const donnees = {
                nom: formData.get("nom"),
                email: formData.get("email"),
                sujet: formData.get("sujet"),
                message: formData.get("message")
            };

            try {

                // Désactiver le bouton pendant l'envoi
                if (submitButton) {
                    submitButton.disabled = true;
                    submitButton.textContent = "Envoi en cours...";
                }

                if (formStatus) {
                    formStatus.textContent =
                        "Envoi de votre message en cours...";
                }

                // Envoi des données au serveur Node.js
                const response = await fetch(
                    "http://localhost:5000/api/contact",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(donnees)
                    }
                );

                const resultat = await response.json();

                // Vérification de la réponse du serveur
                if (!response.ok) {
                    throw new Error(
                        resultat.message || "Erreur lors de l'envoi."
                    );
                }

                // Confirmation de l'envoi
                if (formStatus) {
                    formStatus.textContent =
                        "Votre message a été envoyé avec succès. Merci de nous avoir contactés !";
                }

                // Vider le formulaire après un envoi réussi
                contactForm.reset();

            } catch (error) {

                console.error("Erreur formulaire :", error);

                if (formStatus) {
                    formStatus.textContent =
                        error.message ||
                        "Une erreur est survenue. Veuillez réessayer.";
                }

            } finally {

                // Réactiver le bouton
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.innerHTML = originalButtonText;
                }

            }

        });

    }


    /* =====================================
       6. PROTECTION DES LIENS EXTERNES
    ===================================== */

    document.querySelectorAll('a[target="_blank"]').forEach(link => {
        link.setAttribute("rel", "noopener noreferrer");
    });


    console.log("Village du Bénin : page d'accueil chargée.");

});


/* =========================================
   7. ANIMATIONS - FORMATIONS LINGUISTIQUES
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const linguistiqueElements = document.querySelectorAll(`
        .linguistique-header,
        .linguistique-card,
        .linguistique-bottom
    `);

    if ("IntersectionObserver" in window) {

        const linguistiqueObserver = new IntersectionObserver(
            (entries) => {

                entries.forEach((entry) => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("linguistique-visible");

                        linguistiqueObserver.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.15
            }
        );

        linguistiqueElements.forEach((element, index) => {

            if (element.classList.contains("linguistique-card")) {
                element.style.transitionDelay = `${index * 0.15}s`;
            }

            linguistiqueObserver.observe(element);

        });

    } else {

        linguistiqueElements.forEach(element => {
            element.classList.add("linguistique-visible");
        });

    }

});

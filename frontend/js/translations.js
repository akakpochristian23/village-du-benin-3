
/* =========================================
   AU VILLAGE DU BÉNIN
   SYSTÈME DE TRADUCTION FR / EN
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    let currentLanguage = localStorage.getItem("vb-language") || "fr";

    let translations = {};

    /* CHARGEMENT DES TRADUCTIONS */

    async function loadTranslations(language) {
        try {
            const response = await fetch(
                `/frontend/translations/${language}.json`
            );

            if (!response.ok) {
                throw new Error("Fichier de traduction introuvable");
            }

            translations = await response.json();

            currentLanguage = language;

            document.documentElement.lang = language;

            localStorage.setItem("vb-language", language);

            applyTranslations();

        } catch (error) {
            console.error("Erreur de traduction :", error);
        }
    }

    /* APPLICATION DES TRADUCTIONS */

    function applyTranslations() {
        document.querySelectorAll("[data-i18n]").forEach(element => {

            const key = element.getAttribute("data-i18n");

            if (translations[key] !== undefined) {
                element.textContent = translations[key];
            }

        });

        document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {

            const key = element.getAttribute("data-i18n-placeholder");

            if (translations[key] !== undefined) {
                element.placeholder = translations[key];
            }

        });

        document.querySelectorAll("[data-language]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.language === currentLanguage
            );
        });
    }

    /* CHANGEMENT DE LANGUE */

    document.addEventListener("click", event => {

        const button = event.target.closest("[data-language]");

        if (!button) return;

        const language = button.dataset.language;

        if (language === "fr" || language === "en") {
            loadTranslations(language);
        }

    });

    /* LANGUE INITIALE */

    await loadTranslations(currentLanguage);

    

});

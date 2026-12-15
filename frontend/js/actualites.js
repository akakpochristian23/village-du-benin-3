
/* =========================================
   VILLAGE DU BÉNIN
   ACTUALITÉS PUBLIQUES
   Connexion à l'API MongoDB
   Gestion des images téléversées
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "http://localhost:5000/api/actualites";
    const API_ORIGIN = new URL(API_URL).origin;

    let actualites = [];
    let filtreActif = "all";

    // =====================================
    // ELEMENTS HTML
    // =====================================

    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.querySelector(".nav-links");

    const newsGrid = document.getElementById("news-grid");
    const newsFilters = document.getElementById("news-filters");
    const searchInput = document.getElementById("news-search");
    const newsCounter = document.getElementById("news-counter");
    const noResults = document.getElementById("no-results");

    const featuredSection = document.getElementById("featured-section");
    const featuredImage = document.getElementById("featured-image");
    const featuredCategory = document.getElementById("featured-category");
    const featuredDate = document.getElementById("featured-date");
    const featuredTitle = document.getElementById("featured-title");
    const featuredDescription = document.getElementById("featured-description");
    const featuredButton = document.getElementById("featured-read-more");

    const modal = document.getElementById("article-modal");
    const modalClose = document.getElementById("modal-close");
    const modalImage = document.getElementById("modal-image");
    const modalCategory = document.getElementById("modal-category");
    const modalTitle = document.getElementById("modal-title");
    const modalDescription = document.getElementById("modal-description");

    let elementPrecedent = null;


    // =====================================
    // MENU HAMBURGER
    // =====================================

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const ouvert = navLinks.classList.toggle("active");

            menuToggle.textContent = ouvert ? "✕" : "☰";

            menuToggle.setAttribute(
                "aria-expanded",
                String(ouvert)
            );

        });

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("active");
                menuToggle.textContent = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

            });

        });

        window.addEventListener("resize", () => {

            if (window.innerWidth > 700) {

                navLinks.classList.remove("active");
                menuToggle.textContent = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

            }

        });

    }


    // =====================================
    // GESTION ET SECURISATION DES IMAGES
    // =====================================

    function urlImageValide(url) {

        if (!url || typeof url !== "string") {
            return "";
        }

        url = url.trim();

        try {

            // Adresse complète HTTP ou HTTPS.
            const adresse = new URL(url);

            if (
                adresse.protocol === "https:" ||
                adresse.protocol === "http:"
            ) {
                return adresse.href;
            }

        } catch (error) {

            // Adresse relative provenant du backend.
            if (url.startsWith("/uploads/")) {

                return new URL(url, API_ORIGIN).href;

            }

            // Accepter également un chemin relatif sans slash initial.
            if (url.startsWith("uploads/")) {

                return new URL(url, API_ORIGIN + "/").href;

            }

        }

        return "";

    }


    // =====================================
    // FORMATAGE DES DATES
    // =====================================

    function formaterDate(date) {

        if (!date) {
            return "Date non renseignée";
        }

        const valeur = new Date(date);

        if (isNaN(valeur.getTime())) {
            return "Date non renseignée";
        }

        return valeur.toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

    }


    // =====================================
    // TRANSFORMATION DES CATEGORIES
    // =====================================

    function normaliserCategorie(categorie) {

        return String(categorie || "actualite")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

    }


    // =====================================
    // CREATION D'UN ELEMENT HTML
    // =====================================

    function creerElement(tag, classe, texte) {

        const element = document.createElement(tag);

        if (classe) {
            element.className = classe;
        }

        if (texte !== undefined && texte !== null) {
            element.textContent = texte;
        }

        return element;

    }


    // =====================================
    // CHARGEMENT DES ACTUALITES
    // =====================================

    async function chargerActualites() {

        if (newsGrid) {
            newsGrid.innerHTML = "<p>Chargement des actualités...</p>";
        }

        try {

            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error(
                    "Impossible de récupérer les actualités."
                );
            }

            const data = await response.json();

            const liste = Array.isArray(data)
                ? data
                : data.actualites;

            if (!Array.isArray(liste)) {
                throw new Error(
                    "Le format des données reçues est incorrect."
                );
            }

            // Conserver uniquement les actualités publiées.
            actualites = liste.filter(article => {

                return article.publie === true ||
                       article.publie === "true";

            });

            // Trier les actualités de la plus récente à la plus ancienne.
            actualites.sort((a, b) => {

                const dateA = new Date(a.createdAt || 0).getTime();
                const dateB = new Date(b.createdAt || 0).getTime();

                return dateB - dateA;

            });

            genererFiltres();
            afficherAlaUne();
            afficherCartes();
            appliquerFiltres();

        } catch (error) {

            console.error("Erreur actualités :", error);

            if (newsGrid) {

                newsGrid.innerHTML = "";

                newsGrid.appendChild(
                    creerElement(
                        "p",
                        "",
                        "Les actualités ne sont pas disponibles pour le moment."
                    )
                );

            }

            if (featuredSection) {
                featuredSection.hidden = true;
            }

            if (newsCounter) {
                newsCounter.textContent = "Indisponible";
            }

        }

    }


    // =====================================
    // ACTUALITE A LA UNE
    // =====================================

    function afficherAlaUne() {

        if (!featuredSection) return;

        if (actualites.length === 0) {

            featuredSection.hidden = true;
            return;

        }

        const article = actualites[0];

        featuredSection.hidden = false;

        if (featuredTitle) {
            featuredTitle.textContent =
                article.titre || "Actualité du Village du Bénin";
        }

        if (featuredCategory) {
            featuredCategory.textContent =
                article.categorie || "Actualité";
        }

        if (featuredDate) {
            featuredDate.textContent =
                "PUBLIÉ LE " +
                formaterDate(article.createdAt).toUpperCase();
        }

        if (featuredDescription) {
            featuredDescription.textContent =
                article.contenu || "";
        }

        // Affichage de l'image depuis le backend.
        if (featuredImage) {

            const image = urlImageValide(article.image);

            if (image) {

                featuredImage.src = image;
                featuredImage.alt =
                    article.titre || "Actualité à la une";

                featuredImage.style.display = "block";

                featuredImage.onerror = () => {

                    console.error(
                        "Impossible de charger l'image à la une :",
                        image
                    );

                    featuredImage.style.display = "none";

                };

            } else {

                featuredImage.removeAttribute("src");
                featuredImage.style.display = "none";

            }

        }

        if (featuredButton) {

            featuredButton.onclick = () => {
                ouvrirArticle(article, featuredButton);
            };

        }

    }


    // =====================================
    // GENERATION DES FILTRES
    // =====================================

    function genererFiltres() {

        if (!newsFilters) return;

        newsFilters.innerHTML = "";

        const boutonToutes = creerElement(
            "button",
            "filter-btn active",
            "Toutes"
        );

        boutonToutes.type = "button";
        boutonToutes.dataset.filter = "all";

        newsFilters.appendChild(boutonToutes);

        const categories = [
            ...new Set(
                actualites.map(article =>
                    article.categorie || "Actualité"
                )
            )
        ];

        categories.sort((a, b) => a.localeCompare(b, "fr"));

        categories.forEach(categorie => {

            const bouton = creerElement(
                "button",
                "filter-btn",
                categorie
            );

            bouton.type = "button";

            bouton.dataset.filter =
                normaliserCategorie(categorie);

            newsFilters.appendChild(bouton);

        });

        filtreActif = "all";

    }


    // =====================================
    // CREATION DES CARTES
    // =====================================

    function afficherCartes() {

        if (!newsGrid) return;

        newsGrid.innerHTML = "";

        // La première actualité est affichée à la une.
        const autresActualites = actualites.slice(1);

        if (autresActualites.length === 0) {

            const message = creerElement(
                "p",
                "empty-news-message",
                actualites.length === 0
                    ? "Aucune actualité publiée pour le moment."
                    : "Découvrez notre actualité à la une ci-dessus."
            );

            newsGrid.appendChild(message);

            return;

        }

        autresActualites.forEach(article => {

            const carte = creerElement("article", "news-card");

            carte.dataset.category =
                normaliserCategorie(article.categorie);

            carte.dataset.title = article.titre || "";
            carte.dataset.content = article.contenu || "";


            // IMAGE DE LA CARTE

            const imageContainer = creerElement(
                "div",
                "news-image"
            );

            const imageUrl = urlImageValide(article.image);

            if (imageUrl) {

                const image = document.createElement("img");

                image.src = imageUrl;
                image.alt = article.titre || "Image actualité";
                image.loading = "lazy";

                image.onerror = () => {

                    console.error(
                        "Erreur de chargement de l'image :",
                        imageUrl
                    );

                    imageContainer.classList.add("no-image");
                    image.remove();

                };

                imageContainer.appendChild(image);

            } else {

                imageContainer.classList.add("no-image");

            }

            const categorieImage = creerElement(
                "span",
                "news-category",
                article.categorie || "Actualité"
            );

            imageContainer.appendChild(categorieImage);

            carte.appendChild(imageContainer);


            // CONTENU DE LA CARTE

            const contenu = creerElement(
                "div",
                "news-content"
            );

            const date = creerElement(
                "span",
                "news-date",
                formaterDate(article.createdAt)
            );

            const titre = creerElement(
                "h3",
                "",
                article.titre || "Sans titre"
            );

            const extrait = creerElement(
                "p",
                "",
                article.contenu || ""
            );

            if (article.contenu && article.contenu.length > 160) {

                extrait.textContent =
                    article.contenu.substring(0, 160).trim() + "...";

            }

            const bouton = creerElement(
                "button",
                "read-more"
            );

            bouton.type = "button";

            bouton.appendChild(
                document.createTextNode("Lire l'article ")
            );

            bouton.appendChild(
                creerElement("span", "", "→")
            );

            bouton.addEventListener("click", () => {
                ouvrirArticle(article, bouton);
            });

            contenu.appendChild(date);
            contenu.appendChild(titre);
            contenu.appendChild(extrait);
            contenu.appendChild(bouton);

            carte.appendChild(contenu);

            newsGrid.appendChild(carte);

        });

    }


    // =====================================
    // RECHERCHE ET FILTRES
    // =====================================

    function appliquerFiltres() {

        const recherche = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        if (!newsGrid) return;

        const cartes = newsGrid.querySelectorAll(".news-card");

        let nombreVisible = 0;

        cartes.forEach(carte => {

            const categorie = carte.dataset.category || "";

            const titre = (
                carte.dataset.title || ""
            ).toLowerCase();

            const contenu = (
                carte.dataset.content || ""
            ).toLowerCase();

            const correspondCategorie =
                filtreActif === "all" ||
                categorie === filtreActif;

            const correspondRecherche =
                titre.includes(recherche) ||
                contenu.includes(recherche);

            const visible =
                correspondCategorie && correspondRecherche;

            carte.hidden = !visible;

            if (visible) {
                nombreVisible++;
            }

        });


        // Vérification de l'actualité à la une.

        let uneVisible = false;

        if (actualites.length > 0) {

            const une = actualites[0];

            const categorieUne =
                normaliserCategorie(une.categorie);

            const titreUne =
                (une.titre || "").toLowerCase();

            const contenuUne =
                (une.contenu || "").toLowerCase();

            const categorieCorrespond =
                filtreActif === "all" ||
                categorieUne === filtreActif;

            const rechercheCorrespond =
                titreUne.includes(recherche) ||
                contenuUne.includes(recherche);

            uneVisible =
                categorieCorrespond && rechercheCorrespond;

            if (featuredSection) {
                featuredSection.hidden = !uneVisible;
            }

        }

        const totalVisible =
            nombreVisible + (uneVisible ? 1 : 0);

        if (newsCounter) {

            newsCounter.textContent =
                `${totalVisible} actualité${totalVisible > 1 ? "s" : ""}`;

        }

        if (noResults) {
            noResults.hidden = totalVisible !== 0;
        }

    }


    // =====================================
    // EVENEMENTS DES FILTRES
    // =====================================

    if (newsFilters) {

        newsFilters.addEventListener("click", event => {

            const bouton = event.target.closest(".filter-btn");

            if (!bouton) return;

            newsFilters.querySelectorAll(".filter-btn").forEach(btn => {
                btn.classList.remove("active");
            });

            bouton.classList.add("active");

            filtreActif = bouton.dataset.filter;

            appliquerFiltres();

        });

    }


    // =====================================
    // EVENEMENT DE RECHERCHE
    // =====================================

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            appliquerFiltres
        );

    }


    // =====================================
    // OUVERTURE D'UN ARTICLE
    // =====================================

    function ouvrirArticle(article, bouton) {

        if (!modal || !article) return;

        elementPrecedent = bouton;

        if (modalTitle) {
            modalTitle.textContent =
                article.titre || "Actualité";
        }

        if (modalCategory) {
            modalCategory.textContent =
                article.categorie || "Actualité";
        }

        if (modalDescription) {
            modalDescription.textContent =
                article.contenu || "";
        }


        // Image de l'article dans la fenêtre modale.

        if (modalImage) {

            const image = urlImageValide(article.image);

            if (image) {

                modalImage.src = image;

                modalImage.alt =
                    article.titre || "Image actualité";

                modalImage.style.display = "block";

                modalImage.onerror = () => {

                    console.error(
                        "Impossible de charger l'image de l'article :",
                        image
                    );

                    modalImage.style.display = "none";

                };

            } else {

                modalImage.removeAttribute("src");
                modalImage.style.display = "none";

            }

        }

        modal.classList.add("open");

        modal.setAttribute("aria-hidden", "false");

        document.body.classList.add("modal-open");

        if (modalClose) {
            modalClose.focus();
        }

    }


    // =====================================
    // FERMETURE DE L'ARTICLE
    // =====================================

    function fermerArticle() {

        if (!modal || !modal.classList.contains("open")) {
            return;
        }

        modal.classList.remove("open");

        modal.setAttribute("aria-hidden", "true");

        document.body.classList.remove("modal-open");

        if (
            elementPrecedent &&
            typeof elementPrecedent.focus === "function"
        ) {
            elementPrecedent.focus();
        }

        elementPrecedent = null;

    }


    if (modalClose) {

        modalClose.addEventListener(
            "click",
            fermerArticle
        );

    }

    if (modal) {

        modal.querySelectorAll("[data-close-modal]").forEach(element => {

            element.addEventListener(
                "click",
                fermerArticle
            );

        });

    }

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            fermerArticle();
        }

    });


    // =====================================
    // ANIMATIONS AU DEFILEMENT
    // =====================================

    function initialiserAnimations() {

        const elements = document.querySelectorAll(`
            .section-heading,
            .featured-article,
            .news-card,
            .events-card,
            .cta-content
        `);

        elements.forEach((element, index) => {

            element.classList.add("reveal");

            if (element.classList.contains("news-card")) {

                element.style.transitionDelay =
                    `${(index % 3) * 120}ms`;

            }

        });

        if ("IntersectionObserver" in window) {

            const observer = new IntersectionObserver(
                (entries, observerInstance) => {

                    entries.forEach(entry => {

                        if (entry.isIntersecting) {

                            entry.target.classList.add("visible");

                            observerInstance.unobserve(entry.target);

                        }

                    });

                },
                {
                    threshold: 0.12
                }
            );

            elements.forEach(element => {
                observer.observe(element);
            });

        } else {

            elements.forEach(element => {
                element.classList.add("visible");
            });

        }

    }


    // =====================================
    // ANIMATION DU LOGO
    // =====================================

    const logo = document.querySelector(".logo");
    const imageLogo = document.querySelector(".logo img");

    if (logo && imageLogo) {

        logo.style.opacity = "0";
        logo.style.transform = "translateY(-10px)";

        requestAnimationFrame(() => {

            logo.style.transition =
                "opacity 0.8s ease, transform 0.8s ease";

            logo.style.opacity = "1";
            logo.style.transform = "translateY(0)";

        });

        imageLogo.addEventListener("error", () => {

            console.error(
                "Impossible de charger le logo du Village du Bénin."
            );

            imageLogo.alt = "Logo indisponible";

        });

        logo.addEventListener("click", () => {

            logo.classList.add("logo-clique");

            setTimeout(() => {

                logo.classList.remove("logo-clique");

            }, 300);

        });

    }


    // =====================================
    // ANNEE AUTOMATIQUE DU FOOTER
    // =====================================

    const footerText = document.querySelector(".footer-bottom p");

    if (footerText) {

        footerText.textContent =
            `© ${new Date().getFullYear()} Village du Bénin. Tous droits réservés.`;

    }


    // =====================================
    // INITIALISATION
    // =====================================

    chargerActualites();

    initialiserAnimations();

});

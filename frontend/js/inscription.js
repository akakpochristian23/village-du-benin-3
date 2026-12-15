
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // LISTE DES PAYS DU MONDE
    // ==========================================

    const paysDuMonde = [
        "Afghanistan", "Afrique du Sud", "Albanie", "Algérie",
        "Allemagne", "Andorre", "Angola", "Antigua-et-Barbuda",
        "Arabie saoudite", "Argentine", "Arménie", "Australie",
        "Autriche", "Azerbaïdjan", "Bahamas", "Bahreïn",
        "Bangladesh", "Barbade", "Belgique", "Belize",
        "Bénin", "Bhoutan", "Biélorussie", "Birmanie",
        "Bolivie", "Bosnie-Herzégovine", "Botswana", "Brésil",
        "Brunei", "Bulgarie", "Burkina Faso", "Burundi",
        "Cambodge", "Cameroun", "Canada", "Cap-Vert",
        "Chili", "Chine", "Chypre", "Colombie",
        "Comores", "Congo", "Corée du Nord", "Corée du Sud",
        "Costa Rica", "Côte d'Ivoire", "Croatie", "Cuba",
        "Danemark", "Djibouti", "Dominique", "Égypte",
        "Émirats arabes unis", "Équateur", "Érythrée", "Espagne",
        "Estonie", "Eswatini", "États-Unis", "Éthiopie",
        "Fidji", "Finlande", "France", "Gabon",
        "Gambie", "Géorgie", "Ghana", "Grèce",
        "Grenade", "Guatemala", "Guinée", "Guinée-Bissau",
        "Guinée équatoriale", "Guyana", "Haïti", "Honduras",
        "Hongrie", "Îles Marshall", "Îles Salomon", "Inde",
        "Indonésie", "Irak", "Iran", "Irlande",
        "Islande", "Israël", "Italie", "Jamaïque",
        "Japon", "Jordanie", "Kazakhstan", "Kenya",
        "Kirghizistan", "Kiribati", "Koweït", "Laos",
        "Lesotho", "Lettonie", "Liban", "Liberia",
        "Libye", "Liechtenstein", "Lituanie", "Luxembourg",
        "Macédoine du Nord", "Madagascar", "Malaisie", "Malawi",
        "Maldives", "Mali", "Malte", "Maroc",
        "Maurice", "Mauritanie", "Mexique", "Micronésie",
        "Moldavie", "Monaco", "Mongolie", "Monténégro",
        "Mozambique", "Namibie", "Nauru", "Népal",
        "Nicaragua", "Niger", "Nigeria", "Norvège",
        "Nouvelle-Zélande", "Oman", "Ouganda", "Ouzbékistan",
        "Pakistan", "Palaos", "Palestine", "Panama",
        "Papouasie-Nouvelle-Guinée", "Paraguay", "Pays-Bas", "Pérou",
        "Philippines", "Pologne", "Portugal", "Qatar",
        "République centrafricaine", "République démocratique du Congo",
        "République dominicaine", "Roumanie", "Royaume-Uni",
        "Russie", "Rwanda", "Saint-Christophe-et-Niévès",
        "Sainte-Lucie", "Saint-Marin", "Saint-Vincent-et-les-Grenadines",
        "Salvador", "Samoa", "Sao Tomé-et-Principe",
        "Sénégal", "Serbie", "Seychelles", "Sierra Leone",
        "Singapour", "Slovaquie", "Slovénie", "Somalie",
        "Soudan", "Soudan du Sud", "Sri Lanka", "Suède",
        "Suisse", "Suriname", "Syrie", "Tadjikistan",
        "Tanzanie", "Tchad", "Tchéquie", "Thaïlande",
        "Timor oriental", "Togo", "Tonga", "Trinité-et-Tobago",
        "Tunisie", "Turkménistan", "Turquie", "Tuvalu",
        "Ukraine", "Uruguay", "Vanuatu", "Vatican",
        "Venezuela", "Viêt Nam", "Yémen", "Zambie",
        "Zimbabwe"
    ];

    paysDuMonde.sort((a, b) => a.localeCompare(b, "fr"));

    const selectPays = document.getElementById("pro-pays");
    const selectPaysOrigine = document.getElementById("pays-origine");

    if (selectPays) {
        selectPays.innerHTML = '<option value="">-- Choisir un pays --</option>';

        paysDuMonde.forEach(pays => {
            const option = document.createElement("option");
            option.value = pays;
            option.textContent = pays;
            selectPays.appendChild(option);
        });
    }

    if (selectPaysOrigine) {
        selectPaysOrigine.innerHTML =
            '<option value="">-- Choisir le pays d\'origine --</option>';

        paysDuMonde.forEach(pays => {
            const option = document.createElement("option");
            option.value = pays;
            option.textContent = pays;
            selectPaysOrigine.appendChild(option);
        });
    }

    // ==========================================
    // 1. RÉCUPÉRATION DES ÉLÉMENTS
    // ==========================================

    const choixProfessionnel = document.getElementById("type-professionnelle");
    const choixLinguistique = document.getElementById("type-linguistique");

    const formulaireProfessionnel = document.getElementById("formulaire-professionnel");
    const formulaireLinguistique = document.getElementById("formulaire-linguistique");

    const retourProfessionnel = document.getElementById("retour-choix-pro");
    const retourLinguistique = document.getElementById("retour-choix-linguistique");

    const cartesChoix = document.querySelector(".choix-type-inscription");
    const carteInscription = document.querySelector(".carte-inscription");

    const zoneRecapitulatif = document.getElementById("zone-recapitulatif");
    const contenuRecapitulatif = document.getElementById("contenu-recapitulatif");

    const boutonModifier = document.getElementById("modifier-informations");
    const boutonConfirmer = document.getElementById("confirmer-envoi");

    const dateArrivee = document.getElementById("date-arrivee");
    const dateDepart = document.getElementById("date-depart");
    const dureeSejour = document.getElementById("duree-sejour");

    // Champ e-mail de l'encadreur
    const encadrantEmail = document.getElementById("encadrant-email");

    let typeEnCours = null;
    let donneesEnAttente = null;

    // ==========================================
    // 2. OUTILS DE VALIDATION
    // ==========================================

    const regexNom = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;

    // Format de l'adresse e-mail
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function definirErreur(champ, message) {
        champ.setCustomValidity(message);
    }

    function effacerErreur(champ) {
        champ.setCustomValidity("");
    }

    function verifierNom(champ, libelle, minimum, maximum, obligatoire = true) {

        const valeur = champ.value.trim();

        effacerErreur(champ);

        if (!valeur && !obligatoire) return true;

        if (!valeur) {
            definirErreur(champ, `Le champ ${libelle} est obligatoire.`);
            return false;
        }

        if (valeur.length < minimum || valeur.length > maximum) {
            definirErreur(
                champ,
                `${libelle} doit contenir entre ${minimum} et ${maximum} caractères.`
            );
            return false;
        }

        if (!regexNom.test(valeur)) {
            definirErreur(
                champ,
                `${libelle} doit contenir uniquement des lettres, espaces, apostrophes ou traits d'union.`
            );
            return false;
        }

        return true;
    }

    // ==========================================
    // VALIDATION DE L'E-MAIL DE L'ENCADREUR
    // ==========================================

    function verifierEmailEncadrant() {

        const email = encadrantEmail.value.trim();

        effacerErreur(encadrantEmail);

        if (!email) {
            definirErreur(
                encadrantEmail,
                "L'adresse e-mail de l'encadreur est obligatoire."
            );

            return false;
        }

        if (email.length > 100) {
            definirErreur(
                encadrantEmail,
                "L'adresse e-mail ne doit pas dépasser 100 caractères."
            );

            return false;
        }

        if (/\s/.test(email)) {
            definirErreur(
                encadrantEmail,
                "Les espaces ne sont pas autorisés dans une adresse e-mail."
            );

            return false;
        }

        if (!regexEmail.test(email)) {
            definirErreur(
                encadrantEmail,
                "Veuillez saisir une adresse e-mail valide, par exemple : encadreur@gmail.com."
            );

            return false;
        }

        if (!encadrantEmail.validity.valid) {
            definirErreur(
                encadrantEmail,
                "Veuillez vérifier le format de votre adresse e-mail."
            );

            return false;
        }

        return true;
    }

    // Vérification pendant la saisie
    encadrantEmail.addEventListener("input", () => {

        // Supprimer les espaces automatiquement
        encadrantEmail.value = encadrantEmail.value.replace(/\s/g, "");

        effacerErreur(encadrantEmail);

        if (encadrantEmail.value && !regexEmail.test(encadrantEmail.value)) {
            definirErreur(
                encadrantEmail,
                "Veuillez saisir une adresse e-mail valide."
            );
        }
    });

    // Vérification lorsque l'utilisateur quitte le champ
    encadrantEmail.addEventListener("blur", () => {

        verifierEmailEncadrant();
        encadrantEmail.reportValidity();

    });

    // ==========================================
    // 3. VALIDATION DU FORMULAIRE PROFESSIONNEL
    // ==========================================

    function validerProfessionnel() {

        const nom = document.getElementById("pro-nom");
        const prenom = document.getElementById("pro-prenom");
        const naissance = document.getElementById("pro-date-naissance");
        const lieuNaissance = document.getElementById("pro-lieu-naissance");
        const nationalite = document.getElementById("pro-nationalite");
        const pays = document.getElementById("pro-pays");
        const telephone = document.getElementById("pro-telephone");
        const etablissement = document.getElementById("dernier-etablissement");
        const diplome = document.getElementById("dernier-diplome");
        const anneeDiplome = document.getElementById("annee-diplome");

        verifierNom(nom, "Le nom", 2, 50);
        verifierNom(prenom, "Le prénom", 2, 80);
        verifierNom(lieuNaissance, "Le lieu de naissance", 2, 100, false);
        verifierNom(nationalite, "La nationalité", 2, 60);
        verifierNom(pays, "Le pays", 2, 60);

        // Date de naissance
        effacerErreur(naissance);

        if (naissance.value && naissance.value > dateDuJour()) {
            definirErreur(
                naissance,
                "La date de naissance ne peut pas être dans le futur."
            );
        }

        // Téléphone
        effacerErreur(telephone);

        const numero = telephone.value.trim();
        const nombreChiffres = numero.replace(/\D/g, "").length;

        if (numero && !/^[0-9+\s-]+$/.test(numero)) {
            definirErreur(
                telephone,
                "Le téléphone contient des caractères non autorisés."
            );
        } else if (nombreChiffres < 8 || nombreChiffres > 15) {
            definirErreur(
                telephone,
                "Le numéro doit contenir entre 8 et 15 chiffres."
            );
        }

        // Établissement
        effacerErreur(etablissement);

        if (
            etablissement.value.trim().length < 2 ||
            etablissement.value.trim().length > 150
        ) {
            definirErreur(
                etablissement,
                "Le dernier établissement doit contenir entre 2 et 150 caractères."
            );
        }

        // Dernier diplôme : facultatif
        effacerErreur(diplome);

        if (
            diplome.value.trim() &&
            (
                diplome.value.trim().length < 2 ||
                diplome.value.trim().length > 100
            )
        ) {
            definirErreur(
                diplome,
                "Le diplôme doit contenir entre 2 et 100 caractères."
            );
        }

        // Année du diplôme : facultative
        effacerErreur(anneeDiplome);

        if (anneeDiplome.value) {

            const annee = Number(anneeDiplome.value);

            if (
                !Number.isInteger(annee) ||
                annee < 1950 ||
                annee > new Date().getFullYear()
            ) {
                definirErreur(
                    anneeDiplome,
                    "Veuillez saisir une année comprise entre 1950 et l'année actuelle."
                );
            }
        }

        return formulaireProfessionnel.reportValidity();
    }

    // ==========================================
    // 4. VALIDATION DU FORMULAIRE LINGUISTIQUE
    // ==========================================

    function validerLinguistique() {

        const nom = document.getElementById("encadrant-nom");
        const prenom = document.getElementById("encadrant-prenom");
        const paysOrigine = document.getElementById("pays-origine");
        const etablissement = document.getElementById("etablissement");
        const effectif = document.getElementById("effectif-etudiants");
        const details = document.getElementById("details-hebergement");

        verifierNom(nom, "Le nom de l'encadreur", 2, 50);
        verifierNom(prenom, "Le prénom de l'encadreur", 2, 80);
        verifierNom(paysOrigine, "Le pays d'origine", 2, 60);

        // E-mail de l'encadreur
        verifierEmailEncadrant();

        // Établissement d'origine
        effacerErreur(etablissement);

        const nomEtablissement = etablissement.value.trim();

        if (nomEtablissement.length < 2 || nomEtablissement.length > 150) {
            definirErreur(
                etablissement,
                "L'établissement doit contenir entre 2 et 150 caractères."
            );
        }

        // Effectif total
        effacerErreur(effectif);

        if (
            !Number.isInteger(Number(effectif.value)) ||
            Number(effectif.value) < 1
        ) {
            definirErreur(
                effectif,
                "L'effectif doit être un nombre entier supérieur ou égal à 1."
            );
        }

        // Dates du séjour
        effacerErreur(dateArrivee);
        effacerErreur(dateDepart);

        if (!dateArrivee.value || dateArrivee.value < dateDuJour()) {
            definirErreur(
                dateArrivee,
                "Veuillez choisir une date d'arrivée valide, aujourd'hui ou ultérieure."
            );
        }

        if (
            !dateDepart.value ||
            dateDepart.value <= dateArrivee.value
        ) {
            definirErreur(
                dateDepart,
                "La date de départ doit être postérieure à la date d'arrivée."
            );
        }

        // Précisions sur l'hébergement : facultatives
        effacerErreur(details);

        if (
            details.value.trim() &&
            (
                details.value.trim().length < 10 ||
                details.value.trim().length > 500
            )
        ) {
            definirErreur(
                details,
                "Les précisions doivent contenir entre 10 et 500 caractères."
            );
        }

        return formulaireLinguistique.reportValidity();
    }

    // ==========================================
    // 5. DATE DU JOUR ET LIMITES DYNAMIQUES
    // ==========================================

    function dateDuJour() {

        const maintenant = new Date();

        const annee = maintenant.getFullYear();
        const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
        const jour = String(maintenant.getDate()).padStart(2, "0");

        return `${annee}-${mois}-${jour}`;
    }

    dateArrivee.min = dateDuJour();
    dateDepart.min = dateDuJour();

    const naissance = document.getElementById("pro-date-naissance");
    naissance.max = dateDuJour();

    const anneeDiplome = document.getElementById("annee-diplome");

    if (anneeDiplome) {
        anneeDiplome.max = new Date().getFullYear();
    }

    // Retirer les anciennes erreurs lors de la modification
    document.querySelectorAll(
        "#formulaire-professionnel input, #formulaire-professionnel select, " +
        "#formulaire-linguistique input, #formulaire-linguistique select, " +
        "#formulaire-linguistique textarea"
    ).forEach(champ => {

        champ.addEventListener("input", () => {

            // L'e-mail possède son propre système de validation
            if (champ.id === "encadrant-email") return;

            effacerErreur(champ);

            if (champ.id === "pro-nom") {
                verifierNom(champ, "Le nom", 2, 50);
            }

            if (champ.id === "pro-prenom") {
                verifierNom(champ, "Le prénom", 2, 80);
            }

            if (champ.id === "pro-telephone") {

                const chiffres = champ.value.replace(/\D/g, "").length;

                if (chiffres < 8 || chiffres > 15) {
                    definirErreur(
                        champ,
                        "Le numéro doit contenir entre 8 et 15 chiffres."
                    );
                } else if (!/^[0-9+\s-]+$/.test(champ.value.trim())) {
                    definirErreur(
                        champ,
                        "Le téléphone contient des caractères non autorisés."
                    );
                }
            }
        });

        champ.addEventListener("blur", () => {

            if (champ.id === "pro-nom") {
                verifierNom(champ, "Le nom", 2, 50);
            }

            if (champ.id === "pro-prenom") {
                verifierNom(champ, "Le prénom", 2, 80);
            }

            champ.reportValidity();
        });
    });

    // ==========================================
    // 6. CALCUL DE LA DURÉE DU SÉJOUR
    // ==========================================

    function calculerDureeSejour() {

        const arrivee = dateArrivee.value;
        const depart = dateDepart.value;

        if (!arrivee || !depart) {
            dureeSejour.value = "";
            effacerErreur(dateDepart);
            return;
        }

        const date1 = new Date(arrivee + "T00:00:00");
        const date2 = new Date(depart + "T00:00:00");

        const jours = Math.round(
            (date2 - date1) / (1000 * 60 * 60 * 24)
        );

        if (jours <= 0) {

            dureeSejour.value = "Date de départ invalide";

            definirErreur(
                dateDepart,
                "La date de départ doit être postérieure à la date d'arrivée."
            );

            return;
        }

        effacerErreur(dateDepart);

        dureeSejour.value = jours + (jours > 1 ? " jours" : " jour");
    }

    dateArrivee.addEventListener("change", () => {

        dateDepart.min = dateArrivee.value || dateDuJour();

        if (dateDepart.value && dateDepart.value <= dateArrivee.value) {
            dateDepart.value = "";
        }

        calculerDureeSejour();
    });

    dateDepart.addEventListener("change", calculerDureeSejour);

    // ==========================================
    // 7. AFFICHAGE DES FORMULAIRES
    // ==========================================

    function afficherFormulaire(type) {

        zoneRecapitulatif.hidden = true;

        formulaireProfessionnel.hidden = true;
        formulaireLinguistique.hidden = true;

        typeEnCours = type;

        if (type === "professionnelle") {
            formulaireProfessionnel.hidden = false;
        }

        if (type === "linguistique") {
            formulaireLinguistique.hidden = false;
        }

        carteInscription.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    choixProfessionnel.addEventListener("change", () => {

        if (choixProfessionnel.checked) {
            afficherFormulaire("professionnelle");
        }

    });

    choixLinguistique.addEventListener("change", () => {

        if (choixLinguistique.checked) {
            afficherFormulaire("linguistique");
        }

    });

    // ==========================================
    // 8. RETOUR AU CHOIX INITIAL
    // ==========================================

    function revenirAuChoix() {

        formulaireProfessionnel.hidden = true;
        formulaireLinguistique.hidden = true;
        zoneRecapitulatif.hidden = true;

        choixProfessionnel.checked = false;
        choixLinguistique.checked = false;

        typeEnCours = null;
        donneesEnAttente = null;

        cartesChoix.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    retourProfessionnel.addEventListener("click", revenirAuChoix);
    retourLinguistique.addEventListener("click", revenirAuChoix);

    // ==========================================
    // 9. CONSTRUIRE LES DONNÉES PROFESSIONNELLES
    // ==========================================

    function recupererDonneesProfessionnelles() {

        return {
            formation: document.getElementById("formation-professionnelle").value,
            nom: document.getElementById("pro-nom").value.trim(),
            prenom: document.getElementById("pro-prenom").value.trim(),
            dateNaissance: document.getElementById("pro-date-naissance").value,
            lieuNaissance: document.getElementById("pro-lieu-naissance").value.trim(),
            nationalite: document.getElementById("pro-nationalite").value.trim(),
            sexe: document.getElementById("pro-sexe").value,
            email: document.getElementById("pro-email").value.trim(),
            telephone:
                document.getElementById("pro-indicatif").value +
                document.getElementById("pro-telephone").value.trim(),
            pays: document.getElementById("pro-pays").value.trim(),
            niveauEtudes: document.getElementById("niveau-etudes").value,
            dernierEtablissement: document.getElementById("dernier-etablissement").value.trim(),
            dernierDiplome: document.getElementById("dernier-diplome").value.trim(),
            anneeDiplome: document.getElementById("annee-diplome").value
        };
    }

    // ==========================================
    // 10. CONSTRUIRE LES DONNÉES LINGUISTIQUES
    // ==========================================

    function recupererDonneesLinguistiques() {

        return {
            formation: document.getElementById("formation-linguistique").value,

            encadrant: {
                nom: document.getElementById("encadrant-nom").value.trim(),
                prenom: document.getElementById("encadrant-prenom").value.trim(),
                email: encadrantEmail.value.trim().toLowerCase()
            },

            etablissement: document.getElementById("etablissement").value.trim(),

            paysOrigine: document.getElementById("pays-origine").value.trim(),

            effectifEtudiants: Number(
                document.getElementById("effectif-etudiants").value
            ),

            dateArrivee: dateArrivee.value,
            dateDepart: dateDepart.value,

            hebergement: document.getElementById("hebergement").value,

            detailsHebergement:
                document.getElementById("details-hebergement").value.trim()
        };
    }

    // ==========================================
    // 11. AFFICHAGE SÉCURISÉ DU RÉCAPITULATIF
    // ==========================================

    function ajouterRubrique(titre, informations) {

        const rubrique = document.createElement("div");
        rubrique.className = "rubrique-recapitulatif";

        const titreElement = document.createElement("h3");
        titreElement.textContent = titre;

        const liste = document.createElement("dl");

        informations.forEach(([libelle, valeur]) => {

            const ligne = document.createElement("div");
            ligne.className = "ligne-recapitulatif";

            const terme = document.createElement("dt");
            terme.textContent = libelle;

            const definition = document.createElement("dd");
            definition.textContent = valeur || "Non renseigné";

            ligne.appendChild(terme);
            ligne.appendChild(definition);

            liste.appendChild(ligne);
        });

        rubrique.appendChild(titreElement);
        rubrique.appendChild(liste);

        contenuRecapitulatif.appendChild(rubrique);
    }

    function formaterDate(date) {

        if (!date) return "";

        return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
    }

    function afficherRecapitulatifProfessionnel(d) {

        contenuRecapitulatif.innerHTML = "";

        ajouterRubrique("Formation choisie", [
            ["Programme", d.formation]
        ]);

        ajouterRubrique("Informations personnelles", [
            ["Nom", d.nom],
            ["Prénom(s)", d.prenom],
            ["Date de naissance", formaterDate(d.dateNaissance)],
            ["Lieu de naissance", d.lieuNaissance],
            ["Nationalité", d.nationalite],
            ["Sexe", d.sexe],
            ["Pays", d.pays]
        ]);

        ajouterRubrique("Coordonnées", [
            ["Adresse e-mail", d.email],
            ["Téléphone", d.telephone]
        ]);

        ajouterRubrique("Parcours scolaire", [
            ["Niveau d'études", d.niveauEtudes],
            ["Dernier établissement", d.dernierEtablissement],
            ["Dernier diplôme", d.dernierDiplome],
            ["Année du diplôme", d.anneeDiplome]
        ]);
    }

    function afficherRecapitulatifLinguistique(d) {

        contenuRecapitulatif.innerHTML = "";

        ajouterRubrique("Programme linguistique", [
            ["Formation", d.formation]
        ]);

        ajouterRubrique("Informations sur l'encadreur", [
            ["Nom", d.encadrant.nom],
            ["Prénom(s)", d.encadrant.prenom],
            ["Adresse e-mail", d.encadrant.email]
        ]);

        ajouterRubrique("Informations sur le groupe", [
            ["Établissement d'origine", d.etablissement],
            ["Pays d'origine", d.paysOrigine],
            ["Effectif total", d.effectifEtudiants + " étudiant(s)"],
            ["Date d'arrivée", formaterDate(d.dateArrivee)],
            ["Date de départ", formaterDate(d.dateDepart)],
            ["Durée du séjour", dureeSejour.value]
        ]);

        ajouterRubrique("Hébergement des étudiants", [
            ["Type d'hébergement", d.hebergement],
            ["Précisions", d.detailsHebergement]
        ]);
    }

    // ==========================================
    // 12. PASSAGE AU RÉCAPITULATIF
    // ==========================================

    formulaireProfessionnel.addEventListener("submit", event => {

        event.preventDefault();

        if (!validerProfessionnel()) return;

        typeEnCours = "professionnelle";
        donneesEnAttente = recupererDonneesProfessionnelles();

        afficherRecapitulatifProfessionnel(donneesEnAttente);

        formulaireProfessionnel.hidden = true;
        formulaireLinguistique.hidden = true;
        zoneRecapitulatif.hidden = false;

        zoneRecapitulatif.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    formulaireLinguistique.addEventListener("submit", event => {

        event.preventDefault();

        if (!validerLinguistique()) return;

        typeEnCours = "linguistique";
        donneesEnAttente = recupererDonneesLinguistiques();

        afficherRecapitulatifLinguistique(donneesEnAttente);

        formulaireProfessionnel.hidden = true;
        formulaireLinguistique.hidden = true;
        zoneRecapitulatif.hidden = false;

        zoneRecapitulatif.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    // ==========================================
    // 13. RETOUR POUR MODIFIER LES INFORMATIONS
    // ==========================================

    boutonModifier.addEventListener("click", () => {

        zoneRecapitulatif.hidden = true;

        if (typeEnCours === "professionnelle") {
            formulaireProfessionnel.hidden = false;
        } else if (typeEnCours === "linguistique") {
            formulaireLinguistique.hidden = false;
        }

        carteInscription.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    // ==========================================
    // 14. ENVOI DÉFINITIF APRÈS CONFIRMATION
    // ==========================================

    boutonConfirmer.addEventListener("click", async () => {

        if (!donneesEnAttente || !typeEnCours) return;

        const confirmation = confirm(
            "Confirmez-vous l'envoi définitif de votre demande au Village du Bénin ?"
        );

        if (!confirmation) return;

        boutonConfirmer.disabled = true;
        boutonConfirmer.textContent = "Envoi en cours...";

        let url = "";

        if (typeEnCours === "professionnelle") {
            url = "http://localhost:5000/api/inscriptions";
        } else {
            url = "http://localhost:5000/api/sejours-groupes";
        }

        try {

            const reponse = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(donneesEnAttente)
            });

            const resultat = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    resultat.message || "Impossible d'enregistrer votre demande."
                );
            }

            alert(
                "Votre demande a été transmise avec succès à l'administration du Village du Bénin."
            );

            if (typeEnCours === "professionnelle") {

                formulaireProfessionnel.reset();

            } else {

                formulaireLinguistique.reset();

                dureeSejour.value = "";

                dateArrivee.min = dateDuJour();
                dateDepart.min = dateDuJour();

                effacerErreur(dateDepart);
                effacerErreur(encadrantEmail);
            }

            revenirAuChoix();

        } catch (erreur) {

            console.error("Erreur lors de l'envoi :", erreur);

            alert(
                erreur.message ||
                "Une erreur est survenue. Vérifiez la connexion au serveur."
            );

        } finally {

            boutonConfirmer.disabled = false;
            boutonConfirmer.textContent = "Confirmer et soumettre";
        }
    });

    // ==========================================
    // 15. CONFIRMATION DU CHARGEMENT
    // ==========================================

    console.log("Formulaire d'inscription chargé avec succès.");

});

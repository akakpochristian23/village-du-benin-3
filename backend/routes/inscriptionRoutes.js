
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Etudiant = require("../models/Etudiant");
const Inscription = require("../models/Inscription");
const AnneeAcademique = require("../models/AnneeAcademique");

const { proteger, autoriserRoles } = require("../middleware/authMiddleware");

// ==========================================
// RÉCUPÉRER TOUTES LES INSCRIPTIONS
// ==========================================

router.get("/", proteger, autoriserRoles("admin", "agent"), async (req, res) => {
    try {
        const inscriptions = await Inscription.find()
            .populate("etudiant")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Liste des inscriptions récupérée.",
            inscriptions
        });

    } catch (error) {
        console.error("Erreur récupération inscriptions :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des inscriptions."
        });
    }
});

// ==========================================
// RÉCUPÉRER UNE INSCRIPTION PAR SON ID
// ==========================================

router.get(
    "/:id",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant d'inscription invalide."
                });
            }

            const inscription = await Inscription.findById(
                req.params.id
            ).populate("etudiant");

            if (!inscription) {
                return res.status(404).json({
                    message: "Inscription introuvable."
                });
            }

            return res.status(200).json({
                message: "Inscription récupérée avec succès.",
                inscription
            });

        } catch (error) {
            console.error("Erreur récupération inscription :", error);

            return res.status(500).json({
                message: "Erreur lors de la récupération de l'inscription."
            });
        }
    }
);

// ==========================================
// MODIFIER LE STATUT D'UNE INSCRIPTION
// ==========================================

router.patch(
    "/:id/statut",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant d'inscription invalide."
                });
            }

            const { statut } = req.body;

            const statutsAutorises = [
                "En attente",
                "Validée",
                "Rejetée"
            ];

            if (
                typeof statut !== "string" ||
                !statutsAutorises.includes(statut)
            ) {
                return res.status(400).json({
                    message: "Le statut demandé est invalide."
                });
            }

            const inscription = await Inscription.findByIdAndUpdate(
                req.params.id,
                { statut },
                { new: true, runValidators: true }
            ).populate("etudiant");

            if (!inscription) {
                return res.status(404).json({
                    message: "Inscription introuvable."
                });
            }

            return res.status(200).json({
                message: `Inscription ${statut.toLowerCase()} avec succès.`,
                inscription
            });

        } catch (error) {
            console.error("Erreur modification statut :", error);

            return res.status(500).json({
                message: "Impossible de modifier le statut de l'inscription."
            });
        }
    }
);

// ==========================================
// SUPPRIMER UNE INSCRIPTION
// ADMINISTRATEUR UNIQUEMENT
// ==========================================

router.delete(
    "/:id",
    proteger,
    autoriserRoles("admin"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant d'inscription invalide."
                });
            }

            const inscription = await Inscription.findById(req.params.id);

            if (!inscription) {
                return res.status(404).json({
                    message: "Inscription introuvable."
                });
            }

            const etudiantId = inscription.etudiant;

            await Inscription.findByIdAndDelete(req.params.id);

            // Supprimer l'étudiant uniquement s'il n'a plus d'inscription.
            const autreInscription = await Inscription.exists({
                etudiant: etudiantId
            });

            if (!autreInscription && etudiantId) {
                await Etudiant.findByIdAndDelete(etudiantId);
            }

            return res.status(200).json({
                message: "Inscription supprimée avec succès."
            });

        } catch (error) {
            console.error("Erreur suppression inscription :", error);

            return res.status(500).json({
                message: "Impossible de supprimer cette inscription."
            });
        }
    }
);

// ==========================================
// ENREGISTRER UNE NOUVELLE INSCRIPTION
// ==========================================

router.post("/", async (req, res) => {

    let nouvelEtudiant = null;

    try {
        const {
            nom,
            prenom,
            dateNaissance,
            lieuNaissance,
            nationalite,
            sexe,
            email,
            telephone,
            pays,
            niveauEtudes,
            dernierEtablissement,
            dernierDiplome,
            anneeDiplome,
            formation
        } = req.body;

        // ==========================================
        // VÉRIFICATION DES CHAMPS OBLIGATOIRES
        // ==========================================

        const champsObligatoires = {
            nom,
            prenom,
            dateNaissance,
            nationalite,
            sexe,
            email,
            telephone,
            pays,
            niveauEtudes,
            dernierEtablissement,
            formation
        };

        for (const [champ, valeur] of Object.entries(champsObligatoires)) {
            if (
                valeur === undefined ||
                valeur === null ||
                (typeof valeur === "string" && valeur.trim() === "")
            ) {
                return res.status(400).json({
                    message: `Le champ ${champ} est obligatoire.`
                });
            }
        }

        // ==========================================
        // VALIDATION DES DONNÉES PERSONNELLES
        // ==========================================

        const regexNom = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;
        const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const regexTelephone = /^\+[1-9]\d{7,14}$/;

        // Validation du nom
        if (
            typeof nom !== "string" ||
            nom.trim().length < 2 ||
            nom.trim().length > 50 ||
            !regexNom.test(nom.trim())
        ) {
            return res.status(400).json({
                message: "Le nom est invalide."
            });
        }

        // Validation du prénom
        if (
            typeof prenom !== "string" ||
            prenom.trim().length < 2 ||
            prenom.trim().length > 80 ||
            !regexNom.test(prenom.trim())
        ) {
            return res.status(400).json({
                message: "Le prénom est invalide."
            });
        }

        // Validation de l'adresse e-mail
        if (
            typeof email !== "string" ||
            email.trim().length > 120 ||
            !regexEmail.test(email.trim())
        ) {
            return res.status(400).json({
                message: "L'adresse e-mail est invalide."
            });
        }

        // Validation du téléphone
        if (
            typeof telephone !== "string" ||
            !regexTelephone.test(telephone.trim())
        ) {
            return res.status(400).json({
                message: "Le numéro de téléphone international est invalide. Exemple : +22893601686."
            });
        }

        // ==========================================
        // VALIDATION DES AUTRES CHAMPS TEXTE
        // ==========================================

        const champsTexte = [
            { valeur: nationalite, maximum: 60, nom: "Nationalité", obligatoire: true },
            { valeur: pays, maximum: 60, nom: "Pays", obligatoire: true },
            { valeur: niveauEtudes, maximum: 60, nom: "Niveau d'études", obligatoire: true },
            { valeur: dernierEtablissement, maximum: 120, nom: "Dernier établissement", obligatoire: true },
            { valeur: lieuNaissance ?? "", maximum: 100, nom: "Lieu de naissance", obligatoire: false },
            { valeur: dernierDiplome ?? "", maximum: 100, nom: "Dernier diplôme", obligatoire: false }
        ];

        for (const champ of champsTexte) {
            if (
                typeof champ.valeur !== "string" ||
                champ.valeur.trim().length > champ.maximum ||
                (
                    champ.obligatoire &&
                    champ.valeur.trim().length < 2
                ) ||
                (
                    !champ.obligatoire &&
                    champ.valeur.trim() !== "" &&
                    champ.valeur.trim().length < 2
                )
            ) {
                return res.status(400).json({
                    message: `Le champ ${champ.nom} est invalide.`
                });
            }
        }

        // ==========================================
        // VALIDATION DU SEXE
        // ==========================================

        if (!["Masculin", "Féminin", "Autre"].includes(sexe)) {
            return res.status(400).json({
                message: "La valeur du sexe est invalide."
            });
        }

        // ==========================================
        // VALIDATION DE LA DATE DE NAISSANCE
        // ==========================================

        if (
            typeof dateNaissance !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(dateNaissance)
        ) {
            return res.status(400).json({
                message: "Le format de la date de naissance est invalide."
            });
        }

        const dateValide = new Date(`${dateNaissance}T00:00:00`);

        if (
            isNaN(dateValide.getTime()) ||
            dateValide.toISOString().slice(0, 10) !== dateNaissance
        ) {
            return res.status(400).json({
                message: "La date de naissance est invalide."
            });
        }

        if (dateValide >= new Date()) {
            return res.status(400).json({
                message: "La date de naissance doit être antérieure à aujourd'hui."
            });
        }

        // ==========================================
        // VALIDATION DE L'ANNÉE DU DIPLÔME
        // ==========================================

        let anneeDiplomeValidee;

        if (
            anneeDiplome !== undefined &&
            anneeDiplome !== null &&
            String(anneeDiplome).trim() !== ""
        ) {
            const annee = Number(anneeDiplome);

            if (
                !/^\d{4}$/.test(String(anneeDiplome).trim()) ||
                !Number.isInteger(annee) ||
                annee < 1950 ||
                annee > new Date().getFullYear()
            ) {
                return res.status(400).json({
                    message: "L'année du diplôme doit être une année valide comprise entre 1950 et l'année actuelle."
                });
            }

            anneeDiplomeValidee = annee;
        }

        // ==========================================
        // VALIDATION DE LA FORMATION
        // ==========================================

        
const formationsAutorisees = {
    // FORMATIONS PROFESSIONNELLES

    "Licence pro Assistantat Administratif":
        "Licence professionnelle Assistantat Administratif",

    "Licence professionnelle Assistantat Administratif":
        "Licence professionnelle Assistantat Administratif",

    "BTS Secrétariat Commercial Bilingue":
        "BTS Secrétariat Commercial Bilingue",

    "BTS Tourisme et Loisirs":
        "BTS Tourisme et Loisirs",

    // FORMATIONS LINGUISTIQUES

    "Cours de français":
        "Cours de français",

    "Immersion francophone":
        "Immersion francophone",

    "Cours d'anglais":
        "Cours d'anglais"
};


        if (
            typeof formation !== "string" ||
            !Object.prototype.hasOwnProperty.call(
                formationsAutorisees,
                formation
            )
        ) {
            return res.status(400).json({
                message: "La formation sélectionnée est invalide."
            });
        }

        const programme = formationsAutorisees[formation];

        // ==========================================
        // VÉRIFIER L'ANNÉE ACADÉMIQUE ACTIVE
        // ==========================================

        const anneeActive = await AnneeAcademique.findOne({
            active: true
        });

        if (!anneeActive) {
            return res.status(400).json({
                message: "Les inscriptions ne sont pas ouvertes. Aucune année académique active n'a été définie."
            });
        }

        // ==========================================
        // CRÉER L'ÉTUDIANT
        // ==========================================

        nouvelEtudiant = new Etudiant({
            nom: nom.trim(),
            prenom: prenom.trim(),
            dateNaissance: dateValide,
            lieuNaissance: (lieuNaissance ?? "").trim(),
            nationalite: nationalite.trim(),
            sexe,
            email: email.trim().toLowerCase(),
            telephone: telephone.trim(),
            pays: pays.trim(),
            niveauEtudes: niveauEtudes.trim(),
            dernierEtablissement: dernierEtablissement.trim(),
            dernierDiplome: (dernierDiplome ?? "").trim(),
            anneeDiplome: anneeDiplomeValidee
        });

        const etudiantEnregistre = await nouvelEtudiant.save();

        // ==========================================
        // CRÉER L'INSCRIPTION
        // ==========================================

        const nouvelleInscription = new Inscription({
            etudiant: etudiantEnregistre._id,
            programme,
            anneeAcademique: anneeActive.libelle,
            statut: "En attente"
        });

        const inscriptionEnregistree = await nouvelleInscription.save();

        return res.status(201).json({
            message: "Votre demande d'inscription a été envoyée avec succès.",
            etudiant: etudiantEnregistre,
            inscription: inscriptionEnregistree
        });

    } catch (error) {

        console.error("Erreur inscription :", error);

        // Annuler la création de l'étudiant si l'inscription échoue.
        if (nouvelEtudiant && nouvelEtudiant._id) {
            await Etudiant.findByIdAndDelete(nouvelEtudiant._id)
                .catch(err => {
                    console.error("Erreur suppression étudiant :", err.message);
                });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Certaines informations fournies sont invalides."
            });
        }

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Le format de certaines informations est incorrect."
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Un dossier avec ces informations existe déjà."
            });
        }

        return res.status(500).json({
            message: "Une erreur interne est survenue. Veuillez réessayer plus tard."
        });
    }
});

module.exports = router;

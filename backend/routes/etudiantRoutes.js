
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Etudiant = require("../models/Etudiant");
const Inscription = require("../models/Inscription");

const { proteger, autoriserRoles } = require("../middleware/authMiddleware");

// ==========================================
// RÉCUPÉRER TOUS LES ÉTUDIANTS
// ADMINISTRATEUR ET AGENT
// ==========================================

router.get(
    "/",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            const etudiants = await Etudiant.find()
                .sort({ createdAt: -1 });

            return res.status(200).json({
                message: "Liste des étudiants récupérée.",
                total: etudiants.length,
                etudiants
            });

        } catch (error) {
            console.error("Erreur récupération étudiants :", error);

            return res.status(500).json({
                message: "Erreur lors de la récupération des étudiants."
            });
        }
    }
);

// ==========================================
// RÉCUPÉRER UN ÉTUDIANT PAR SON ID
// ADMINISTRATEUR ET AGENT
// ==========================================

router.get(
    "/:id",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant d'étudiant invalide."
                });
            }

            const etudiant = await Etudiant.findById(req.params.id);

            if (!etudiant) {
                return res.status(404).json({
                    message: "Étudiant introuvable."
                });
            }

            const inscriptions = await Inscription.find({
                etudiant: etudiant._id
            }).sort({ createdAt: -1 });

            return res.status(200).json({
                message: "Fiche de l'étudiant récupérée avec succès.",
                etudiant,
                inscriptions
            });

        } catch (error) {
            console.error("Erreur récupération étudiant :", error);

            return res.status(500).json({
                message: "Erreur lors de la récupération de l'étudiant."
            });
        }
    }
);

// ==========================================
// MODIFIER LES INFORMATIONS D'UN ÉTUDIANT
// ADMINISTRATEUR ET AGENT
// ==========================================

router.put(
    "/:id",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant d'étudiant invalide."
                });
            }

            const champsAutorises = [
                "nom",
                "prenom",
                "dateNaissance",
                "lieuNaissance",
                "nationalite",
                "sexe",
                "email",
                "telephone",
                "pays",
                "niveauEtudes",
                "dernierEtablissement",
                "dernierDiplome",
                "anneeDiplome"
            ];

            const donnees = {};

            for (const champ of champsAutorises) {
                if (Object.prototype.hasOwnProperty.call(req.body, champ)) {
                    donnees[champ] = req.body[champ];
                }
            }

            if (Object.keys(donnees).length === 0) {
                return res.status(400).json({
                    message: "Aucune information à modifier."
                });
            }

            const etudiant = await Etudiant.findById(req.params.id);

            if (!etudiant) {
                return res.status(404).json({
                    message: "Étudiant introuvable."
                });
            }

            // Validation des champs texte
            const champsTexte = [
                "nom",
                "prenom",
                "lieuNaissance",
                "nationalite",
                "email",
                "telephone",
                "pays",
                "niveauEtudes",
                "dernierEtablissement",
                "dernierDiplome"
            ];

            for (const champ of champsTexte) {
                if (donnees[champ] !== undefined) {
                    if (
                        typeof donnees[champ] !== "string" ||
                        donnees[champ].trim() === ""
                    ) {
                        return res.status(400).json({
                            message: `Le champ ${champ} est invalide.`
                        });
                    }

                    donnees[champ] = donnees[champ].trim();
                }
            }

            // Validation du nom et du prénom
            const regexNom = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;

            for (const champ of ["nom", "prenom"]) {
                if (
                    donnees[champ] !== undefined &&
                    (
                        donnees[champ].length < 2 ||
                        donnees[champ].length > (champ === "nom" ? 50 : 80) ||
                        !regexNom.test(donnees[champ])
                    )
                ) {
                    return res.status(400).json({
                        message: `Le champ ${champ} est invalide.`
                    });
                }
            }

            // Validation de l'e-mail
            if (donnees.email !== undefined) {
                const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                donnees.email = donnees.email.toLowerCase();

                if (
                    donnees.email.length > 120 ||
                    !regexEmail.test(donnees.email)
                ) {
                    return res.status(400).json({
                        message: "L'adresse e-mail est invalide."
                    });
                }
            }

            // Validation du téléphone
            if (donnees.telephone !== undefined) {
                const regexTelephone = /^\+[1-9]\d{7,14}$/;

                if (!regexTelephone.test(donnees.telephone)) {
                    return res.status(400).json({
                        message: "Le numéro de téléphone international est invalide."
                    });
                }
            }

            // Validation du sexe
            if (
                donnees.sexe !== undefined &&
                !["Masculin", "Féminin", "Autre"].includes(donnees.sexe)
            ) {
                return res.status(400).json({
                    message: "La valeur du sexe est invalide."
                });
            }

            // Validation de la date de naissance
            if (donnees.dateNaissance !== undefined) {
                if (
                    typeof donnees.dateNaissance !== "string" ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(donnees.dateNaissance)
                ) {
                    return res.status(400).json({
                        message: "Le format de la date de naissance est invalide."
                    });
                }

                const date = new Date(`${donnees.dateNaissance}T00:00:00`);

                if (
                    isNaN(date.getTime()) ||
                    date.toISOString().slice(0, 10) !== donnees.dateNaissance ||
                    date >= new Date()
                ) {
                    return res.status(400).json({
                        message: "La date de naissance est invalide."
                    });
                }

                donnees.dateNaissance = date;
            }

            // Validation de l'année du diplôme
            if (donnees.anneeDiplome !== undefined) {
                if (
                    donnees.anneeDiplome !== null &&
                    String(donnees.anneeDiplome).trim() !== ""
                ) {
                    const annee = Number(donnees.anneeDiplome);

                    if (
                        !/^\d{4}$/.test(String(donnees.anneeDiplome).trim()) ||
                        !Number.isInteger(annee) ||
                        annee < 1950 ||
                        annee > new Date().getFullYear()
                    ) {
                        return res.status(400).json({
                            message: "L'année du diplôme est invalide."
                        });
                    }

                    donnees.anneeDiplome = annee;
                } else {
                    donnees.anneeDiplome = undefined;
                }
            }

            Object.assign(etudiant, donnees);

            const etudiantModifie = await etudiant.save();

            return res.status(200).json({
                message: "Informations de l'étudiant modifiées avec succès.",
                etudiant: etudiantModifie
            });

        } catch (error) {
            console.error("Erreur modification étudiant :", error);

            if (error.code === 11000) {
                return res.status(409).json({
                    message: "Un étudiant possède déjà ces informations."
                });
            }

            if (error.name === "ValidationError" || error.name === "CastError") {
                return res.status(400).json({
                    message: "Certaines informations fournies sont invalides."
                });
            }

            return res.status(500).json({
                message: "Impossible de modifier les informations de l'étudiant."
            });
        }
    }
);

// ==========================================
// SUPPRIMER UN ÉTUDIANT ET SES INSCRIPTIONS
// ADMINISTRATEUR UNIQUEMENT
// ==========================================

router.delete(
    "/:id",
    proteger,
    autoriserRoles("admin"),
    async (req, res) => {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant d'étudiant invalide."
            });
        }

        const session = await mongoose.startSession();

        let etudiantExiste = false;
        let nombreInscriptionsSupprimees = 0;

        try {
            await session.withTransaction(async () => {
                const etudiant = await Etudiant.findById(
                    req.params.id
                ).session(session);

                if (!etudiant) {
                    return;
                }

                etudiantExiste = true;

                // Supprimer toutes les inscriptions de l'étudiant
                const resultat = await Inscription.deleteMany(
                    { etudiant: etudiant._id },
                    { session }
                );

                nombreInscriptionsSupprimees = resultat.deletedCount;

                // Supprimer le dossier de l'étudiant
                await Etudiant.deleteOne(
                    { _id: etudiant._id },
                    { session }
                );
            });

            if (!etudiantExiste) {
                return res.status(404).json({
                    message: "Étudiant introuvable."
                });
            }

            return res.status(200).json({
                message: "Étudiant et inscriptions associés supprimés avec succès.",
                inscriptionsSupprimees: nombreInscriptionsSupprimees
            });

        } catch (error) {
            console.error("Erreur suppression étudiant :", error);

            return res.status(500).json({
                message: "Impossible de supprimer l'étudiant et ses inscriptions."
            });

        } finally {
            await session.endSession();
        }
    }
);

module.exports = router;

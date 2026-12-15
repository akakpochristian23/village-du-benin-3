
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const SejourGroupe = require("../models/SejourGroupe");
const AnneeAcademique = require("../models/AnneeAcademique");

const {
    proteger,
    autoriserRoles
} = require("../middleware/authMiddleware");

// ==========================================
// CONSTANTES DE VALIDATION
// ==========================================

const formationsAutorisees = [
    "Cours de français",
    "Programme d'immersion francophone",
    "Cours d'anglais"
];

const hebergementsAutorises = [
    "Hébergement au Village du Bénin",
    "Hôtel",
    "Hébergement personnel",
    "Autre"
];

const nomValide = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;
const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const dateValide = /^\d{4}-\d{2}-\d{2}$/;

// ==========================================
// ENREGISTRER UNE DEMANDE DE SÉJOUR DE GROUPE
// ==========================================

router.post("/", async (req, res) => {
    try {
        const {
            formation,
            encadrant,
            etablissement,
            paysOrigine,
            effectifEtudiants,
            dateArrivee,
            dateDepart,
            hebergement,
            detailsHebergement
        } = req.body;

        // Vérification des champs obligatoires
        if (
            !formation ||
            !encadrant?.nom ||
            !encadrant?.prenom ||
            !encadrant?.email ||
            !etablissement ||
            !paysOrigine ||
            effectifEtudiants === undefined ||
            effectifEtudiants === null ||
            effectifEtudiants === "" ||
            !dateArrivee ||
            !dateDepart ||
            !hebergement
        ) {
            return res.status(400).json({
                message: "Veuillez remplir tous les champs obligatoires."
            });
        }

        // Vérification du programme linguistique
        if (!formationsAutorisees.includes(formation)) {
            return res.status(400).json({
                message: "Le programme linguistique sélectionné est invalide."
            });
        }

        // Vérification du nom et du prénom de l'encadreur
        const nom = String(encadrant.nom).trim();
        const prenom = String(encadrant.prenom).trim();

        if (
            nom.length < 2 ||
            nom.length > 80 ||
            !nomValide.test(nom)
        ) {
            return res.status(400).json({
                message: "Le nom de l'encadreur est invalide."
            });
        }

        if (
            prenom.length < 2 ||
            prenom.length > 80 ||
            !nomValide.test(prenom)
        ) {
            return res.status(400).json({
                message: "Le prénom de l'encadreur est invalide."
            });
        }

        // Vérification de l'adresse e-mail
        const email = String(encadrant.email).trim().toLowerCase();

        if (
            email.length > 100 ||
            !emailValide.test(email)
        ) {
            return res.status(400).json({
                message: "Veuillez saisir une adresse e-mail valide (100 caractères maximum)."
            });
        }

        // Vérification de l'établissement
        const nomEtablissement = String(etablissement).trim();

        if (
            nomEtablissement.length < 2 ||
            nomEtablissement.length > 150
        ) {
            return res.status(400).json({
                message: "Le nom de l'établissement doit contenir entre 2 et 150 caractères."
            });
        }

        // Vérification du pays d'origine
        const pays = String(paysOrigine).trim();

        if (pays.length < 2 || pays.length > 100) {
            return res.status(400).json({
                message: "Le pays d'origine est invalide."
            });
        }

        // Vérification de l'effectif
        const effectif = Number(effectifEtudiants);

        if (
            !Number.isSafeInteger(effectif) ||
            effectif < 1 ||
            effectif > 10000
        ) {
            return res.status(400).json({
                message: "L'effectif doit être un nombre entier compris entre 1 et 10000."
            });
        }

        // Vérification du format des dates
        if (
            typeof dateArrivee !== "string" ||
            typeof dateDepart !== "string" ||
            !dateValide.test(dateArrivee) ||
            !dateValide.test(dateDepart)
        ) {
            return res.status(400).json({
                message: "Les dates doivent respecter le format AAAA-MM-JJ."
            });
        }

        const arrivee = new Date(`${dateArrivee}T00:00:00.000Z`);
        const depart = new Date(`${dateDepart}T00:00:00.000Z`);

        // Vérification des dates réelles du calendrier
        if (
            Number.isNaN(arrivee.getTime()) ||
            Number.isNaN(depart.getTime()) ||
            arrivee.toISOString().slice(0, 10) !== dateArrivee ||
            depart.toISOString().slice(0, 10) !== dateDepart
        ) {
            return res.status(400).json({
                message: "Une ou plusieurs dates sont invalides."
            });
        }

        // Le départ doit être après l'arrivée
        if (depart <= arrivee) {
            return res.status(400).json({
                message: "La date de départ doit être postérieure à la date d'arrivée."
            });
        }

        // Calcul automatique de la durée en jours
        const duree = Math.round(
            (depart.getTime() - arrivee.getTime()) /
            (1000 * 60 * 60 * 24)
        );

        // Vérification de l'hébergement
        if (!hebergementsAutorises.includes(hebergement)) {
            return res.status(400).json({
                message: "Le type d'hébergement sélectionné est invalide."
            });
        }

        // Vérification des précisions sur l'hébergement
        const details = detailsHebergement
            ? String(detailsHebergement).trim()
            : "";

        if (details.length > 500) {
            return res.status(400).json({
                message: "Les précisions sur l'hébergement ne doivent pas dépasser 500 caractères."
            });
        }

        // Vérification de l'année académique active
        const anneeActive = await AnneeAcademique.findOne({
            active: true
        });

        if (!anneeActive || !anneeActive.libelle) {
            return res.status(400).json({
                message: "Les demandes de séjour ne sont pas ouvertes. Aucune année académique active n'a été définie."
            });
        }

        // Création de la demande
        const nouvelleDemande = new SejourGroupe({
            formation,

            encadrant: {
                nom,
                prenom,
                email
            },

            etablissement: nomEtablissement,
            paysOrigine: pays,
            effectifEtudiants: effectif,
            dateArrivee: arrivee,
            dateDepart: depart,
            dureeSejourJours: duree,
            hebergement,
            detailsHebergement: details,
            anneeAcademique: anneeActive.libelle,
            statut: "En attente"
        });

        await nouvelleDemande.save();

        return res.status(201).json({
            message: "Votre demande de séjour a été enregistrée avec succès.",
            demande: nouvelleDemande
        });

    } catch (error) {
        console.error("Erreur demande séjour :", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Certaines informations de la demande sont invalides."
            });
        }

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Une valeur fournie est invalide."
            });
        }

        return res.status(500).json({
            message: "Une erreur est survenue lors de l'enregistrement de la demande."
        });
    }
});

// ==========================================
// CONSULTER TOUTES LES DEMANDES
// ADMIN / AGENT
// ==========================================

router.get(
    "/",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            const demandes = await SejourGroupe.find().sort({
                createdAt: -1
            });

            return res.status(200).json({
                message: "Demandes de séjour récupérées avec succès.",
                total: demandes.length,
                demandes
            });

        } catch (error) {
            console.error("Erreur récupération demandes :", error);

            return res.status(500).json({
                message: "Impossible de récupérer les demandes de séjour."
            });
        }
    }
);

// ==========================================
// STATISTIQUES DES SÉJOURS DE GROUPE
// ADMIN / AGENT
// ==========================================

router.get(
    "/statistiques",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            const [
                totalDemandes,
                statistiquesStatuts,
                totalEtudiantsConfirmes,
                etudiantsParPays,
                etudiantsParEtablissement
            ] = await Promise.all([

                // Nombre total de demandes
                SejourGroupe.countDocuments(),

                // Nombre de demandes et effectifs par statut
                SejourGroupe.aggregate([
                    {
                        $group: {
                            _id: "$statut",
                            nombreDemandes: {
                                $sum: 1
                            },
                            nombreEtudiants: {
                                $sum: {
                                    $ifNull: ["$effectifEtudiants", 0]
                                }
                            }
                        }
                    }
                ]),

                // Effectif total des demandes validées
                SejourGroupe.aggregate([
                    {
                        $match: {
                            statut: "Validée"
                        }
                    },
                    {
                        $group: {
                            _id: null,
                            total: {
                                $sum: {
                                    $ifNull: ["$effectifEtudiants", 0]
                                }
                            }
                        }
                    }
                ]),

                // Nombre d'étudiants par pays
                SejourGroupe.aggregate([
                    {
                        $match: {
                            statut: "Validée"
                        }
                    },
                    {
                        $group: {
                            _id: "$paysOrigine",
                            totalEtudiants: {
                                $sum: {
                                    $ifNull: ["$effectifEtudiants", 0]
                                }
                            }
                        }
                    },
                    {
                        $project: {
                            _id: 0,
                            pays: "$_id",
                            totalEtudiants: 1
                        }
                    },
                    {
                        $sort: {
                            totalEtudiants: -1
                        }
                    }
                ]),

                // Nombre d'étudiants par établissement
                SejourGroupe.aggregate([
                    {
                        $match: {
                            statut: "Validée"
                        }
                    },
                    {
                        $group: {
                            _id: "$etablissement",
                            totalEtudiants: {
                                $sum: {
                                    $ifNull: ["$effectifEtudiants", 0]
                                }
                            }
                        }
                    },
                    {
                        $project: {
                            _id: 0,
                            etablissement: "$_id",
                            totalEtudiants: 1
                        }
                    },
                    {
                        $sort: {
                            totalEtudiants: -1
                        }
                    }
                ])
            ]);

            // Initialisation des compteurs
            const nombreParStatut = {
                "En attente": 0,
                "Validée": 0,
                "Rejetée": 0
            };

            // Récupération des nombres par statut
            statistiquesStatuts.forEach(stat => {
                nombreParStatut[stat._id] = stat.nombreDemandes;
            });

            // Réponse des statistiques
            return res.status(200).json({
                message: "Statistiques récupérées avec succès.",

                statistiques: {
                    totalDemandes,

                    demandesEnAttente:
                        nombreParStatut["En attente"],

                    demandesValidees:
                        nombreParStatut["Validée"],

                    demandesRejetees:
                        nombreParStatut["Rejetée"],

                    totalEtudiantsConfirmes:
                        totalEtudiantsConfirmes[0]?.total || 0,

                    etudiantsParPays,

                    etudiantsParEtablissement
                }
            });

        } catch (error) {
            console.error("Erreur statistiques séjours :", error);

            return res.status(500).json({
                message: "Impossible de récupérer les statistiques des séjours."
            });
        }
    }
);

// ==========================================
// CONSULTER UNE DEMANDE PAR SON IDENTIFIANT
// ADMIN / AGENT
// ==========================================

router.get(
    "/:id",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant de demande invalide."
                });
            }

            const demande = await SejourGroupe.findById(req.params.id);

            if (!demande) {
                return res.status(404).json({
                    message: "Demande de séjour introuvable."
                });
            }

            return res.status(200).json({
                message: "Demande de séjour récupérée avec succès.",
                demande
            });

        } catch (error) {
            console.error("Erreur consultation demande :", error);

            return res.status(500).json({
                message: "Impossible de récupérer cette demande."
            });
        }
    }
);

// ==========================================
// MODIFIER LE STATUT D'UNE DEMANDE
// ADMIN / AGENT
// ==========================================

router.patch(
    "/:id/statut",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant de demande invalide."
                });
            }

            const { statut } = req.body;

            const statutsAutorises = [
                "En attente",
                "Validée",
                "Rejetée"
            ];

            if (!statutsAutorises.includes(statut)) {
                return res.status(400).json({
                    message: "Le statut demandé est invalide."
                });
            }

            const demande = await SejourGroupe.findByIdAndUpdate(
                req.params.id,
                { statut },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!demande) {
                return res.status(404).json({
                    message: "Demande de séjour introuvable."
                });
            }

            return res.status(200).json({
                message: `Demande de séjour ${statut.toLowerCase()} avec succès.`,
                demande
            });

        } catch (error) {
            console.error("Erreur modification statut séjour :", error);

            return res.status(500).json({
                message: "Impossible de modifier le statut de la demande."
            });
        }
    }
);

// ==========================================
// SUPPRIMER UNE DEMANDE DE SÉJOUR
// ADMIN UNIQUEMENT
// ==========================================

router.delete(
    "/:id",
    proteger,
    autoriserRoles("admin"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant de demande invalide."
                });
            }

            const demande = await SejourGroupe.findByIdAndDelete(
                req.params.id
            );

            if (!demande) {
                return res.status(404).json({
                    message: "Demande de séjour introuvable."
                });
            }

            return res.status(200).json({
                message: "Demande de séjour supprimée avec succès."
            });

        } catch (error) {
            console.error("Erreur suppression séjour :", error);

            return res.status(500).json({
                message: "Impossible de supprimer cette demande."
            });
        }
    }
);

module.exports = router;


const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const AnneeAcademique = require("../models/AnneeAcademique");
const Inscription = require("../models/Inscription");
const SejourGroupe = require("../models/SejourGroupe");

const {
    proteger,
    autoriserRoles
} = require("../middleware/authMiddleware");

router.use(proteger);

// ==========================================
// FONCTIONS DE VALIDATION
// ==========================================

const libelleValide = /^\d{4}-\d{4}$/;

const convertirDate = (valeur) => {
    if (
        typeof valeur !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(valeur)
    ) {
        return null;
    }

    const date = new Date(`${valeur}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== valeur
    ) {
        return null;
    }

    return date;
};

const idValide = (id) => mongoose.Types.ObjectId.isValid(id);

const verifierLibelle = (libelle) => {
    if (!libelleValide.test(libelle)) {
        return "Le format de l'année doit être AAAA-AAAA.";
    }

    const [debut, fin] = libelle.split("-").map(Number);

    if (fin !== debut + 1) {
        return "Les deux années du libellé doivent être consécutives.";
    }

    return null;
};

// ==========================================
// CONSULTER TOUTES LES ANNÉES
// ==========================================

router.get("/", autoriserRoles("admin", "agent"), async (req, res) => {
    try {
        const annees = await AnneeAcademique.find()
            .sort({ dateDebut: -1 });

        return res.status(200).json({
            message: "Années académiques récupérées.",
            annees
        });

    } catch (error) {
        console.error("Erreur récupération années :", error);

        return res.status(500).json({
            message: "Impossible de récupérer les années académiques."
        });
    }
});

// ==========================================
// CONSULTER L'ANNÉE ACTIVE
// ==========================================

router.get("/active", autoriserRoles("admin", "agent"), async (req, res) => {
    try {
        const annee = await AnneeAcademique.findOne({
            active: true
        });

        return res.status(200).json({
            message: "Année académique active récupérée.",
            annee
        });

    } catch (error) {
        console.error("Erreur année active :", error);

        return res.status(500).json({
            message: "Impossible de récupérer l'année active."
        });
    }
});

// ==========================================
// CRÉER UNE ANNÉE
// ==========================================

router.post("/", autoriserRoles("admin"), async (req, res) => {
    try {
        const { libelle, dateDebut, dateFin } = req.body || {};

        const nouveauLibelle =
            typeof libelle === "string" ? libelle.trim() : "";

        if (!nouveauLibelle || !dateDebut || !dateFin) {
            return res.status(400).json({
                message: "Veuillez renseigner tous les champs."
            });
        }

        const erreurLibelle = verifierLibelle(nouveauLibelle);

        if (erreurLibelle) {
            return res.status(400).json({
                message: erreurLibelle
            });
        }

        const debut = convertirDate(dateDebut);
        const fin = convertirDate(dateFin);

        if (!debut || !fin || fin <= debut) {
            return res.status(400).json({
                message: "Les dates sont invalides. La date de fin doit être postérieure à la date de début."
            });
        }

        const existe = await AnneeAcademique.findOne({
            libelle: nouveauLibelle
        });

        if (existe) {
            return res.status(409).json({
                message: "Cette année académique existe déjà."
            });
        }

        const nouvelleAnnee = await AnneeAcademique.create({
            libelle: nouveauLibelle,
            dateDebut: debut,
            dateFin: fin,
            active: false
        });

        return res.status(201).json({
            message: "Année académique créée avec succès.",
            annee: nouvelleAnnee
        });

    } catch (error) {
        console.error("Erreur création année :", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette année académique existe déjà."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la création de l'année académique."
        });
    }
});

// ==========================================
// ACTIVER UNE ANNÉE
// ADMIN UNIQUEMENT
// ==========================================

router.patch("/:id/activer", autoriserRoles("admin"), async (req, res) => {
    if (!idValide(req.params.id)) {
        return res.status(400).json({
            message: "Identifiant d'année académique invalide."
        });
    }

    const session = await mongoose.startSession();

    try {
        let anneeActivee = null;

        await session.withTransaction(async () => {
            const annee = await AnneeAcademique.findById(req.params.id)
                .session(session);

            if (!annee) {
                return;
            }

            await AnneeAcademique.updateMany(
                {
                    active: true,
                    _id: { $ne: annee._id }
                },
                { $set: { active: false } },
                { session }
            );

            annee.active = true;
            await annee.save({ session });

            anneeActivee = annee;
        });

        if (!anneeActivee) {
            return res.status(404).json({
                message: "Année académique introuvable."
            });
        }

        return res.status(200).json({
            message: "Année académique activée avec succès.",
            annee: anneeActivee
        });

    } catch (error) {
        console.error("Erreur activation année :", error);

        return res.status(500).json({
            message: "Impossible d'activer cette année académique."
        });

    } finally {
        await session.endSession();
    }
});

// ==========================================
// MODIFIER UNE ANNÉE
// ADMIN UNIQUEMENT
// ==========================================

router.put("/:id", autoriserRoles("admin"), async (req, res) => {
    try {
        if (!idValide(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant d'année académique invalide."
            });
        }

        const annee = await AnneeAcademique.findById(req.params.id);

        if (!annee) {
            return res.status(404).json({
                message: "Année académique introuvable."
            });
        }

        const corps = req.body || {};

        const nouveauLibelle =
            corps.libelle !== undefined
                ? (typeof corps.libelle === "string"
                    ? corps.libelle.trim()
                    : "")
                : annee.libelle;

        const erreurLibelle = verifierLibelle(nouveauLibelle);

        if (erreurLibelle) {
            return res.status(400).json({
                message: erreurLibelle
            });
        }

        const nouveauDebut = corps.dateDebut !== undefined
            ? convertirDate(corps.dateDebut)
            : annee.dateDebut;

        const nouvelleFin = corps.dateFin !== undefined
            ? convertirDate(corps.dateFin)
            : annee.dateFin;

        if (
            !nouveauDebut ||
            !nouvelleFin ||
            nouvelleFin <= nouveauDebut
        ) {
            return res.status(400).json({
                message: "Les dates renseignées sont invalides."
            });
        }

        // Vérifier si l'année possède déjà des dossiers.
        const [nombreInscriptions, nombreSejours] = await Promise.all([
            Inscription.countDocuments({
                anneeAcademique: annee.libelle
            }),

            SejourGroupe.countDocuments({
                anneeAcademique: annee.libelle
            })
        ]);

        const dossiersExistants =
            nombreInscriptions + nombreSejours > 0;

        // Interdire le changement de libellé si des dossiers existent.
        if (
            nouveauLibelle !== annee.libelle &&
            dossiersExistants
        ) {
            return res.status(400).json({
                message: "Impossible de modifier le libellé : des dossiers sont déjà associés à cette année. Vous pouvez néanmoins modifier ses dates."
            });
        }

        const doublon = await AnneeAcademique.findOne({
            libelle: nouveauLibelle,
            _id: { $ne: annee._id }
        });

        if (doublon) {
            return res.status(409).json({
                message: "Cette année académique existe déjà."
            });
        }

        annee.libelle = nouveauLibelle;
        annee.dateDebut = nouveauDebut;
        annee.dateFin = nouvelleFin;

        await annee.save();

        return res.status(200).json({
            message: "Année académique modifiée avec succès.",
            annee
        });

    } catch (error) {
        console.error("Erreur modification année :", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette année académique existe déjà."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Impossible de modifier cette année académique."
        });
    }
});

// ==========================================
// SUPPRIMER UNE ANNÉE
// ADMIN UNIQUEMENT
// ==========================================

router.delete("/:id", autoriserRoles("admin"), async (req, res) => {
    try {
        if (!idValide(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant d'année académique invalide."
            });
        }

        const annee = await AnneeAcademique.findById(req.params.id);

        if (!annee) {
            return res.status(404).json({
                message: "Année académique introuvable."
            });
        }

        if (annee.active) {
            return res.status(400).json({
                message: "Impossible de supprimer l'année académique active."
            });
        }

        const [inscriptions, sejours] = await Promise.all([
            Inscription.countDocuments({
                anneeAcademique: annee.libelle
            }),

            SejourGroupe.countDocuments({
                anneeAcademique: annee.libelle
            })
        ]);

        if (inscriptions > 0 || sejours > 0) {
            return res.status(400).json({
                message: "Impossible de supprimer cette année : elle contient des dossiers."
            });
        }

        await annee.deleteOne();

        return res.status(200).json({
            message: "Année académique supprimée avec succès."
        });

    } catch (error) {
        console.error("Erreur suppression année :", error);

        return res.status(500).json({
            message: "Impossible de supprimer cette année académique."
        });
    }
});

module.exports = router;

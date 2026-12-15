
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const Actualite = require("../models/Actualite");
const {
    proteger,
    autoriserRoles
} = require("../middleware/authMiddleware");

// ==========================================
// 1. CONFIGURATION DU DOSSIER DES IMAGES
// ==========================================

const dossierImages = path.join(
    __dirname,
    "..",
    "uploads",
    "actualites"
);

fs.mkdirSync(dossierImages, { recursive: true });

// ==========================================
// 2. CONFIGURATION DE MULTER
// ==========================================

const typesAutorises = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
];

const stockage = multer.diskStorage({

    destination: (req, file, callback) => {
        callback(null, dossierImages);
    },

    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const nomUnique =
            `actualite-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

        callback(null, nomUnique);
    }

});

const upload = multer({

    storage: stockage,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },

    fileFilter: (req, file, callback) => {

        if (!typesAutorises.includes(file.mimetype)) {
            return callback(
                new Error("Format non autorisé. Utilisez JPG, PNG, WEBP ou GIF.")
            );
        }

        callback(null, true);
    }

});

// ==========================================
// 3. GESTION DES CHEMINS DES IMAGES
// ==========================================

function cheminImage(nomFichier) {
    return `/uploads/actualites/${nomFichier}`;
}

function supprimerFichierImage(image) {

    if (
        !image ||
        typeof image !== "string" ||
        !image.startsWith("/uploads/actualites/")
    ) {
        return;
    }

    const nomFichier = path.basename(image);

    if (nomFichier !== image.split("/").pop()) {
        return;
    }

    const chemin = path.join(dossierImages, nomFichier);

    fs.unlink(chemin, error => {

        if (error && error.code !== "ENOENT") {
            console.error(
                "Erreur lors de la suppression de l'image :",
                error.message
            );
        }

    });

}

// ==========================================
// 4. VALIDATION DES DONNÉES
// ==========================================

function validerActualite(donnees, modification = false) {

    const erreurs = [];

    // Validation du titre
    if (!modification || donnees.titre !== undefined) {

        if (
            typeof donnees.titre !== "string" ||
            donnees.titre.trim().length < 5 ||
            donnees.titre.trim().length > 200
        ) {
            erreurs.push(
                "Le titre doit contenir entre 5 et 200 caractères."
            );
        }

    }

    // Le contenu accepte n'importe quelle longueur,
    // même un seul caractère ou une chaîne vide.
    if (!modification || donnees.contenu !== undefined) {

        if (typeof donnees.contenu !== "string") {
            erreurs.push("Le contenu doit être un texte valide.");
        }

    }

    // Validation de la catégorie
    if (donnees.categorie !== undefined) {

        if (
            typeof donnees.categorie !== "string" ||
            donnees.categorie.trim().length < 2 ||
            donnees.categorie.trim().length > 100
        ) {
            erreurs.push(
                "La catégorie doit contenir entre 2 et 100 caractères."
            );
        }

    }

    // Validation de l'auteur
    if (donnees.auteur !== undefined) {

        if (
            typeof donnees.auteur !== "string" ||
            donnees.auteur.trim().length < 2 ||
            donnees.auteur.trim().length > 100
        ) {
            erreurs.push(
                "Le nom de l'auteur doit contenir entre 2 et 100 caractères."
            );
        }

    }

    // Validation du statut de publication
    if (
        donnees.publie !== undefined &&
        typeof donnees.publie !== "boolean"
    ) {
        erreurs.push("Le statut de publication est invalide.");
    }

    return erreurs;

}

// ==========================================
// 5. NORMALISATION DES DONNÉES DU FORMULAIRE
// ==========================================

function normaliserDonnees(body) {

    const donnees = { ...body };

    if (donnees.publie !== undefined) {

        if (
            donnees.publie === "true" ||
            donnees.publie === true
        ) {
            donnees.publie = true;

        } else if (
            donnees.publie === "false" ||
            donnees.publie === false
        ) {
            donnees.publie = false;
        }

    }

    return donnees;

}

// ==========================================
// 6. ACTUALITÉS PUBLIQUES
// ==========================================

router.get("/", async (req, res) => {

    try {

        const actualites = await Actualite.find({
            publie: true
        }).sort({
            createdAt: -1
        });

        return res.status(200).json({
            message: "Actualités récupérées avec succès.",
            total: actualites.length,
            actualites
        });

    } catch (error) {

        console.error("Erreur récupération publique :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des actualités."
        });

    }

});

// ==========================================
// 7. UNE ACTUALITÉ PUBLIQUE PAR IDENTIFIANT
// ==========================================

router.get("/:id", async (req, res) => {

    try {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant invalide."
            });
        }

        const actualite = await Actualite.findOne({
            _id: req.params.id,
            publie: true
        });

        if (!actualite) {
            return res.status(404).json({
                message: "Actualité introuvable."
            });
        }

        return res.status(200).json({
            message: "Actualité récupérée avec succès.",
            actualite
        });

    } catch (error) {

        console.error("Erreur récupération actualité :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération."
        });

    }

});

// ==========================================
// 8. TOUTES LES ACTUALITÉS ADMIN / AGENT
// ==========================================

router.get(
    "/admin/toutes",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {

        try {

            const actualites = await Actualite.find()
                .sort({ createdAt: -1 });

            return res.status(200).json({
                message: "Toutes les actualités récupérées avec succès.",
                total: actualites.length,
                actualites
            });

        } catch (error) {

            console.error("Erreur récupération administration :", error);

            return res.status(500).json({
                message: "Erreur lors de la récupération des actualités."
            });

        }

    }
);

// ==========================================
// 9. CRÉER UNE ACTUALITÉ
// ==========================================

router.post(
    "/",
    proteger,
    autoriserRoles("admin", "agent"),
    upload.single("image"),
    async (req, res) => {

        try {

            const donnees = normaliserDonnees(req.body);

            const erreurs = validerActualite(donnees);

            if (erreurs.length > 0) {

                if (req.file) {
                    supprimerFichierImage(
                        cheminImage(req.file.filename)
                    );
                }

                return res.status(400).json({
                    message: "Données invalides.",
                    erreurs
                });

            }

            const image = req.file
                ? cheminImage(req.file.filename)
                : null;

            const nouvelleActualite = await Actualite.create({

                titre: donnees.titre.trim(),

                contenu: donnees.contenu.trim(),

                categorie: donnees.categorie
                    ? donnees.categorie.trim()
                    : "Actualité",

                auteur: donnees.auteur
                    ? donnees.auteur.trim()
                    : "Administration du Village du Bénin",

                image,

                publie: donnees.publie ?? false

            });

            return res.status(201).json({
                message: "Actualité créée avec succès.",
                actualite: nouvelleActualite
            });

        } catch (error) {

            if (req.file) {
                supprimerFichierImage(
                    cheminImage(req.file.filename)
                );
            }

            console.error("Erreur création actualité :", error);

            return res.status(500).json({
                message: "Erreur lors de la création de l'actualité."
            });

        }

    }
);

// ==========================================
// 10. MODIFIER UNE ACTUALITÉ
// ==========================================

router.put(
    "/:id",
    proteger,
    autoriserRoles("admin", "agent"),
    upload.single("image"),
    async (req, res) => {

        try {

            if (!mongoose.isValidObjectId(req.params.id)) {

                if (req.file) {
                    supprimerFichierImage(
                        cheminImage(req.file.filename)
                    );
                }

                return res.status(400).json({
                    message: "Identifiant invalide."
                });

            }

            const actualite = await Actualite.findById(req.params.id);

            if (!actualite) {

                if (req.file) {
                    supprimerFichierImage(
                        cheminImage(req.file.filename)
                    );
                }

                return res.status(404).json({
                    message: "Actualité introuvable."
                });

            }

            const donnees = normaliserDonnees(req.body);

            const erreurs = validerActualite(donnees, true);

            if (erreurs.length > 0) {

                if (req.file) {
                    supprimerFichierImage(
                        cheminImage(req.file.filename)
                    );
                }

                return res.status(400).json({
                    message: "Données invalides.",
                    erreurs
                });

            }

            const ancienneImage = actualite.image;

            const champs = [
                "titre",
                "contenu",
                "categorie",
                "auteur",
                "publie"
            ];

            champs.forEach(champ => {

                if (donnees[champ] !== undefined) {

                    actualite[champ] =
                        typeof donnees[champ] === "string"
                            ? donnees[champ].trim()
                            : donnees[champ];

                }

            });

            // Remplacer l'image uniquement si un nouveau fichier est envoyé
            if (req.file) {
                actualite.image = cheminImage(req.file.filename);
            }

            await actualite.save();

            // Supprimer l'ancienne image après l'enregistrement réussi
            if (
                req.file &&
                ancienneImage &&
                ancienneImage !== actualite.image
            ) {
                supprimerFichierImage(ancienneImage);
            }

            return res.status(200).json({
                message: "Actualité modifiée avec succès.",
                actualite
            });

        } catch (error) {

            if (req.file) {
                supprimerFichierImage(
                    cheminImage(req.file.filename)
                );
            }

            console.error("Erreur modification actualité :", error);

            return res.status(500).json({
                message: "Erreur lors de la modification de l'actualité."
            });

        }

    }
);

// ==========================================
// 11. PUBLIER OU DÉPUBLIER UNE ACTUALITÉ
// ==========================================

router.patch(
    "/:id/publication",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {

        try {

            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant invalide."
                });
            }

            if (typeof req.body.publie !== "boolean") {
                return res.status(400).json({
                    message: "Le champ publie doit être un booléen."
                });
            }

            const actualite = await Actualite.findByIdAndUpdate(
                req.params.id,
                {
                    publie: req.body.publie
                },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!actualite) {
                return res.status(404).json({
                    message: "Actualité introuvable."
                });
            }

            return res.status(200).json({
                message: req.body.publie
                    ? "Actualité publiée avec succès."
                    : "Actualité dépubliée avec succès.",
                actualite
            });

        } catch (error) {

            console.error("Erreur publication :", error);

            return res.status(500).json({
                message: "Erreur lors de la modification de la publication."
            });

        }

    }
);

// ==========================================
// 12. SUPPRIMER UNE ACTUALITÉ
// ==========================================

router.delete(
    "/:id",
    proteger,
    autoriserRoles("admin"),
    async (req, res) => {

        try {

            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Identifiant invalide."
                });
            }

            const actualite = await Actualite.findById(req.params.id);

            if (!actualite) {
                return res.status(404).json({
                    message: "Actualité introuvable."
                });
            }

            await Actualite.findByIdAndDelete(req.params.id);

            supprimerFichierImage(actualite.image);

            return res.status(200).json({
                message: "Actualité supprimée avec succès."
            });

        } catch (error) {

            console.error("Erreur suppression actualité :", error);

            return res.status(500).json({
                message: "Erreur lors de la suppression."
            });

        }

    }
);

// ==========================================
// 13. GESTION DES ERREURS MULTER
// ==========================================

router.use((err, req, res, next) => {

    console.error("Erreur route actualités :", err);

    if (err instanceof multer.MulterError) {

        let message = "Erreur lors de l'envoi de l'image.";

        if (err.code === "LIMIT_FILE_SIZE") {
            message = "L'image ne doit pas dépasser 5 Mo.";
        }

        if (err.code === "LIMIT_FILE_COUNT") {
            message = "Une seule image est autorisée.";
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            message = "Champ d'image inattendu. Utilisez le champ image.";
        }

        return res.status(400).json({
            message
        });

    }

    if (err) {

        return res.status(400).json({
            message: err.message || "Erreur lors de l'envoi du fichier."
        });

    }

    next();

});

module.exports = router;

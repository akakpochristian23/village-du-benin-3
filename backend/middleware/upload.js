const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");

const dossierPasseports = path.join(
    __dirname,
    "../uploads/passeports"
);

// Créer le dossier s'il n'existe pas
fs.mkdirSync(dossierPasseports, { recursive: true });

// Configuration du stockage
const stockage = multer.diskStorage({

    destination: (req, file, callback) => {
        callback(null, dossierPasseports);
    },

    filename: (req, file, callback) => {

        const extension = path.extname(file.originalname).toLowerCase();

        const nomFichier = crypto.randomUUID() + extension;

        callback(null, nomFichier);
    }
});

// Vérification des fichiers autorisés
const filtreFichier = (req, file, callback) => {

    const extensionsAutorisees = [
        ".pdf",
        ".jpg",
        ".jpeg",
        ".png"
    ];

    const extension = path.extname(file.originalname).toLowerCase();

    const typesAutorises = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    if (
        extensionsAutorisees.includes(extension) &&
        typesAutorises.includes(file.mimetype)
    ) {
        callback(null, true);
    } else {
        callback(
            new Error("Format non autorisé. Utilisez PDF, JPG ou PNG.")
        );
    }
};

// Configuration générale
const upload = multer({

    storage: stockage,

    fileFilter: filtreFichier,

    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;
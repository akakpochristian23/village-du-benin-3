
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const path = require("path");
require("dotenv").config();

const etudiantRoutes = require("./routes/etudiantRoutes");
const inscriptionRoutes = require("./routes/inscriptionRoutes");
const actualiteRoutes = require("./routes/actualiteRoutes");
const authRoutes = require("./routes/authRoutes");
const contactRoutes = require("./routes/contactRoutes");
const sejourGroupeRoutes = require("./routes/sejourGroupeRoutes");
const anneeAcademiqueRoutes = require("./routes/anneeAcademiqueRoutes");
const statistiquesRoutes = require("./routes/statistiquesRoutes");
const utilisateurRoutes = require("./routes/utilisateurRoutes");

const app = express();

// Configuration générale
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Journalisation des requêtes
app.use((req, res, next) => {
    console.log("Requête reçue :", req.method, req.url);
    next();
});

// Gestion des erreurs de format JSON
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Le format JSON envoyé est invalide."
        });
    }

    next(err);
});

// Servir les fichiers du frontend (CSS, JS, images, traductions...)
app.use(
    "/frontend",
    express.static(path.join(__dirname, "..", "frontend"), {
        dotfiles: "deny",
        index: false
    })
);

// Servir les pages HTML directement à la racine du site
app.use(
    "/",
    express.static(path.join(__dirname, "..", "frontend", "html"), {
        dotfiles: "deny",
        index: false
    })
);

// Servir les images des actualités
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"), {
        dotfiles: "deny",
        index: false
    })
);

// Route d'accueil
app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "..", "frontend", "html", "index.html")
    );
});

// Routes API
app.use("/api/etudiants", etudiantRoutes);
app.use("/api/inscriptions", inscriptionRoutes);
app.use("/api/actualites", actualiteRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/sejours-groupes", sejourGroupeRoutes);
app.use("/api/annees-academiques", anneeAcademiqueRoutes);
app.use("/api/statistiques", statistiquesRoutes);
app.use("/api/utilisateurs", utilisateurRoutes);

// Route API inexistante
app.use("/api", (req, res) => {
    res.status(404).json({
        message: "Route API introuvable."
    });
});

// Gestion générale des erreurs
app.use((err, req, res, next) => {
    console.error("Erreur serveur :", err.message);

    res.status(err.status || 500).json({
        message: "Une erreur interne est survenue."
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
            throw new Error(
                "MONGODB_URI ou JWT_SECRET absent du fichier .env"
            );
        }

        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connexion MongoDB réussie !");
        
        // Création automatique du compte administrateur si nécessaire
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const emailAdmin = process.env.ADMIN_EMAIL.toLowerCase().trim();

    const adminExistant = await User.findOne({ email: emailAdmin });

    if (!adminExistant) {
        const motDePasseHash = await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            12
        );

        await User.create({
            nom: "Administrateur Village du Bénin",
            email: emailAdmin,
            motDePasse: motDePasseHash,
            role: "admin",
            actif: true
        });

        console.log("Compte administrateur créé avec succès !");
    } else {
        console.log("Le compte administrateur existe déjà. Aucune modification effectuée.");
    }
} else {
    console.log("ADMIN_EMAIL ou ADMIN_PASSWORD absent. Création ignorée.");
}

        app.listen(PORT, () => {
            console.log(`Serveur démarré sur http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Erreur de démarrage :", error.message);
        process.exit(1);
    }
};

startServer();


const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");

const creerAdmin = async () => {
    try {
        if (!process.env.MONGODB_URI ||
            !process.env.ADMIN_EMAIL ||
            !process.env.ADMIN_PASSWORD) {
            throw new Error("Une variable nécessaire est absente du fichier .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connexion MongoDB réussie !");

        const email = process.env.ADMIN_EMAIL;
        const motDePasse = process.env.ADMIN_PASSWORD;

        const adminExistant = await User.findOne({ email });

        if (adminExistant) {
            console.log("Ce compte administrateur existe déjà.");
            return;
        }

        const motDePasseHash = await bcrypt.hash(motDePasse, 12);

        const administrateur = new User({
            nom: "Administrateur Village du Bénin",
            email,
            motDePasse: motDePasseHash,
            role: "admin",
            actif: true
        });

        await administrateur.save();

        console.log("Compte administrateur créé avec succès !");
        console.log("Email :", email);

    } catch (error) {
        console.error("Erreur :", error.message);

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

creerAdmin();

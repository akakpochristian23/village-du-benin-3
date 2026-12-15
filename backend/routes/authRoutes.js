
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

// Connexion d'un utilisateur
router.post("/login", async (req, res) => {
    try {
        const { email, motDePasse } = req.body;

        if (!email || !motDePasse) {
            return res.status(400).json({
                message: "Veuillez renseigner votre email et votre mot de passe."
            });
        }

        const utilisateur = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!utilisateur || !utilisateur.actif) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        const motDePasseValide = await bcrypt.compare(
            motDePasse,
            utilisateur.motDePasse
        );

        if (!motDePasseValide) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET absent du fichier .env");
        }

        const token = jwt.sign(
            {
                id: utilisateur._id,
                role: utilisateur.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "30d"
            }
        );

        res.status(200).json({
            message: "Connexion réussie.",
            token,
            utilisateur: {
                id: utilisateur._id,
                nom: utilisateur.nom,
                email: utilisateur.email,
                role: utilisateur.role
            }
        });

    } catch (error) {
        console.error("Erreur de connexion :", error.message);

        res.status(500).json({
            message: "Une erreur est survenue lors de la connexion."
        });
    }
});

module.exports = router;

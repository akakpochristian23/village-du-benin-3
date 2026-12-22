
const express = require("express");

const router = express.Router();

// =====================================
// CONFIGURATION API BREVO
// =====================================

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

// =====================================
// ROUTE DE RECEPTION DES MESSAGES
// =====================================

router.post("/", async (req, res) => {
    try {
        const { nom, email, sujet, message } = req.body;

        // Verification des champs obligatoires
        if (!nom || !email || !sujet || !message) {
            return res.status(400).json({
                message: "Veuillez remplir tous les champs."
            });
        }

        // Nettoyage des donnees
        const donnees = {
            nom: String(nom).trim(),
            email: String(email).trim(),
            sujet: String(sujet).trim(),
            message: String(message).trim()
        };

        // Verification des longueurs
        if (
            donnees.nom.length > 100 ||
            donnees.email.length > 254 ||
            donnees.sujet.length > 100 ||
            donnees.message.length > 5000
        ) {
            return res.status(400).json({
                message: "Un ou plusieurs champs sont trop longs."
            });
        }

        // Verification de l'adresse email
        const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailValide.test(donnees.email)) {
            return res.status(400).json({
                message: "Adresse e-mail invalide."
            });
        }

        // Verification de la configuration
        if (
            !process.env.BREVO_API_KEY ||
            !process.env.CONTACT_EMAIL
        ) {
            console.error("Configuration API Brevo incomplete.");

            return res.status(500).json({
                message: "Le service de messagerie n'est pas configure."
            });
        }

        // Preparation du message
        const emailData = {
            sender: {
                name: "Village du Benin",
                email: "akakpochristian3@gmail.com"
            },

            // Le message arrive directement dans cette boite
            to: [
                {
                    email: process.env.CONTACT_EMAIL
                }
            ],

            // Permet de repondre directement au visiteur
            replyTo: {
                email: donnees.email,
                name: donnees.nom
            },

            subject: `Message du site : ${donnees.sujet}`,

            textContent: `
Nouveau message depuis le site du Village du Benin

Nom : ${donnees.nom}
Adresse e-mail : ${donnees.email}
Sujet : ${donnees.sujet}

Message :
${donnees.message}
            `
        };

        // Envoi via API HTTPS Brevo
        const response = await fetch(BREVO_API_URL, {
            method: "POST",

            headers: {
                "accept": "application/json",
                "api-key": process.env.BREVO_API_KEY,
                "content-type": "application/json"
            },

            body: JSON.stringify(emailData)
        });

        const resultat = await response.json();

        if (!response.ok) {
            console.error("Erreur API Brevo :", resultat);

            return res.status(500).json({
                message: "Brevo n'a pas pu envoyer votre message."
            });
        }

        console.log("Message envoyé avec succès via Brevo.");

        return res.status(200).json({
            message: "Votre message a été envoyé avec succès."
        });

    } catch (error) {
        console.error("Erreur API Brevo :", error.message);

        return res.status(500).json({
            message: "Impossible d'envoyer votre message pour le moment."
        });
    }
});

module.exports = router;


const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

// =====================================
// CONFIGURATION DE GMAIL
// =====================================

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// =====================================
// ROUTE DE RÉCEPTION DES MESSAGES
// =====================================

router.post("/", async (req, res) => {

    try {

        const { nom, email, sujet, message } = req.body;

        // Vérification des champs obligatoires
        if (!nom || !email || !sujet || !message) {
            return res.status(400).json({
                message: "Veuillez remplir tous les champs."
            });
        }

        // Nettoyage des données
        const donnees = {
            nom: String(nom).trim(),
            email: String(email).trim(),
            sujet: String(sujet).trim(),
            message: String(message).trim()
        };

        // Vérification des longueurs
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

        // Vérification de l'adresse e-mail
        const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailValide.test(donnees.email)) {
            return res.status(400).json({
                message: "Adresse e-mail invalide."
            });
        }

        // Vérification de la configuration
        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_PASS ||
            !process.env.CONTACT_EMAIL
        ) {
            console.error("Configuration e-mail incomplète.");

            return res.status(500).json({
                message: "Le service de messagerie n'est pas configuré."
            });
        }

        // Envoi du message
        await transporter.sendMail({

            from: `"Village du Bénin" <${process.env.EMAIL_USER}>`,

            to: process.env.CONTACT_EMAIL,

            replyTo: donnees.email,

            subject: `Message du site : ${donnees.sujet}`,

            text: `
Nouveau message depuis le site du Village du Bénin

Nom : ${donnees.nom}
Adresse e-mail : ${donnees.email}
Sujet : ${donnees.sujet}

Message :
${donnees.message}
            `
        });

        return res.status(200).json({
            message: "Votre message a été envoyé avec succès."
        });

    } catch (error) {

        console.error("Erreur d'envoi du message :", error.message);

        return res.status(500).json({
            message: "Impossible d'envoyer votre message pour le moment."
        });

    }

});

module.exports = router;

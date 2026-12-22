
const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

// =====================================
// CONFIGURATION DE BREVO SMTP
// =====================================

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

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
            !process.env.SMTP_HOST ||
            !process.env.SMTP_USER ||
            !process.env.SMTP_PASS ||
            !process.env.CONTACT_EMAIL
        ) {
            console.error("Configuration Brevo incomplete.");

            return res.status(500).json({
                message: "Le service de messagerie n'est pas configure."
            });
        }

        // Envoi du message avec Brevo
        await transporter.sendMail({
            from: `"Village du Benin" <${process.env.CONTACT_EMAIL}>`,
            to: process.env.CONTACT_EMAIL,
            replyTo: donnees.email,
            subject: `Message du site : ${donnees.sujet}`,
            text: `
Nouveau message depuis le site du Village du Benin

Nom : ${donnees.nom}
Adresse e-mail : ${donnees.email}
Sujet : ${donnees.sujet}

Message :
${donnees.message}
            `
        });

        return res.status(200).json({
            message: "Votre message a ete envoye avec succes."
        });

    } catch (error) {
        console.error("Erreur d'envoi Brevo :", error.message);

        return res.status(500).json({
            message: "Impossible d'envoyer votre message pour le moment."
        });
    }
});

module.exports = router;

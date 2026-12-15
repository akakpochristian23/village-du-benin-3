
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { proteger, autoriserRoles } = require("../middleware/authMiddleware");

// Toutes les routes sont réservées aux administrateurs
router.use(proteger, autoriserRoles("admin"));

// ======================================
// 1. RECUPERER TOUS LES UTILISATEURS
// ======================================
router.get("/", async (req, res) => {
    try {
        const utilisateurs = await User.find()
            .select("-motDePasse")
            .sort({ createdAt: -1 });

        res.status(200).json(utilisateurs);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la récupération des utilisateurs."
        });
    }
});

// ======================================
// 2. CREER UN UTILISATEUR
// ======================================
router.post("/", async (req, res) => {
    try {
        const { nom, email, motDePasse, role } = req.body;

        if (!nom || !email || !motDePasse) {
            return res.status(400).json({
                message: "Veuillez remplir tous les champs obligatoires."
            });
        }

        if (motDePasse.length < 8) {
            return res.status(400).json({
                message: "Le mot de passe doit contenir au moins 8 caractères."
            });
        }

        const roleFinal = role || "agent";

        if (!["admin", "agent"].includes(roleFinal)) {
            return res.status(400).json({
                message: "Rôle utilisateur invalide."
            });
        }

        const emailNormalise = email.toLowerCase().trim();

        const utilisateurExiste = await User.findOne({
            email: emailNormalise
        });

        if (utilisateurExiste) {
            return res.status(409).json({
                message: "Cette adresse email est déjà utilisée."
            });
        }

        const motDePasseCrypte = await bcrypt.hash(motDePasse, 12);

        const nouvelUtilisateur = await User.create({
            nom: nom.trim(),
            email: emailNormalise,
            motDePasse: motDePasseCrypte,
            role: roleFinal,
            actif: true
        });

        res.status(201).json({
            message: "Utilisateur créé avec succès.",
            utilisateur: {
                id: nouvelUtilisateur._id,
                nom: nouvelUtilisateur.nom,
                email: nouvelUtilisateur.email,
                role: nouvelUtilisateur.role,
                actif: nouvelUtilisateur.actif
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la création de l'utilisateur."
        });
    }
});

// ======================================
// 3. MODIFIER UN UTILISATEUR
// ======================================
router.put("/:id", async (req, res) => {
    try {
        const { nom, email, role, motDePasse } = req.body;

        const utilisateur = await User.findById(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({
                message: "Utilisateur introuvable."
            });
        }

        if (nom !== undefined) {
            if (!nom.trim()) {
                return res.status(400).json({
                    message: "Le nom ne peut pas être vide."
                });
            }

            utilisateur.nom = nom.trim();
        }

        if (email !== undefined) {
            const emailNormalise = email.toLowerCase().trim();

            if (!emailNormalise) {
                return res.status(400).json({
                    message: "L'adresse email est obligatoire."
                });
            }

            const emailExiste = await User.findOne({
                email: emailNormalise,
                _id: { $ne: utilisateur._id }
            });

            if (emailExiste) {
                return res.status(409).json({
                    message: "Cette adresse email est déjà utilisée."
                });
            }

            utilisateur.email = emailNormalise;
        }

        if (role !== undefined) {
            if (!["admin", "agent"].includes(role)) {
                return res.status(400).json({
                    message: "Rôle utilisateur invalide."
                });
            }

            if (
                utilisateur._id.toString() === req.utilisateur._id.toString() &&
                role !== "admin"
            ) {
                return res.status(400).json({
                    message: "Vous ne pouvez pas retirer votre propre rôle administrateur."
                });
            }

            utilisateur.role = role;
        }

        if (motDePasse !== undefined && motDePasse !== "") {
            if (motDePasse.length < 8) {
                return res.status(400).json({
                    message: "Le mot de passe doit contenir au moins 8 caractères."
                });
            }

            utilisateur.motDePasse = await bcrypt.hash(motDePasse, 12);
        }

        await utilisateur.save();

        res.status(200).json({
            message: "Utilisateur modifié avec succès.",
            utilisateur: {
                id: utilisateur._id,
                nom: utilisateur.nom,
                email: utilisateur.email,
                role: utilisateur.role,
                actif: utilisateur.actif
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la modification de l'utilisateur."
        });
    }
});

// ======================================
// 4. ACTIVER OU DESACTIVER UN UTILISATEUR
// ======================================
router.patch("/:id/statut", async (req, res) => {
    try {
        const { actif } = req.body;

        if (typeof actif !== "boolean") {
            return res.status(400).json({
                message: "Veuillez préciser le statut du compte."
            });
        }

        if (req.params.id === req.utilisateur._id.toString()) {
            return res.status(400).json({
                message: "Vous ne pouvez pas désactiver votre propre compte."
            });
        }

        const utilisateur = await User.findById(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({
                message: "Utilisateur introuvable."
            });
        }

        utilisateur.actif = actif;
        await utilisateur.save();

        res.status(200).json({
            message: actif
                ? "Compte activé avec succès."
                : "Compte désactivé avec succès.",
            utilisateur: {
                id: utilisateur._id,
                nom: utilisateur.nom,
                email: utilisateur.email,
                role: utilisateur.role,
                actif: utilisateur.actif
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors du changement de statut."
        });
    }
});

// ======================================
// 5. SUPPRIMER UN UTILISATEUR
// ======================================
router.delete("/:id", async (req, res) => {
    try {
        if (req.params.id === req.utilisateur._id.toString()) {
            return res.status(400).json({
                message: "Vous ne pouvez pas supprimer votre propre compte."
            });
        }

        const utilisateur = await User.findById(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({
                message: "Utilisateur introuvable."
            });
        }

        await User.findByIdAndDelete(req.params.id);

        res.status(200).json({
            message: "Utilisateur supprimé avec succès."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur lors de la suppression de l'utilisateur."
        });
    }
});

module.exports = router;

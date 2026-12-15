
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Vérifier l'authentification de l'utilisateur
const proteger = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Accès refusé. Veuillez vous connecter."
            });
        }

        const token = authorization.split(" ")[1];

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET absent du fichier .env");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const utilisateur = await User.findById(decoded.id)
            .select("-motDePasse");

        if (!utilisateur || !utilisateur.actif) {
            return res.status(401).json({
                message: "Compte utilisateur introuvable ou désactivé."
            });
        }

        req.utilisateur = utilisateur;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Session invalide ou expirée. Veuillez vous reconnecter."
        });
    }
};

// Vérifier le rôle de l'utilisateur
const autoriserRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.utilisateur || !roles.includes(req.utilisateur.role)) {
            return res.status(403).json({
                message: "Vous n'avez pas l'autorisation d'effectuer cette action."
            });
        }

        next();
    };
};

module.exports = {
    proteger,
    autoriserRoles
};

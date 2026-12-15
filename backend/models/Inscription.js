
const mongoose = require("mongoose");

const inscriptionSchema = new mongoose.Schema(
    {
        etudiant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Etudiant",
            required: true
        },

        programme: {
            type: String,
            required: true,
            enum: [
                // Formations professionnelles
                "Licence professionnelle Assistantat Administratif",
                "BTS Secrétariat Commercial Bilingue",
                "BTS Tourisme et Loisirs",

                // Formations linguistiques
                "Cours de français",
                "Immersion francophone",
                "Cours d'anglais"
            ],
            trim: true
        },

        anneeAcademique: {
            type: String,
            required: true,
            trim: true,
            default: () => {
                const maintenant = new Date();
                const annee = maintenant.getFullYear();
                const mois = maintenant.getMonth();
                const debut = mois >= 8 ? annee : annee - 1;

                return `${debut}-${debut + 1}`;
            }
        },

        statut: {
            type: String,
            enum: ["En attente", "Validée", "Rejetée"],
            default: "En attente"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Inscription", inscriptionSchema);

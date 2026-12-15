
const mongoose = require("mongoose");

// Validation du format de l'adresse e-mail
const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const sejourGroupeSchema = new mongoose.Schema(
    {
        // Programme linguistique choisi
        formation: {
            type: String,
            required: true,
            enum: [
                "Cours de français",
                "Programme d'immersion francophone",
                "Cours d'anglais"
            ]
        },

        // Informations de l'encadreur
        encadrant: {
            nom: {
                type: String,
                required: true,
                trim: true
            },

            prenom: {
                type: String,
                required: true,
                trim: true
            },

            email: {
                type: String,
                required: [true, "L'adresse e-mail de l'encadreur est obligatoire."],
                trim: true,
                lowercase: true,
                maxlength: [100, "L'adresse e-mail ne doit pas dépasser 100 caractères."],
                match: [
                    regexEmail,
                    "Veuillez saisir une adresse e-mail valide."
                ]
            }
        },

        // Établissement d'origine du groupe
        etablissement: {
            type: String,
            required: true,
            trim: true
        },

        // Pays d'origine des étudiants
        paysOrigine: {
            type: String,
            required: true,
            trim: true
        },

        // Effectif du groupe
        effectifEtudiants: {
            type: Number,
            required: true,
            min: 1
        },

        // Dates du séjour
        dateArrivee: {
            type: Date,
            required: true
        },

        dateDepart: {
            type: Date,
            required: true,
            validate: {
                validator: function(value) {
                    return value > this.dateArrivee;
                },
                message: "La date de départ doit être postérieure à la date d'arrivée."
            }
        },

        // Durée du séjour en jours
        dureeSejourJours: {
            type: Number,
            required: true,
            min: 1
        },

        // Hébergement choisi
        hebergement: {
            type: String,
            required: true,
            enum: [
                "Hébergement au Village du Bénin",
                "Hôtel",
                "Hébergement personnel",
                "Autre"
            ]
        },

        // Précisions éventuelles sur l'hébergement
        detailsHebergement: {
            type: String,
            trim: true,
            default: ""
        },

        // Année académique du séjour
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

        // Statut de la demande
        statut: {
            type: String,
            enum: ["En attente", "Validée", "Rejetée"],
            default: "En attente"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("SejourGroupe", sejourGroupeSchema);

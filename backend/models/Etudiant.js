
const mongoose = require("mongoose");

// Validation des noms et prénoms
const regexNom = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;

// Validation d'un numéro international, par exemple +22893601686
const regexTelephone = /^\+[1-9]\d{7,14}$/;

// Validation simple d'une adresse e-mail
const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const etudiantSchema = new mongoose.Schema(
    {
        // Informations personnelles
        nom: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 50,
            match: [regexNom, "Le nom contient des caractères invalides."]
        },

        prenom: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80,
            match: [regexNom, "Le prénom contient des caractères invalides."]
        },

        dateNaissance: {
            type: Date,
            required: true,
            validate: {
                validator: function(value) {
                    return value < new Date();
                },
                message: "La date de naissance doit être dans le passé."
            }
        },

        lieuNaissance: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        nationalite: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        sexe: {
            type: String,
            enum: ["Masculin", "Féminin", "Autre"],
            required: true
        },

        // Coordonnées
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            maxlength: 120,
            match: [regexEmail, "L'adresse e-mail est invalide."]
        },

        telephone: {
            type: String,
            required: true,
            trim: true,
            match: [
                regexTelephone,
                "Le numéro doit être au format international, par exemple +22893601686."
            ]
        },

        pays: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        // Parcours scolaire
        niveauEtudes: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        dernierEtablissement: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 120
        },

        dernierDiplome: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        anneeDiplome: {
            type: Number,
            min: 1950,
            max: new Date().getFullYear(),
            validate: {
                validator: function(value) {
                    return value === undefined || Number.isInteger(value);
                },
                message: "L'année du diplôme doit être un nombre entier."
            }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Etudiant", etudiantSchema);

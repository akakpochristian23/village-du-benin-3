
const mongoose = require("mongoose");

const anneeAcademiqueSchema = new mongoose.Schema(
    {
        libelle: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            match: [
                /^\d{4}-\d{4}$/,
                "Le format doit être AAAA-AAAA."
            ],
            validate: {
                validator: function(value) {
                    const parties = value.split("-").map(Number);

                    return parties[1] === parties[0] + 1;
                },
                message: "Les deux années doivent être consécutives."
            }
        },

        dateDebut: {
            type: Date,
            required: true
        },

        dateFin: {
            type: Date,
            required: true,
            validate: {
                validator: function(value) {
                    return value > this.dateDebut;
                },
                message: "La date de fin doit être postérieure à la date de début."
            }
        },

        active: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Une seule année académique peut être active à la fois.
anneeAcademiqueSchema.index(
    { active: 1 },
    {
        unique: true,
        partialFilterExpression: { active: true }
    }
);

module.exports = mongoose.model(
    "AnneeAcademique",
    anneeAcademiqueSchema
);

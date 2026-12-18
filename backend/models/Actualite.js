const mongoose = require("mongoose");

const actualiteSchema = new mongoose.Schema(
    {
        titre: {
            type: String,
            required: true,
            trim: true
        },
        contenu: {
            type: String,
            required: true
        },
        image: {
            type: String,
            default: null
        },
        imagePublicId: {
            type: String,
            default: null
        },
        categorie: {
            type: String,
            default: "Actualité"
        },
        auteur: {
            type: String,
            default: "Administration du Village du Bénin"
        },
        publie: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Actualite", actualiteSchema);

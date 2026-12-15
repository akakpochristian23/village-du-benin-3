const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        nom: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        motDePasse: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["admin", "agent"],
            default: "agent"
        },

        actif: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
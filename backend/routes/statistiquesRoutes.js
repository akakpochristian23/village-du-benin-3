
const express = require("express");
const router = express.Router();

const Inscription = require("../models/Inscription");
const SejourGroupe = require("../models/SejourGroupe");
const AnneeAcademique = require("../models/AnneeAcademique");

const {
    proteger,
    autoriserRoles
} = require("../middleware/authMiddleware");

// ==========================================
// STATISTIQUES GÉNÉRALES ET PAR ANNÉE
// ==========================================

router.get(
    "/",
    proteger,
    autoriserRoles("admin", "agent"),
    async (req, res) => {
        try {
            const annee = req.query.anneeAcademique || req.query.annee;

            // ==========================================
            // 1. PRÉPARATION DES FILTRES
            // ==========================================

            const filtreInscription = {};
            const filtreSejour = {};

            if (annee && annee !== "toutes") {
                filtreInscription.anneeAcademique = annee;
                filtreSejour.anneeAcademique = annee;
            }

            // ==========================================
            // 2. RÉCUPÉRATION DES DONNÉES
            // ==========================================

            const [
                inscriptions,
                sejours,
                annees
            ] = await Promise.all([
                Inscription.find(filtreInscription),
                SejourGroupe.find(filtreSejour),
                AnneeAcademique.find().sort({ dateDebut: -1 })
            ]);

            // ==========================================
            // 3. STATISTIQUES DES INSCRIPTIONS
            // ==========================================

            const totalInscriptions = inscriptions.length;

            const inscriptionsEnAttente = inscriptions.filter(
                item => item.statut === "En attente"
            ).length;

            const inscriptionsValidees = inscriptions.filter(
                item => item.statut === "Validée"
            ).length;

            const inscriptionsRejetees = inscriptions.filter(
                item => item.statut === "Rejetée"
            ).length;

            // ==========================================
            // 4. STATISTIQUES DES SÉJOURS DE GROUPE
            // ==========================================

            const totalSejours = sejours.length;

            const sejoursEnAttente = sejours.filter(
                item => item.statut === "En attente"
            ).length;

            const sejoursValides = sejours.filter(
                item => item.statut === "Validée"
            ).length;

            const sejoursRejetes = sejours.filter(
                item => item.statut === "Rejetée"
            ).length;

            // ==========================================
            // 5. EFFECTIF TOTAL DES SÉJOURS
            // ==========================================

            const totalEtudiantsSejours = sejours.reduce(
                (total, item) => {
                    const effectif = Number(item.effectifEtudiants || 0);

                    return total + (
                        Number.isFinite(effectif) && effectif > 0
                            ? effectif
                            : 0
                    );
                },
                0
            );

            // ==========================================
            // 6. FORMATIONS PROFESSIONNELLES
            // ==========================================

            const programmesProfessionnels = {};

            inscriptions.forEach(item => {
                const programme = (item.programme || "").trim();

                if (!programme) return;

                programmesProfessionnels[programme] =
                    (programmesProfessionnels[programme] || 0) + 1;
            });

            // ==========================================
            // 7. FORMATIONS LINGUISTIQUES
            // ==========================================

            const programmesLinguistiques = {};

            sejours.forEach(item => {
                const programme = (item.formation || "").trim();

                if (!programme) return;

                programmesLinguistiques[programme] =
                    (programmesLinguistiques[programme] || 0) + 1;
            });

            // ==========================================
            // 8. RÉPARTITION DES EFFECTIFS PAR PAYS
            // ==========================================

            const paysNormalises = {};

            sejours.forEach(item => {

                const pays = (item.paysOrigine || "").trim();

                // Ignorer les pays non renseignés
                if (!pays) return;

                // Normaliser pour éviter les doublons
                const clePays = pays
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase();

                const effectif = Number(item.effectifEtudiants);

                // Ignorer les effectifs invalides
                if (!Number.isFinite(effectif) || effectif <= 0) {
                    return;
                }

                if (!paysNormalises[clePays]) {
                    paysNormalises[clePays] = {
                        nom: pays,
                        effectif: 0
                    };
                }

                // Additionner les effectifs du même pays
                paysNormalises[clePays].effectif += effectif;
            });

            // Objet directement exploitable par Chart.js
            const paysOrigine = {};

            Object.values(paysNormalises).forEach(item => {
                paysOrigine[item.nom] = item.effectif;
            });

            // ==========================================
            // 9. JOURNAUX DE DIAGNOSTIC
            // ==========================================

            console.log("--------------------------------------");
            console.log("STATISTIQUES DES PAYS D'ORIGINE");
            console.log("Année sélectionnée :", annee || "toutes");
            console.log("Nombre de séjours :", sejours.length);
            console.log("Effectif total :", totalEtudiantsSejours);
            console.log("Répartition par pays :", paysOrigine);
            console.log("--------------------------------------");

            // ==========================================
            // 10. RÉPONSE FINALE
            // ==========================================

            res.status(200).json({

                message: "Statistiques récupérées avec succès.",

                filtre: {
                    anneeAcademique: annee || "toutes"
                },

                statistiques: {

                    totalDossiers:
                        totalInscriptions + totalSejours,

                    totalInscriptions,
                    totalSejours,
                    totalEtudiantsSejours,

                    enAttente:
                        inscriptionsEnAttente + sejoursEnAttente,

                    valides:
                        inscriptionsValidees + sejoursValides,

                    rejetes:
                        inscriptionsRejetees + sejoursRejetes,

                    inscriptions: {
                        total: totalInscriptions,
                        enAttente: inscriptionsEnAttente,
                        validees: inscriptionsValidees,
                        rejetees: inscriptionsRejetees
                    },

                    sejours: {
                        total: totalSejours,
                        enAttente: sejoursEnAttente,
                        valides: sejoursValides,
                        rejetes: sejoursRejetes,
                        totalEtudiants: totalEtudiantsSejours
                    },

                    programmesProfessionnels,
                    programmesLinguistiques,
                    paysOrigine
                },

                anneesAcademiques: annees
            });

        } catch (error) {

            console.error(
                "Erreur statistiques :",
                error
            );

            res.status(500).json({
                message: "Erreur lors du calcul des statistiques."
            });
        }
    }
);

module.exports = router;


document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. VÉRIFICATION DE LA SESSION
    // ==========================================

    const token = localStorage.getItem("token");
    const utilisateurJSON = localStorage.getItem("utilisateur");

    if (!token || !utilisateurJSON) {
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    let utilisateur;

    try {
        utilisateur = JSON.parse(utilisateurJSON);
    } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    if (!["admin", "agent"].includes(utilisateur.role)) {
        localStorage.removeItem("token");
        localStorage.removeItem("utilisateur");
        window.location.href = "/frontend/html/connexion.html";
        return;
    }

    // ==========================================
        // MASQUER LA GESTION DES UTILISATEURS AUX AGENTS
    // ==========================================

    const lienUtilisateurs = document.querySelector(
        'a[href="utilisateurs.html"]'
    );

    if (lienUtilisateurs && utilisateur.role !== "admin") {
        lienUtilisateurs.style.display = "none";
    }


    // ==========================================
    // 2. INFORMATIONS ADMINISTRATEUR
    // ==========================================

    const adminName = document.getElementById("admin-name");
    const adminRole = document.getElementById("admin-role");
    const adminAvatar = document.querySelector(".admin-avatar");

    if (adminName) {
        adminName.textContent = utilisateur.nom || "Utilisateur";
    }

    if (adminRole) {
        adminRole.textContent =
            utilisateur.role === "admin" ? "Administrateur" : "Agent";
    }

    if (adminAvatar) {
        adminAvatar.textContent =
            (utilisateur.nom || "U").charAt(0).toUpperCase();
    }

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // ==========================================
    // 3. ÉLÉMENTS DU TABLEAU DE BORD
    // ==========================================

    const filtreAnnee = document.getElementById("filtre-annee");
    const tableau = document.getElementById("inscriptions-table");
    const refreshButton = document.getElementById("refresh-button");
    const exportButton = document.getElementById("export-excel");

    const elements = {
        dossiers: document.getElementById("total-dossiers"),
        inscriptions: document.getElementById("total-inscriptions"),
        sejours: document.getElementById("total-sejours"),
        attente: document.getElementById("inscriptions-attente"),
        validees: document.getElementById("inscriptions-validees"),
        rejetees: document.getElementById("inscriptions-rejetees"),
        etudiants: document.getElementById("total-etudiants-sejours")
    };

    let graphiqueDemandes = null;
    let graphiqueStatuts = null;
    let graphiqueProfessionnel = null;
    let graphiqueLinguistique = null;
    let graphiquePays = null;

    let statistiquesActuelles = null;


    // ==========================================
    // 4. REQUÊTE API
    // ==========================================

    async function requeteAPI(url) {

        const response = await fetch(url, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Une erreur est survenue."
            );
        }

        return data;
    }


    // ==========================================
    // 5. REMPLIR LE FILTRE DES ANNÉES
    // ==========================================

    function remplirFiltreAnnees(annees) {

        filtreAnnee.innerHTML = `
            <option value="toutes">Toutes les années</option>
        `;

        annees.forEach(annee => {

            const option = document.createElement("option");

            option.value = annee.libelle;
            option.textContent = annee.libelle;

            filtreAnnee.appendChild(option);

        });

        const anneeActive = annees.find(
            annee => annee.active === true
        );

        filtreAnnee.value = anneeActive
            ? anneeActive.libelle
            : "toutes";
    }


    // ==========================================
    // 6. AFFICHER LES CARTES STATISTIQUES
    // ==========================================

    function afficherCartes(stats) {

        elements.dossiers.textContent = stats.totalDossiers ?? 0;
        elements.inscriptions.textContent = stats.totalInscriptions ?? 0;
        elements.sejours.textContent = stats.totalSejours ?? 0;
        elements.attente.textContent = stats.enAttente ?? 0;
        elements.validees.textContent = stats.valides ?? 0;
        elements.rejetees.textContent = stats.rejetes ?? 0;
        elements.etudiants.textContent = stats.totalEtudiantsSejours ?? 0;
    }


    // ==========================================
    // 7. GRAPHIQUE DES DEMANDES
    // ==========================================

    function afficherGraphiqueDemandes(stats) {

        const canvas = document.getElementById("graphique-demandes");

        if (!canvas || typeof Chart === "undefined") return;

        if (graphiqueDemandes) {
            graphiqueDemandes.destroy();
        }

        graphiqueDemandes = new Chart(canvas, {

            type: "bar",

            data: {
                labels: [
                    "Inscriptions professionnelles",
                    "Séjours de groupe"
                ],

                datasets: [{
                    label: "Nombre de demandes",
                    data: [
                        stats.totalInscriptions || 0,
                        stats.totalSejours || 0
                    ],
                    backgroundColor: ["#17613D", "#2563EB"],
                    borderRadius: 8,
                    maxBarThickness: 65
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });
    }


    // ==========================================
    // 8. GRAPHIQUE DES STATUTS
    // ==========================================

    function afficherGraphiqueStatuts(stats) {

        const canvas = document.getElementById("graphique-statuts");

        if (!canvas || typeof Chart === "undefined") return;

        if (graphiqueStatuts) {
            graphiqueStatuts.destroy();
        }

        graphiqueStatuts = new Chart(canvas, {

            type: "doughnut",

            data: {
                labels: ["En attente", "Validés", "Rejetés"],

                datasets: [{
                    data: [
                        stats.enAttente || 0,
                        stats.valides || 0,
                        stats.rejetes || 0
                    ],

                    backgroundColor: [
                        "#D97706",
                        "#17613D",
                        "#DC2626"
                    ],

                    borderWidth: 2,
                    borderColor: "#FFFFFF"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }


    // ==========================================
    // 9. GRAPHIQUE DES FORMATIONS PROFESSIONNELLES
    // ==========================================

    function afficherGraphiqueProfessionnel(stats) {

        const canvas = document.getElementById("graphique-professionnel");

        if (!canvas || typeof Chart === "undefined") return;

        if (graphiqueProfessionnel) {
            graphiqueProfessionnel.destroy();
        }

        const donnees = Object.entries(
            stats.programmesProfessionnels || {}
        );

        graphiqueProfessionnel = new Chart(canvas, {

            type: "bar",

            data: {
                labels: donnees.map(item => item[0]),

                datasets: [{
                    label: "Nombre d'inscriptions",
                    data: donnees.map(item => item[1]),
                    backgroundColor: "#17613D",
                    borderRadius: 7
                }]
            },

            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });
    }


    // ==========================================
    // 10. GRAPHIQUE DES FORMATIONS LINGUISTIQUES
    // ==========================================

    function afficherGraphiqueLinguistique(stats) {

        const canvas = document.getElementById("graphique-linguistique");

        if (!canvas || typeof Chart === "undefined") return;

        if (graphiqueLinguistique) {
            graphiqueLinguistique.destroy();
        }

        const donnees = Object.entries(
            stats.programmesLinguistiques || {}
        );

        graphiqueLinguistique = new Chart(canvas, {

            type: "doughnut",

            data: {
                labels: donnees.map(item => item[0]),

                datasets: [{
                    data: donnees.map(item => item[1]),

                    backgroundColor: [
                        "#17613D",
                        "#2563EB",
                        "#D97706"
                    ],

                    borderWidth: 2,
                    borderColor: "#FFFFFF"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }


    // ==========================================
    // 11. GRAPHIQUE DES PAYS D'ORIGINE
    // ==========================================

    function afficherGraphiquePays(stats) {

        const canvas = document.getElementById("graphique-pays");

        if (!canvas || typeof Chart === "undefined") return;

        if (graphiquePays) {
            graphiquePays.destroy();
        }

        const donnees = Object.entries(
            stats.paysOrigine || {}
        );

        graphiquePays = new Chart(canvas, {

            type: "bar",

            data: {
                labels: donnees.map(item => item[0]),

                datasets: [{
                    label: "Nombre d'étudiants",
                    data: donnees.map(item => item[1]),
                    backgroundColor: "#2563EB",
                    borderRadius: 7
                }]
            },

            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });
    }


    // ==========================================
    // 12. CHARGER LES STATISTIQUES
    // ==========================================

    async function chargerStatistiques(annee = "toutes") {

        try {

            const url =
                `http://localhost:5000/api/statistiques?annee=${encodeURIComponent(annee)}`;

            const data = await requeteAPI(url);

            const stats = data.statistiques;

            statistiquesActuelles = stats;

            afficherCartes(stats);

            afficherGraphiqueDemandes(stats);
            afficherGraphiqueStatuts(stats);
            afficherGraphiqueProfessionnel(stats);
            afficherGraphiqueLinguistique(stats);
            afficherGraphiquePays(stats);

        } catch (error) {

            console.error("Erreur statistiques :", error);

            statistiquesActuelles = null;

            Object.values(elements).forEach(element => {
                if (element) element.textContent = "!";
            });

            alert("Impossible de charger les statistiques : " + error.message);
        }
    }


    // ==========================================
    // 13. EXPORTER LES STATISTIQUES EN EXCEL
    // ==========================================

    function exporterStatistiquesExcel() {

        if (!statistiquesActuelles) {
            alert("Aucune statistique disponible à exporter.");
            return;
        }

        if (typeof XLSX === "undefined") {
            alert("La bibliothèque Excel n'est pas chargée. Vérifiez votre connexion Internet.");
            return;
        }

        const stats = statistiquesActuelles;
        const annee = filtreAnnee.value;

        // Feuille de synthèse

        const synthese = [
            ["VILLAGE DU BÉNIN - TABLEAU DE BORD"],
            ["Année académique", annee],
            [],
            ["Indicateur", "Nombre"],
            ["Total des dossiers", stats.totalDossiers || 0],
            ["Inscriptions professionnelles", stats.totalInscriptions || 0],
            ["Demandes de séjours", stats.totalSejours || 0],
            ["Étudiants en séjour", stats.totalEtudiantsSejours || 0],
            ["Demandes en attente", stats.enAttente || 0],
            ["Demandes validées", stats.valides || 0],
            ["Demandes rejetées", stats.rejetes || 0]
        ];

        // Fonction de création des autres feuilles

        function creerFeuille(titre, donnees) {

            const lignes = [
                [titre],
                ["Programme / Pays", "Nombre"]
            ];

            const entrees = Object.entries(donnees || {});

            if (entrees.length === 0) {

                lignes.push(["Aucune donnée", 0]);

            } else {

                entrees.forEach(([nom, nombre]) => {
                    lignes.push([nom, nombre]);
                });

            }

            return XLSX.utils.aoa_to_sheet(lignes);
        }

        // Création du classeur

        const classeur = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            classeur,
            XLSX.utils.aoa_to_sheet(synthese),
            "Synthèse"
        );

        XLSX.utils.book_append_sheet(
            classeur,
            creerFeuille(
                "FORMATIONS PROFESSIONNELLES",
                stats.programmesProfessionnels
            ),
            "Formations pro"
        );

        XLSX.utils.book_append_sheet(
            classeur,
            creerFeuille(
                "FORMATIONS LINGUISTIQUES",
                stats.programmesLinguistiques
            ),
            "Formations langues"
        );

        XLSX.utils.book_append_sheet(
            classeur,
            creerFeuille(
                "PAYS D'ORIGINE",
                stats.paysOrigine
            ),
            "Pays d'origine"
        );

        // Téléchargement du fichier Excel

        const nomFichier =
            `Statistiques_Village_du_Benin_${annee}.xlsx`;

        XLSX.writeFile(classeur, nomFichier);
    }
    
// ==========================================
// EXPORTER LES STATISTIQUES EN PDF
// ==========================================

async function exporterStatistiquesPDF() {

    if (!statistiquesActuelles) {
        alert("Aucune statistique disponible à exporter.");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("La bibliothèque PDF n'est pas chargée.");
        return;
    }

    const stats = statistiquesActuelles;
    const annee = filtreAnnee.value;

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    const largeur = pdf.internal.pageSize.getWidth();
    const hauteur = pdf.internal.pageSize.getHeight();

    let positionY = 20;

    // Couleurs du Village du Bénin
    const vert = [23, 97, 61];
    const gris = [90, 90, 90];

    // Ajouter le logo
    try {

        const logo = new Image();
        logo.src = "/frontend/image/logo.jpeg";

        await new Promise((resolve, reject) => {
            logo.onload = resolve;
            logo.onerror = reject;
        });

        const canvas = document.createElement("canvas");
        canvas.width = logo.naturalWidth;
        canvas.height = logo.naturalHeight;

        const contexte = canvas.getContext("2d");
        contexte.drawImage(logo, 0, 0);

        const logoBase64 = canvas.toDataURL("image/jpeg");

        pdf.addImage(
            logoBase64,
            "JPEG",
            15,
            10,
            25,
            25
        );

    } catch (error) {
        console.warn("Logo non disponible :", error);
    }

    // En-tête
    pdf.setTextColor(...vert);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);

    pdf.text(
        "VILLAGE DU BENIN",
        largeur / 2,
        20,
        { align: "center" }
    );

    pdf.setFontSize(10);
    pdf.setTextColor(...gris);
    pdf.setFont("helvetica", "normal");

    pdf.text(
        "UNIVERSITE DE LOME - TOGO",
        largeur / 2,
        27,
        { align: "center" }
    );

    pdf.setDrawColor(...vert);
    pdf.setLineWidth(0.8);
    pdf.line(15, 40, largeur - 15, 40);

    positionY = 52;

    // Titre du rapport
    pdf.setFontSize(15);
    pdf.setTextColor(...vert);
    pdf.setFont("helvetica", "bold");

    pdf.text(
        "RAPPORT DES STATISTIQUES",
        largeur / 2,
        positionY,
        { align: "center" }
    );

    positionY += 12;

    pdf.setFontSize(11);
    pdf.setTextColor(50, 50, 50);
    pdf.setFont("helvetica", "normal");

    pdf.text(
        `Annee academique : ${annee}`,
        15,
        positionY
    );

    positionY += 15;

    // Fonction pour ajouter un titre de section
    function ajouterTitre(titre) {

        if (positionY > hauteur - 30) {
            pdf.addPage();
            positionY = 20;
        }

        pdf.setFillColor(...vert);
        pdf.roundedRect(
            15,
            positionY - 6,
            largeur - 30,
            10,
            2,
            2,
            "F"
        );

        pdf.setTextColor(255, 255, 255);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);

        pdf.text(titre, 19, positionY + 1);

        positionY += 13;
    }

    // Fonction pour ajouter une ligne
    function ajouterLigne(libelle, valeur) {

        if (positionY > hauteur - 20) {
            pdf.addPage();
            positionY = 20;
        }

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(50, 50, 50);

        pdf.text(String(libelle), 18, positionY);
        pdf.text(String(valeur), largeur - 18, positionY, {
            align: "right"
        });

        pdf.setDrawColor(220, 220, 220);
        pdf.line(15, positionY + 3, largeur - 15, positionY + 3);

        positionY += 10;
    }

    // 1. Synthèse générale
    ajouterTitre("1. SYNTHESE GENERALE");

    ajouterLigne("Total des dossiers", stats.totalDossiers || 0);
    ajouterLigne("Inscriptions professionnelles", stats.totalInscriptions || 0);
    ajouterLigne("Demandes de sejour", stats.totalSejours || 0);
    ajouterLigne("Etudiants en sejour", stats.totalEtudiantsSejours || 0);
    ajouterLigne("Demandes en attente", stats.enAttente || 0);
    ajouterLigne("Demandes validees", stats.valides || 0);
    ajouterLigne("Demandes rejetees", stats.rejetes || 0);

    positionY += 8;

    // Fonction pour afficher les programmes et les pays
    function ajouterListe(titre, donnees) {

        ajouterTitre(titre);

        const entrees = Object.entries(donnees || {});

        if (entrees.length === 0) {
            ajouterLigne("Aucune donnee disponible", 0);
        } else {
            entrees.forEach(([nom, nombre]) => {
                ajouterLigne(nom, nombre);
            });
        }

        positionY += 8;
    }

    // 2. Formations professionnelles
    ajouterListe(
        "2. FORMATIONS PROFESSIONNELLES",
        stats.programmesProfessionnels
    );

    // 3. Formations linguistiques
    ajouterListe(
        "3. FORMATIONS LINGUISTIQUES",
        stats.programmesLinguistiques
    );

    // 4. Pays d'origine
    ajouterListe(
        "4. PAYS D'ORIGINE DES ETUDIANTS",
        stats.paysOrigine
    );

    // Pied de page
    const nombrePages = pdf.internal.getNumberOfPages();

    for (let i = 1; i <= nombrePages; i++) {

        pdf.setPage(i);

        pdf.setFontSize(8);
        pdf.setTextColor(120, 120, 120);

        pdf.text(
            "Village du Benin - Universite de Lome",
            15,
            hauteur - 10
        );

        pdf.text(
            `Page ${i} / ${nombrePages}`,
            largeur - 15,
            hauteur - 10,
            { align: "right" }
        );
    }

    // Télécharger le PDF
    pdf.save(`Rapport_Village_du_Benin_${annee}.pdf`);
}



    // ==========================================
    // 14. INSCRIPTIONS RÉCENTES
    // ==========================================

    async function chargerInscriptions() {

        if (!tableau) return;

        tableau.innerHTML = `
            <tr>
                <td colspan="4">Chargement des inscriptions...</td>
            </tr>
        `;

        try {

            const data = await requeteAPI(
                "http://localhost:5000/api/inscriptions"
            );

            let inscriptions = data.inscriptions || [];

            const anneeChoisie = filtreAnnee.value;

            if (anneeChoisie !== "toutes") {

                inscriptions = inscriptions.filter(
                    inscription =>
                        inscription.anneeAcademique === anneeChoisie
                );
            }

            if (inscriptions.length === 0) {

                tableau.innerHTML = `
                    <tr>
                        <td colspan="4">
                            Aucune inscription enregistrée pour cette année.
                        </td>
                    </tr>
                `;

                return;
            }

            tableau.innerHTML = "";

            inscriptions.slice(0, 10).forEach(inscription => {

                const etudiant = inscription.etudiant || {};

                const nomComplet = [
                    etudiant.prenom,
                    etudiant.nom
                ].filter(Boolean).join(" ") || "Étudiant inconnu";

                const programme =
                    inscription.programme || "Non renseigné";

                const date = inscription.createdAt
                    ? new Date(inscription.createdAt).toLocaleDateString("fr-FR")
                    : "Non renseignée";

                const statut = inscription.statut || "En attente";

                let classeStatut = "attente";

                if (statut === "Validée") {
                    classeStatut = "validee";
                } else if (statut === "Rejetée") {
                    classeStatut = "rejetee";
                }

                const ligne = document.createElement("tr");

                const celluleEtudiant = document.createElement("td");
                celluleEtudiant.textContent = nomComplet;

                const celluleProgramme = document.createElement("td");
                celluleProgramme.textContent = programme;

                const celluleDate = document.createElement("td");
                celluleDate.textContent = date;

                const celluleStatut = document.createElement("td");

                const badge = document.createElement("span");
                badge.className = `statut-badge ${classeStatut}`;
                badge.textContent = statut;

                celluleStatut.appendChild(badge);

                ligne.append(
                    celluleEtudiant,
                    celluleProgramme,
                    celluleDate,
                    celluleStatut
                );

                tableau.appendChild(ligne);

            });

        } catch (error) {

            console.error("Erreur inscriptions :", error);

            tableau.innerHTML = `
                <tr>
                    <td colspan="4">
                        ${error.message}
                    </td>
                </tr>
            `;
        }
    }


    // ==========================================
    // 15. CHARGEMENT INITIAL
    // ==========================================

    async function initialiserDashboard() {

        try {

            const data = await requeteAPI(
                "http://localhost:5000/api/statistiques?annee=toutes"
            );

            remplirFiltreAnnees(data.anneesAcademiques || []);

            await chargerStatistiques(filtreAnnee.value);

            await chargerInscriptions();

        } catch (error) {

            console.error("Erreur initialisation :", error);

            alert("Impossible de charger le tableau de bord : " + error.message);
        }
    }


    // ==========================================
    // 16. CHANGEMENT D'ANNÉE ACADÉMIQUE
    // ==========================================

    filtreAnnee.addEventListener("change", async () => {

        await Promise.all([
            chargerStatistiques(filtreAnnee.value),
            chargerInscriptions()
        ]);

    });


   // ==========================================
// 17. BOUTONS D'EXPORTATION
// ==========================================

if (exportButton) {

    exportButton.addEventListener("click", () => {
        exporterStatistiquesExcel();
    });

}

const exportPDFButton = document.getElementById("export-pdf");

if (exportPDFButton) {

    exportPDFButton.addEventListener("click", () => {
        exporterStatistiquesPDF();
    });

}


    // ==========================================
    // 18. ACTUALISATION
    // ==========================================

    if (refreshButton) {

        refreshButton.addEventListener("click", async () => {

            refreshButton.disabled = true;
            refreshButton.textContent = "Actualisation...";

            await Promise.all([
                chargerStatistiques(filtreAnnee.value),
                chargerInscriptions()
            ]);

            refreshButton.disabled = false;
            refreshButton.textContent = "Actualiser";

        });

    }


    // ==========================================
    // 19. DÉCONNEXION
    // ==========================================

    const logoutButton = document.getElementById("logout-button");

    if (logoutButton) {

        logoutButton.addEventListener("click", () => {

            localStorage.removeItem("token");
            localStorage.removeItem("utilisateur");

            window.location.href = "/frontend/html/connexion.html";

        });

    }


    // ==========================================
    // 20. DÉMARRAGE
    // ==========================================

    initialiserDashboard();

});

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("login-form");
    const password = document.getElementById("password");
    const togglePassword = document.getElementById("toggle-password");
    const message = document.getElementById("login-message");
    const currentYear = document.getElementById("current-year");
    const boutonConnexion = form.querySelector(".submit-btn");

    // =====================================
    // ICÔNES DU MOT DE PASSE
    // =====================================

    const eyeOpen = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/>
            <circle cx="12" cy="12" r="3"/>
        </svg>
    `;

    const eyeClosed = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3 3 18 18"/>
            <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a14 14 0 0 1-3.1 3.8"/>
            <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.3 0 2.5-.3 3.5-.8"/>
        </svg>
    `;

    // =====================================
    // AFFICHER / MASQUER LE MOT DE PASSE
    // =====================================

    togglePassword.addEventListener("click", () => {

        const hidden = password.type === "password";

        password.type = hidden ? "text" : "password";

        togglePassword.innerHTML = hidden ? eyeClosed : eyeOpen;

        togglePassword.setAttribute(
            "aria-label",
            hidden ? "Masquer le mot de passe" : "Afficher le mot de passe"
        );

        togglePassword.setAttribute("aria-pressed", String(hidden));

    });

    // =====================================
    // ANNÉE AUTOMATIQUE
    // =====================================

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // =====================================
    // CONNEXION ADMINISTRATEUR / AGENT
    // =====================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.textContent = "";
        message.className = "form-message";

        const email = document.getElementById("email").value.trim();
        const motDePasse = password.value;

        if (!email || !motDePasse) {
            message.textContent = "Veuillez remplir tous les champs.";
            return;
        }

        if (motDePasse.length < 8) {
            message.textContent =
                "Votre mot de passe doit contenir au moins 8 caractères.";
            return;
        }

        boutonConnexion.disabled = true;
        boutonConnexion.textContent = "Connexion en cours...";

        try {

            const response = await fetch(
                "http://localhost:5000/api/auth/login",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        motDePasse: motDePasse
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Identifiants incorrects.");
            }

            if (!data.token || !data.utilisateur) {
                throw new Error("Réponse du serveur invalide.");
            }

            if (!["admin", "agent"].includes(data.utilisateur.role)) {
                throw new Error("Accès réservé au personnel autorisé.");
            }

            localStorage.setItem("token", data.token);

            localStorage.setItem(
                "utilisateur",
                JSON.stringify(data.utilisateur)
            );

            message.textContent = "Connexion réussie ! Redirection...";

            message.classList.add("success");

            window.location.href = "/frontend/html/dashboard.html";

        } catch (error) {

            message.textContent = error.message;

            message.classList.add("error");

        } finally {

            boutonConnexion.disabled = false;
            boutonConnexion.innerHTML =
                'Se connecter <span aria-hidden="true">→</span>';

        }

    });

});
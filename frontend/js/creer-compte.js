
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("register-form");
    const password = document.getElementById("password");
    const confirmPassword = document.getElementById("confirm-password");
    const message = document.getElementById("register-message");

    // Vérification de la confirmation du mot de passe
    function checkPasswords() {
        if (confirmPassword.value === "") {
            confirmPassword.setCustomValidity("");
            return;
        }

        if (password.value !== confirmPassword.value) {
            confirmPassword.setCustomValidity(
                "Les deux mots de passe ne correspondent pas."
            );
        } else {
            confirmPassword.setCustomValidity("");
        }
    }

    password.addEventListener("input", checkPasswords);
    confirmPassword.addEventListener("input", checkPasswords);

    // Afficher ou masquer les mots de passe
    [password, confirmPassword].forEach((field) => {
        const wrapper = document.createElement("div");
        wrapper.className = "password-wrapper";

        field.parentNode.insertBefore(wrapper, field);
        wrapper.appendChild(field);

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "password-toggle";
        toggle.textContent = "Afficher";
        toggle.setAttribute("aria-label", "Afficher le mot de passe");

        wrapper.appendChild(toggle);

        toggle.addEventListener("click", () => {
            const hidden = field.type === "password";

            field.type = hidden ? "text" : "password";
            toggle.textContent = hidden ? "Masquer" : "Afficher";
            toggle.setAttribute(
                "aria-label",
                hidden ? "Masquer le mot de passe" : "Afficher le mot de passe"
            );
        });
    });

    // Validation du formulaire
    form.addEventListener("submit", (event) => {
        event.preventDefault();

        checkPasswords();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        message.textContent = "";

        alert(
            "Le formulaire est correctement rempli. La prochaine étape sera de connecter le compte à la base de données."
        );
    });

});

const form = document.getElementById("connexionForm");
const message = document.getElementById("message");

form.addEventListener("submit", async function(e) {
    e.preventDefault();
    const formData = new FormData(form);

    try {
        // Le PHP est dans le même dossier que le HTML
        const response = await fetch("/http/Connexion/connexion.php", { method: "POST", body: formData });
        const text = await response.text();
        console.log("Réponse serveur brute :", text);

        let data;
        try {
            data = JSON.parse(text);
        } catch (err) {
            message.style.color = "red";
            message.textContent = "Erreur serveur ❌";
            return;
        }

        if (data.success) {
            message.style.color = "green";
            message.textContent = data.message;
            setTimeout(() => window.location.href = "/http/Accueil/accueil.html", 1000);
        } else {
            message.style.color = "red";
            message.textContent = "Identifiants incorrects ❌";
        }
    } catch {
        message.style.color = "red";
        message.textContent = "Erreur de connexion au serveur ❌";
    }
});

// profil.js - Version Complète (Stats mises à jour)

document.addEventListener("DOMContentLoaded", () => {

    /* ==========================
       🔹 Sélection des éléments
    ========================== */
    const fullUsernameHeader = document.getElementById("fullUsername");
    const profilePhoto = document.getElementById("profilePhoto");

    const roleDisplayValue = document.getElementById("roleDisplayValue");
    const roleSelect = document.getElementById("roleSelect");
    const troupeInput = document.getElementById("troupeValue");
    
    const managerFooter = document.getElementById("managerFooter");
    const deleteButton = document.getElementById("deleteProfileButton");
    const saveRoleButton = document.getElementById("saveRoleButton");
    const notificationToast = document.getElementById("notification-toast");

    const managerRoles = ["chef", "ct", "admin"];

    /* ==========================
       🔹 Fonctions utilitaires
    ========================== */
    const getUserIdFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        return params.get("id"); 
    };

    const showNotification = (message, success = true) => {
        const icon = success ? "✅" : "❌";
        const typeClass = success ? "toast-success" : "toast-error";

        notificationToast.classList.remove("toast-success", "toast-error", "show");
        notificationToast.innerHTML = `<span class="toast-icon">${icon}</span> ${message}`;
        notificationToast.classList.add(typeClass, "show");
        setTimeout(() => notificationToast.classList.remove("show"), 3000);
    };

    const formatRoleForDisplay = role => {
        if (!role) return "Scout";
        switch (role.toLowerCase()) {
            case "ct": return "Chef de Troupe (CT)";
            case "chef": return "Chef";
            case "admin": return "Admin";
            case "scout": return "Scout";
            default: return role;
        }
    };

    /* ==========================
       🔹 Interface Édition Rôle
    ========================== */
    function enableRoleEdit(currentRole) {
        roleDisplayValue.style.display = "none";
        roleSelect.style.display = "block";
        saveRoleButton.style.display = "inline-block";
        
        const formatted = (currentRole || "scout").toLowerCase().split("(")[0].trim();
        if (roleSelect.querySelector(`option[value="${formatted}"]`)) {
             roleSelect.value = formatted;
        } else {
             roleSelect.value = 'scout';
        }
    }
    
    function disableRoleEdit() {
        roleDisplayValue.style.display = "block";
        roleSelect.style.display = "none";
        saveRoleButton.style.display = "none";
    }

    /* ==========================
       ⭐️ Gestion permissions
    ========================== */
    function setupManagerView(loggedUserRole, targetId, loggedId, targetUserRole) {
        const targetIdStr = String(targetId);
        const loggedIdStr = String(loggedId);
        const targetRoleLower = targetUserRole.toLowerCase();
        
        const isManagerViewingOther = managerRoles.includes(loggedUserRole) && targetIdStr && targetIdStr !== loggedIdStr;

        managerFooter.style.display = "none";
        disableRoleEdit();
        deleteButton.style.display = "none";

        if (!isManagerViewingOther) return;

        let canEdit = false;
        let canDelete = false;

        if (targetRoleLower === 'scout') {
            canEdit = true; canDelete = true;
        } else if (targetRoleLower === 'chef') {
            if (loggedUserRole === 'ct' || loggedUserRole === 'admin') {
                canEdit = true; canDelete = true;
            }
        } else if (targetRoleLower === 'ct') {
            if (loggedUserRole === 'admin') {
                canEdit = true; canDelete = true;
            }
        } else if (targetRoleLower === 'admin') {
            if (loggedUserRole === 'admin') {
                canEdit = true; canDelete = true;
            }
        }

        if (!canEdit && !canDelete) return;

        managerFooter.style.display = "block";

        if (canEdit) {
            Array.from(roleSelect.options).forEach(opt => opt.style.display = 'block');
            if (loggedUserRole === 'chef') {
                Array.from(roleSelect.options).forEach(option => {
                    if (option.value !== 'scout') option.style.display = 'none';
                });
            } else if (loggedUserRole === 'ct') {
                Array.from(roleSelect.options).forEach(option => {
                    if (option.value === 'admin' || option.value === 'ct') option.style.display = 'none';
                });
            }
            enableRoleEdit(targetUserRole);
        } else {
            disableRoleEdit();
        }

        if (canDelete) {
            deleteButton.style.display = "inline-block";
            deleteButton.disabled = false;
            deleteButton.textContent = "Supprimer le Profil";
        }
    }

    /* ==========================
       🔹 Chargement Profil
    ========================== */
    async function loadProfile() {
        const targetId = getUserIdFromUrl();
        const url = targetId ? `/http/Profil/profil.php?id=${targetId}` : `/http/Profil/profil.php`;

        try {
            const profileRes = await fetch(url);
            const profileData = await profileRes.json();

            const authRes = await fetch("/http/Sidebar/get_user_statut.php");
            const auth = await authRes.json();

            const loggedId = String(auth.id);
            const loggedRole = String(auth.status).toLowerCase();

            if (profileData.success) {
                const user = profileData.data;

                fullUsernameHeader.textContent = user.pseudo;
                roleDisplayValue.textContent = formatRoleForDisplay(user.role);
                troupeInput.value = user.troupe || "Non affilié(e)";
                profilePhoto.src = user.photo_profil
                    ? `/http/Compte/Photo_de_profil/${user.photo_profil}`
                    : "/http/Compte/Photo_de_profil/Default.png";

                // ==========================================
                // ⭐️ AJOUT : Remplissage des stats ⭐️
                // ==========================================
                if (user.performance) {
                    const stats = user.performance;
                    
                    // 1. Nombre examens
                    const elExamens = document.getElementById("statExamens");
                    if(elExamens) elExamens.textContent = stats.nb_examens;

                    // 2. Moyenne / 30
                    const elMoyenne = document.getElementById("statMoyenne");
                    if(elMoyenne) elMoyenne.textContent = stats.moyenne_examen + "/30";

                    // 3. Total Questions
                    const elQuestions = document.getElementById("statQuestions");
                    if(elQuestions) elQuestions.textContent = stats.total_questions;

                    // 4. Niveau et Barre
                    const elNiveau = document.getElementById("statNiveau");
                    if(elNiveau) elNiveau.textContent = stats.niveau;

                    const elProgress = document.getElementById("levelProgress");
                    if(elProgress) {
                        setTimeout(() => {
                            elProgress.style.width = stats.progression + "%";
                        }, 200);
                    }
                }

                setupManagerView(loggedRole, targetId, loggedId, user.role.toLowerCase());
            } else {
                fullUsernameHeader.textContent = "Profil introuvable";
                showNotification(profileData.message, false);
            }

        } catch (err) {
            console.error("Erreur critique:", err);
            showNotification("Erreur réseau.", false);
        }
    }

    /* ==========================
       🔹 Actions (Delete / Update)
    ========================== */
    deleteButton.addEventListener("click", async () => {
        if (!confirm("Êtes-vous sûr ? Action irréversible.")) return;
        const targetId = getUserIdFromUrl();
        if (!targetId) return showNotification("ID cible manquant.", false);
        
        deleteButton.disabled = true;
        deleteButton.textContent = "Suppression...";

        try {
            const res = await fetch("/http/Profil/delete_user.php", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `target_id=${targetId}`
            });
            const data = await res.json();

            if (data.success) {
                showNotification("Profil supprimé ! Redirection...", true);
                window.location.href = "/http/Troupe/troupe.html";
            } else {
                showNotification(data.message, false);
                deleteButton.disabled = false;
                deleteButton.textContent = "Supprimer le Profil";
            }
        } catch (error) {
            showNotification("Erreur serveur.", false);
            deleteButton.disabled = false;
        }
    });

    saveRoleButton.addEventListener("click", async () => {
        const targetId = getUserIdFromUrl();
        const newRole = roleSelect.value;
        if (!targetId || !newRole) return showNotification("Info manquante.", false);

        saveRoleButton.disabled = true;
        saveRoleButton.textContent = "Sauvegarde...";

        try {
            const res = await fetch("/http/Profil/update_role.php", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `target_id=${targetId}&new_role=${newRole}`
            });
            const data = await res.json();

            if (data.success) {
                showNotification("Rôle mis à jour !", true);
                roleDisplayValue.textContent = formatRoleForDisplay(newRole);
                disableRoleEdit();
                window.location.href = "/http/Troupe/troupe.html";
            } else {
                showNotification(data.message, false);
                saveRoleButton.disabled = false;
                saveRoleButton.textContent = "Sauvegarder le rôle";
            }
        } catch (error) {
            showNotification("Erreur serveur.", false);
            saveRoleButton.disabled = false;
        }
    });

    loadProfile();
});
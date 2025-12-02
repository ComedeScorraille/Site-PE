// compte.js

document.addEventListener('DOMContentLoaded', function() {
    // === 1. DÉCLARATION DES CONSTANTES DES ÉLÉMENTS ===
    const emailInput = document.getElementById('emailValue');
    const pseudoInput = document.getElementById('pseudoValue');
    const passwordInput = document.getElementById('passwordValue');
    const fullUsernameHeader = document.getElementById('fullUsername');
    const profilePhoto = document.getElementById('profilePhoto');
    const profileUpdateForm = document.getElementById('profileUpdateForm');
    const saveButton = document.getElementById('saveButton'); 
    const notificationToast = document.getElementById('notification-toast');
    
    // Éléments de gestion de l'upload de photo
    const photoFileInput = document.getElementById('photoFile');
    const selectPhotoButton = document.getElementById('selectPhotoButton');
    const fileNameDisplay = document.getElementById('fileNameDisplay');


    // === 2. GESTION DE L'UPLOAD DE FICHIER (Affichage du nom) ===
    
    // Ouvre le sélecteur de fichier au clic du bouton stylisé
    selectPhotoButton.addEventListener('click', () => {
        photoFileInput.click();
    });

    // Affiche le nom du fichier sélectionné
    photoFileInput.addEventListener('change', () => {
        if (photoFileInput.files.length > 0) {
            fileNameDisplay.textContent = photoFileInput.files[0].name;
        } else {
            fileNameDisplay.textContent = 'Aucun fichier sélectionné.';
        }
    });


    // === 3. CHARGEMENT DES DONNÉES DE L'UTILISATEUR ===

    async function loadUserData() {
        try {
            const response = await fetch('/http/Compte/compte.php'); 
            const data = await response.json();
            
            if (data.success && data.data) {
                const user = data.data;
                
                // Remplissage des champs
                emailInput.value = user.email;
                pseudoInput.value = user.pseudo;
                
                // NOUVEAU : Affichage du Pseudo (Statut)
                let statusDisplay = user.statut ? ` (${user.statut})` : '';
                fullUsernameHeader.textContent = user.pseudo + statusDisplay; 

                // Affichage de la photo de profil (si présente)
                if (user.photo_profil) {
                    profilePhoto.src = `/http/Compte/Photo_de_profil/${user.photo_profil}`; 
                } else {
                    profilePhoto.src = "/http/Compte/Photo_de_profil/Default.png"; 
                }
            } else {
                console.error("Erreur lors de la récupération des données:", data.message);
            }
        } catch (error) {
            console.error('Erreur réseau lors du chargement des données:', error);
        }
    }
    
    
    // === 4. AFFICHAGE DE LA NOTIFICATION TOAST ===
    function showNotification(text) {
        // Détermine la couleur de fond en fonction du succès ou de l'échec
        const isSuccess = text.includes('✅');
        notificationToast.style.backgroundColor = isSuccess ? '#4CAF50' : '#f44336';
        
        notificationToast.textContent = text;
        notificationToast.classList.add('show');
        
        // Masquer après 3 secondes
        setTimeout(() => {
            notificationToast.classList.remove('show');
        }, 3000); 
    }


    // === 5. GESTION DE LA SOUMISSION DU FORMULAIRE ===
    profileUpdateForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        saveButton.textContent = 'Enregistrement...';
        saveButton.disabled = true;

        // FormData gère les données textuelles ET le fichier uploadé grâce à enctype="multipart/form-data" dans l'HTML
        const formData = new FormData(profileUpdateForm);
        
        // Si le champ mot de passe est vide, on le supprime du FormData pour que PHP l'ignore
        if (passwordInput.value === '') {
            formData.delete('password');
        }

        try {
            const response = await fetch('/http/Compte/update_profile.php', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.success) {
                showNotification('Compte mis à jour ! ✅');
                
                // Réinitialisation après succès
                loadUserData(); 
                passwordInput.value = ''; 
                photoFileInput.value = ''; // Vide le champ de fichier après l'upload
                fileNameDisplay.textContent = 'Aucun fichier sélectionné.';

            } else {
                console.error("Échec de la mise à jour:", data.message);
                showNotification(`Erreur: ${data.message} ❌`);
            }

        } catch (error) {
            console.error('Erreur de connexion au serveur:', error);
            showNotification('Erreur de connexion au serveur. ❌');
        } finally {
            saveButton.textContent = 'Enregistrer';
            saveButton.disabled = false;
        }
    });

    // === 6. APPEL INITIAL ===
    loadUserData();
});
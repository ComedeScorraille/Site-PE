document.addEventListener('DOMContentLoaded', async () => {

    // --- DOM ELEMENTS ---
    const notificationToast = document.getElementById('notification-toast');
    const themeSelector = document.getElementById('themeSelector');
    const adminControls = document.getElementById('adminControls');
    
    // Inputs de configuration
    const questionCountInput = document.getElementById('questionCount');
    const examTimerSelect = document.getElementById('examTimer');

    // Boutons d'action
    const startCustomQuizBtn = document.getElementById('startCustomQuiz');
    const startMockExamBtn = document.getElementById('startMockExam');
    
    // Live & Admin
    const joinSessionBtn = document.getElementById('joinSessionBtn');
    const editQuestionsBtn = document.getElementById('editQuestionsBtn');
    const launchLiveSessionBtn = document.getElementById('launchLiveSessionBtn');


    // ===============================================
    // ⭐️ PARTIE 1 : DONNÉES ET UTILITAIRES
    // ===============================================

    /** Simule la récupération du statut utilisateur depuis le serveur (comme dans sidebar.js) */
    async function getUserData() {
        try {
            const response = await fetch('/http/Sidebar/get_user_statut.php'); 
            const data = await response.json();
            return { status: data.status ? data.status.toLowerCase() : 'scout', troupe: data.troupe || '' }; 
        } catch (error) {
            return { status: 'scout', troupe: '' }; 
        }
    }
    
    function showNotification(message, type = 'success') {
        if(!notificationToast) return;
        
        notificationToast.className = 'notification-toast';
        notificationToast.textContent = message;
        
        void notificationToast.offsetWidth; 
        
        notificationToast.classList.add(type === 'error' ? 'toast-error' : 'toast-success');
        notificationToast.classList.add('show');

        setTimeout(() => {
            notificationToast.classList.remove('show');
        }, 3000);
    }
    
    /** Gère la visibilité des contrôles Admin (Edition, Lancement Live) */
    function initializeAdminControls(userStatus) {
        const allowedStatuses = ['chef', 'ct', 'admin'];

        if (adminControls) {
            if (!allowedStatuses.includes(userStatus)) {
                adminControls.style.display = 'none';
            } else {
                adminControls.style.display = 'flex';
            }
        }
    }

    /** Liste des thèmes pour le sélecteur (doit correspondre à la BDD) */
    const themesData = [
        { id: 'Balisage', nom: 'Balisage' }, 
        { id: 'Règles de Barre et de Route', nom: 'Règles de Barre' }, 
        { id: 'Feux et Marques des Navires', nom: 'Feux & Marques' },
        { id: 'Signaux Sonores et Lumineux', nom: 'Signaux Sonores' },
        { id: 'Météo', nom: 'Météo' },
        { id: 'VHF et Communication', nom: 'VHF' },
        { id: 'Réglementations Scouts', nom: 'Réglementation' }
    ];


    // ===============================================
    // ⭐️ PARTIE 2 : INITIALISATION DE LA PAGE ⭐️
    // ===============================================
    
    // 1. Récupérer le statut utilisateur
    const userData = await getUserData();
    const userStatus = userData.status;
    
    // 2. Mettre à jour l'affichage des contrôles Admin
    initializeAdminControls(userStatus);
    
    // 3. Initialisation des thèmes dans le sélecteur
    if (themeSelector) {
        themesData.forEach(theme => {
            const checkbox = document.createElement('div');
            checkbox.className = 'theme-checkbox';
            checkbox.textContent = theme.nom;
            checkbox.dataset.id = theme.id;
            
            checkbox.addEventListener('click', () => {
                checkbox.classList.toggle('active');
            });
            
            themeSelector.appendChild(checkbox);
        });
    }

    // 4. Définir le nombre de questions par défaut (30)
    if (questionCountInput) {
        questionCountInput.value = 30;
    }


    // ===============================================
    // ⭐️ PARTIE 3 : ÉVÉNEMENTS (ENTRAÎNEMENT & LIVE) ⭐️
    // ===============================================

    if (startCustomQuizBtn) {
        startCustomQuizBtn.addEventListener('click', () => {
            const activeThemes = document.querySelectorAll('.theme-checkbox.active');
            if (activeThemes.length === 0) {
                showNotification("Sélectionne au moins un thème ! ⚠️", 'error');
                return;
            }
            
            // Validation du nombre de questions (10 à 30)
            let count = parseInt(questionCountInput.value);
            if (isNaN(count) || count < 10) count = 10;
            if (count > 30) count = 30;
            questionCountInput.value = count; // Mise à jour de l'input au cas où il y aurait une erreur de saisie

            const themeIds = Array.from(activeThemes).map(el => el.dataset.id);
            
            window.location.href = `/http/QCM/Entrainement/entrainement.html?mode=training&count=${count}&themes=${themeIds.join(',')}`;
            
            // Exemple de redirection (à implémenter sur votre page quiz)
            // window.location.href = `play_quiz.html?mode=training&count=${count}&themes=${themeIds.join(',')}`;
        });
    }

    if (startMockExamBtn) {
        startMockExamBtn.addEventListener('click', () => {
            // 1. Récupérer la valeur du temps (60, 30, 20 ou 10)
            const timePerQuestion = examTimerSelect.value;
            
            // 2. Afficher une notification rapide
            showNotification(`Lancement de l'examen... Bonne chance ! 🍀`);
            
            // 3. Redirection vers la page d'examen avec le paramètre de temps
            // On ajoute un petit délai (300ms) pour que l'animation du bouton/notif ait le temps de se faire
            setTimeout(() => {
                window.location.href = `/http/QCM/Examen/examen.html?time=${timePerQuestion}`;
            }, 300);
        });
    }

    if (joinSessionBtn) {
        joinSessionBtn.addEventListener('click', () => {
             const code = document.getElementById('livePinInput').value.trim();
             
             // Si l'utilisateur a entré un code, on l'envoie dans l'URL
             if(code.length > 0) {
                 window.location.href = `/http/QCM/Live/live.html?mode=player&pin=${code}`;
             } else {
                 // Sinon on va juste sur la page de connexion
                 window.location.href = `/http/QCM/Live/live.html?mode=player`;
             }
        });
    }

    if (editQuestionsBtn) {
        editQuestionsBtn.addEventListener('click', () => {
            // Redirection vers la page de gestion des questions
            window.location.href = '/http/QCM/Questions/questions.html';
        });
    }
    
    if (launchLiveSessionBtn) {
        launchLiveSessionBtn.addEventListener('click', () => {
            // Redirection vers le mode Admin du Live
            window.location.href = '/http/QCM/Live/live.html?mode=admin';
        });
    }

});
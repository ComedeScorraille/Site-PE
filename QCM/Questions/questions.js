document.addEventListener('DOMContentLoaded', () => {

    // --- DOM ELEMENTS ---
    const notificationToast = document.getElementById('notification-toast');
    const questionsList = document.getElementById('questionsList');
    const themeFilter = document.getElementById('themeFilter');
    const searchInput = document.getElementById('searchQuestion');

    // Modale AJOUT
    const openAddBtn = document.getElementById('openAddModalBtn');
    const addModal = document.getElementById('addQuestionModal');
    const closeAddBtn = document.getElementById('closeAddBtn');
    const cancelAddBtn = document.getElementById('cancelAddBtn');
    const addForm = document.getElementById('addQuestionForm');

    // Modale EDITION
    const editModal = document.getElementById('questionModal');
    const closeEditBtn = document.getElementById('closeModalBtn');
    const editForm = document.getElementById('editQuestionForm');

    // Variable Globale
    let allQuestionsData = [];

    // --- UTILS ---
    function showNotification(message, type = 'success') {
        if(!notificationToast) return;
        notificationToast.textContent = message;
        notificationToast.className = `notification-toast toast-${type} show`;
        setTimeout(() => { notificationToast.classList.remove('show'); }, 3000);
    }

    function closeModal(modal) {
        if(modal) modal.classList.remove('active');
    }

    // --- EVENTS MODALES ---
    if (openAddBtn) openAddBtn.addEventListener('click', () => addModal.classList.add('active'));
    if (closeAddBtn) closeAddBtn.addEventListener('click', () => closeModal(addModal));
    if (cancelAddBtn) cancelAddBtn.addEventListener('click', () => { closeModal(addModal); addForm.reset(); });
    if (closeEditBtn) closeEditBtn.addEventListener('click', () => closeModal(editModal));

    window.addEventListener('click', (e) => {
        if (e.target === addModal) closeModal(addModal);
        if (e.target === editModal) closeModal(editModal);
    });

    // ============================================================
    // ⭐️ CHARGEMENT & RENDER
    // ============================================================
    async function loadQuestions() {
        questionsList.innerHTML = '<p style="text-align:center; color:#999; padding:30px;">Chargement...</p>';
        try {
            const response = await fetch('/http/QCM/Questions/get_questions.php');
            const data = await response.json();
            if (data.success) {
                allQuestionsData = data.questions; 
                renderQuestions(allQuestionsData);
            } else {
                questionsList.innerHTML = `<p style="color:red; text-align:center;">Erreur: ${data.message}</p>`;
            }
        } catch (error) {
            questionsList.innerHTML = '<p style="color:red; text-align:center;">Erreur connexion.</p>';
        }
    }

    function renderQuestions(questions) {
        questionsList.innerHTML = ''; 
        if (!questions || questions.length === 0) {
            questionsList.innerHTML = '<p style="text-align:center; color:#999; padding:30px;">Aucune question.</p>';
            return;
        }

        questions.forEach(q => {
            const div = document.createElement('div');
            div.className = 'question-item';
            div.dataset.theme = q.theme;

            const answersMap = [
                { key: 'reponse_a', label: 'A' }, { key: 'reponse_b', label: 'B' },
                { key: 'reponse_c', label: 'C' }, { key: 'reponse_d', label: 'D' }
            ];
            
            let optionsHTML = '<div class="q-options-list">';
            answersMap.forEach(item => {
                const answerText = q[item.key];
                if (answerText && answerText.trim() !== "") {
                    const isCorrect = (answerText.trim() === q.bonne_reponse.trim());
                    const letterClass = isCorrect ? 'q-letter correct' : 'q-letter';
                    optionsHTML += `<div class="q-option-row"><span class="${letterClass}">${item.label}</span><span class="q-text-val">${answerText}</span></div>`;
                }
            });
            optionsHTML += '</div>';

            let imageHTML = '';
            if (q.image) {
                imageHTML = `<div class="q-image-box"><img src="/http/QCM/Questions/Images/${q.image}?t=${new Date().getTime()}" class="q-image-render" loading="lazy"></div>`;
            }

            div.innerHTML = `
                <div class="q-card-header">
                    <div class="q-header-left"><span class="q-id">#${q.id}</span><span class="q-theme-badge">${q.theme}</span></div>
                    <div class="q-actions">
                        <button class="btn-icon edit" data-id="${q.id}">✏️</button>
                        <button class="btn-icon delete" data-id="${q.id}">🗑️</button>
                    </div>
                </div>
                <div class="q-card-body"><h3 class="q-text">${q.question_texte}</h3><div class="q-bottom-layout">${optionsHTML} ${imageHTML}</div></div>`;
            questionsList.appendChild(div);
        });
    }

    // ============================================================
    // ⭐️ LOGIQUE AJOUT
    // ============================================================
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = addForm.querySelector('.btn-save');
            const txt = btn.textContent; btn.disabled = true; btn.textContent = "...";
            try {
                const response = await fetch('/http/QCM/Questions/add_question.php', { method: 'POST', body: new FormData(addForm) });
                const data = await response.json();
                if (data.success) {
                    showNotification("Ajouté ! ✅");
                    addForm.reset(); closeModal(addModal); await loadQuestions(); 
                } else { showNotification("Erreur: " + data.message, 'error'); }
            } catch (e) { showNotification("Erreur connexion", 'error'); }
            finally { btn.disabled = false; btn.textContent = txt; }
        });
    }

    // ============================================================
    // ⭐️ LOGIQUE ÉDITION (Remplissage intelligent)
    // ============================================================
    window.openEditModal = function(id) {
        const q = allQuestionsData.find(item => item.id == id);
        if (!q) return;

        // Infos de base
        document.getElementById('edit_id').value = q.id;
        document.getElementById('edit_theme').value = q.theme;
        document.getElementById('edit_question').value = q.question_texte;

        // TRI DES RÉPONSES : Trouver la bonne et les mauvaises
        const allReps = [q.reponse_a, q.reponse_b, q.reponse_c, q.reponse_d];
        const bonneRep = q.bonne_reponse.trim();
        let foundCorrect = false;
        const wrongReps = [];

        allReps.forEach(rep => {
            if (rep) {
                if (!foundCorrect && rep.trim() === bonneRep) {
                    document.getElementById('edit_correct').value = rep;
                    foundCorrect = true;
                } else {
                    if(rep.trim() !== "") wrongReps.push(rep);
                }
            }
        });

        // Fallback si pas trouvée
        if (!foundCorrect) document.getElementById('edit_correct').value = bonneRep;

        // Remplir les champs "Faux"
        document.getElementById('edit_wrong_1').value = wrongReps[0] || "";
        document.getElementById('edit_wrong_2').value = wrongReps[1] || "";
        document.getElementById('edit_wrong_3').value = wrongReps[2] || "";

        // Preview Image
        const previewBox = document.getElementById('current_image_preview_box');
        const previewImg = document.getElementById('edit_img_preview');
        if (q.image) {
            previewBox.classList.remove('hidden');
            previewImg.src = `/http/QCM/Questions/Images/${q.image}?t=${new Date().getTime()}`;
        } else {
            previewBox.classList.add('hidden');
            previewImg.src = '';
        }

        editModal.classList.add('active');
    }

    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = editForm.querySelector('.btn-save');
            const txt = btn.textContent; btn.disabled = true; btn.textContent = "...";
            try {
                const response = await fetch('/http/QCM/Questions/update_question.php', { method: 'POST', body: new FormData(editForm) });
                const data = await response.json();
                if (data.success) {
                    showNotification("Modifié ! ✅");
                    closeModal(editModal); await loadQuestions();
                } else { showNotification("Erreur: " + data.message, 'error'); }
            } catch (error) { showNotification("Erreur serveur", 'error'); }
            finally { btn.disabled = false; btn.textContent = txt; }
        });
    }

    // Gestion Clics Liste (Edit/Delete)
    questionsList.addEventListener('click', async (e) => {
        const target = e.target.closest('.btn-icon');
        if (!target) return;
        const id = target.dataset.id;

        if (target.classList.contains('delete')) {
            if (confirm('Supprimer ?')) {
                const fd = new FormData(); fd.append('id', id);
                await fetch('/http/QCM/Questions/delete_question.php', { method: 'POST', body: fd });
                loadQuestions(); showNotification('Supprimé !');
            }
        }
        if (target.classList.contains('edit')) openEditModal(id);
    });

    // Filtres
    if(themeFilter) {
        const themes = ["Balisage", "Règles de Barre et de Route", "Feux et Marques des Navires", "Signaux Sonores et Lumineux", "Météo", "VHF et Communication", "Réglementations Scouts"];
        themes.forEach(t => { const o = document.createElement('option'); o.value = t; o.textContent = t; themeFilter.appendChild(o); });
        themeFilter.addEventListener('change', (e) => filterItems(e.target.value, searchInput.value));
    }
    if(searchInput) searchInput.addEventListener('input', (e) => filterItems(themeFilter.value, e.target.value));

    function filterItems(theme, term) {
        const items = document.querySelectorAll('.question-item'); term = term.toLowerCase();
        items.forEach(i => {
            const match = (theme === 'all' || i.dataset.theme === theme) && i.querySelector('.q-text').textContent.toLowerCase().includes(term);
            i.style.display = match ? 'block' : 'none';
        });
    }

    loadQuestions();
});
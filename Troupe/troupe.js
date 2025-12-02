// troupe.js

document.addEventListener('DOMContentLoaded', function() {
    
    // --- Éléments Formulaire ---
    const createAccountForm = document.getElementById('createAccountForm');
    const createButton = document.getElementById('createButton');
    const notificationToast = document.getElementById('notification-toast');
    const newStatusSelect = document.getElementById('newStatusValue');
    
    // Éléments Troupe
    const newTroupeInput = document.getElementById('newTroupeValue'); 
    const troupeSelect = document.getElementById('troupeSelect');
    const troupeSelectContainer = document.getElementById('troupeSelectContainer');
    const troupeInputContainer = document.getElementById('troupeInputContainer');
    const backToSelectBtn = document.getElementById('backToSelectBtn');

    // --- Éléments Affichage ---
    const troupeNameDisplay = document.getElementById('troupe-name');
    const dashboardContainer = document.querySelector('.troop-dashboard');
    const chefsListStandard = document.getElementById('chefs-list');
    const scoutsListStandard = document.getElementById('scouts-list');
    
    const chefStatuses = ['chef', 'ct', 'admin']; 

    // ... (Fonctions Utilitaires handleMemberClick, createMemberCard, showNotification inchangées) ...
    // Je ne les répète pas pour abréger, garde ton code existant ici
    function handleMemberClick(userId) { window.location.href = `/http/Profil/profil.html?id=${userId}`; }
    
    function createMemberCard(member) {
        // ... (Code existant inchangé) ...
        const defaultAvatar = '/http/Compte/Photo_de_profil/Default.png';
        const photoUrl = member.photo_profil ? `/http/Compte/Photo_de_profil/${member.photo_profil}` : defaultAvatar;
        const avatarInitial = member.pseudo ? member.pseudo[0].toUpperCase() : 'U';
        function formatStatut(statut) {
            switch (statut.toLowerCase()) {
                case 'ct': return 'Chef de Troupe'; case 'chef': return 'Chef'; case 'admin': return 'Admin'; case 'scout': return 'Scout'; default: return statut;
            }
        }
        const card = document.createElement('div');
        card.className = 'member-card';
        card.setAttribute('data-user-id', member.id); 
        let borderClass = '';
        const s = member.statut.toLowerCase();
        if (s === 'admin' || s === 'ct' || s === 'chef') borderClass = 'border-left: 5px solid #dc3545;'; 
        else borderClass = 'border-left: 5px solid #28a745;'; 
        card.setAttribute('style', borderClass);
        card.innerHTML = `<div class="member-avatar" style="background-image: url(${photoUrl});">${!member.photo_profil ? avatarInitial : ''}</div><div class="member-info"><strong>${member.pseudo}</strong><small>${formatStatut(member.statut)}</small></div>`;
        card.addEventListener('click', () => handleMemberClick(card.getAttribute('data-user-id')));
        return card;
    }
    
    function showNotification(text, isSuccess = true) {
        const typeClass = isSuccess ? 'toast-success' : 'toast-error';
        notificationToast.className = `notification-toast ${typeClass} show`;
        notificationToast.innerHTML = `<span class="toast-icon">${isSuccess ? '✅' : '❌'}</span> ${text}`;
        setTimeout(() => notificationToast.classList.remove('show'), 3000); 
    }

    // ... (Fonctions populateTroupeSelect, setupTroupeDropdown, getUserData inchangées) ...
    function populateTroupeSelect(troopsData) {
        if (!troupeSelect) return;
        troupeSelect.innerHTML = ''; 
        const defaultOpt = document.createElement('option'); defaultOpt.value = ""; defaultOpt.textContent = "-- Choisir une troupe --"; defaultOpt.disabled = true; defaultOpt.selected = true; troupeSelect.appendChild(defaultOpt);
        Object.keys(troopsData).forEach(name => {
            if(name && name !== 'Sans Troupe') { const option = document.createElement('option'); option.value = name; option.textContent = name; troupeSelect.appendChild(option); }
        });
        const createOpt = document.createElement('option'); createOpt.value = "__NEW__"; createOpt.textContent = "➕ Créer une nouvelle troupe..."; createOpt.style.fontWeight = "bold"; createOpt.style.color = "#007bff"; troupeSelect.appendChild(createOpt);
    }

    function setupTroupeDropdown() {
        if(!troupeSelect || !newTroupeInput) return;
        troupeSelect.addEventListener('change', function() {
            if (this.value === '__NEW__') {
                troupeSelectContainer.style.display = 'none'; troupeInputContainer.style.display = 'block'; backToSelectBtn.style.display = 'block';
                newTroupeInput.value = ''; newTroupeInput.placeholder = "Nom de la nouvelle troupe"; newTroupeInput.focus();
            } else { newTroupeInput.value = this.value; }
        });
        backToSelectBtn.addEventListener('click', function() {
            troupeInputContainer.style.display = 'none'; troupeSelectContainer.style.display = 'block'; troupeSelect.value = ""; newTroupeInput.value = "";
        });
    }

    async function getUserData() {
        try { const response = await fetch('/http/Sidebar/get_user_statut.php'); const data = await response.json(); return { status: data.status ? data.status.toLowerCase() : 'scout', troupe: data.troupe || '' }; } catch (error) { return { status: 'scout', troupe: '' }; }
    }
    
    // --- FONCTION PRINCIPALE CORRIGÉE ---
    async function loadTroopMembers() {
        if(chefsListStandard) chefsListStandard.innerHTML = '<p class="loading-message">Chargement...</p>';
        if(scoutsListStandard) scoutsListStandard.innerHTML = '<p class="loading-message">Chargement...</p>';
        
        try {
            const response = await fetch('/http/Troupe/get_troupe_members.php'); 
            const data = await response.json();

            if (data.success) {
                if (data.isAdmin && data.troops) {
                    troupeNameDisplay.textContent = "Administration des troupes";
                    dashboardContainer.innerHTML = ''; 
                    populateTroupeSelect(data.troops);

                    const standardContainers = document.querySelectorAll('.role-container');
                    standardContainers.forEach(el => el.style.display = 'none');

                    for (const [troupeName, members] of Object.entries(data.troops)) {
                        const sectionCard = document.createElement('div');
                        sectionCard.className = 'section-card'; 
                        
                        // ✨ CORRECTION JS : SUPPRESSION DE LA MARGE MANUELLE
                        // sectionCard.style.marginBottom = "30px";  <-- ON ENLÈVE ÇA

                        const title = document.createElement('h2');
                        title.className = 'section-title';
                        title.textContent = `${troupeName}`; 
                        
                        const listDiv = document.createElement('div');
                        listDiv.className = 'members-list';

                        members.forEach(member => {
                            const card = createMemberCard(member);
                            listDiv.appendChild(card);
                        });

                        sectionCard.appendChild(title);
                        sectionCard.appendChild(listDiv);
                        dashboardContainer.appendChild(sectionCard);
                    }

                } else if (data.members) {
                    const standardContainers = document.querySelectorAll('.role-container');
                    standardContainers.forEach(el => el.style.display = 'block');

                    if(chefsListStandard && scoutsListStandard) {
                        chefsListStandard.innerHTML = ''; scoutsListStandard.innerHTML = '';
                        let chefCount = 0, scoutCount = 0;
                        data.members.forEach(member => {
                            const card = createMemberCard(member);
                            if (['chef', 'ct', 'admin'].includes(member.statut.toLowerCase())) { chefsListStandard.appendChild(card); chefCount++; } 
                            else { scoutsListStandard.appendChild(card); scoutCount++; }
                        });
                        if (chefCount === 0) chefsListStandard.innerHTML = '<p class="loading-message" style="color:#d9534f;">Aucun chef.</p>';
                        if (scoutCount === 0) scoutsListStandard.innerHTML = '<p class="loading-message" style="color:#d9534f;">Aucun scout.</p>';
                    }
                }
            } else { if(chefsListStandard) chefsListStandard.innerHTML = `<p class="loading-message" style="color:#d9534f;">Erreur: ${data.message}</p>`; }
        } catch (error) {
            console.error('Erreur réseau:', error);
            if(chefsListStandard) chefsListStandard.innerHTML = '<p class="loading-message" style="color:#d9534f;">Erreur réseau.</p>';
        }
    }

    // ... (Reste du code Formulaire & Init inchangé) ...
    if (createAccountForm) {
        createAccountForm.addEventListener('submit', async function(e) {
            e.preventDefault(); createButton.textContent = 'Création...'; createButton.disabled = true;
            const formData = new FormData(createAccountForm);
            try {
                const response = await fetch('/http/Troupe/create_account.php', { method: 'POST', body: formData });
                const data = await response.json();
                if (data.success) {
                    showNotification(`Compte créé ! ✅`, true); window.scrollTo({ top: 0, behavior: 'auto' }); 
                    createAccountForm.reset();
                    if (troupeSelectContainer.style.display !== 'none') { troupeSelect.value = ""; }
                    const currentUserData = await getUserData(); handleStatusSelect(currentUserData.status); await loadTroopMembers(); 
                } else { showNotification(`Erreur: ${data.message} ❌`, false); }
            } catch (error) { showNotification('Erreur de connexion. ❌', false); } finally { createButton.textContent = 'Créer le compte'; createButton.disabled = false; }
        });
    }

    function handleStatusSelect(userStatus) {
        if (!newStatusSelect) return;
        Array.from(newStatusSelect.options).forEach(opt => opt.style.display = 'block');
        if (userStatus === 'chef') {
            Array.from(newStatusSelect.options).forEach(option => { if (option.value !== 'scout') option.style.display = 'none'; });
            newStatusSelect.value = 'scout';
        } else if (userStatus === 'ct') {
            Array.from(newStatusSelect.options).forEach(option => { const val = option.value.toLowerCase(); if (val === 'ct' || val === 'admin') option.style.display = 'none'; });
            newStatusSelect.value = 'scout';
        }
    }

    async function initializePage() {
        const userData = await getUserData(); const userStatus = userData.status; const userTroupe = userData.troupe;
        const createAccountSection = document.getElementById('createAccountSection'); 
        setupTroupeDropdown();
        if (troupeNameDisplay) { troupeNameDisplay.textContent = (userStatus === 'admin') ? 'Administration des troupes' : (userTroupe || 'Ma Troupe'); }
        if (createAccountSection) {
            if (chefStatuses.includes(userStatus)) {
                createAccountSection.style.display = 'block';
                if (userStatus === 'admin') {
                    troupeSelectContainer.style.display = 'block'; troupeInputContainer.style.display = 'none';
                    newTroupeInput.readOnly = false; newTroupeInput.style.backgroundColor = '#fff'; newTroupeInput.style.cursor = 'text';
                } else {
                    troupeSelectContainer.style.display = 'none'; troupeInputContainer.style.display = 'block'; backToSelectBtn.style.display = 'none';
                    if (userTroupe) { newTroupeInput.value = userTroupe; newTroupeInput.readOnly = true; newTroupeInput.style.backgroundColor = '#e9ecef'; newTroupeInput.style.cursor = 'not-allowed'; }
                }
                handleStatusSelect(userStatus);
            } else { createAccountSection.style.display = 'none'; }
        }
        await loadTroopMembers(); 
    }

    initializePage();
});
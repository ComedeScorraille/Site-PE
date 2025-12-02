document.addEventListener('DOMContentLoaded', () => {
    fetchRanking();
});

async function fetchRanking() {
    try {
        const response = await fetch('stat_troupe.php');
        const data = await response.json();

        if (data.success) {
            const titleEl = document.getElementById('troupeNameTitle');
            if(titleEl) titleEl.textContent = `Troupe ${data.troupe_nom}`;
            
            const list = data.ranking;
            const myId = data.my_id;

            if (!list || list.length === 0) {
                document.getElementById('emptyMessage').style.display = 'block';
                return;
            }

            // --- A. GESTION DU PODIUM ---
            document.getElementById('podiumContainer').style.display = 'flex';
            const photoPath = "/http/Compte/Photo_de_profil/";

            // On passe l'objet complet pour gérer le clic
            if (list[0]) updatePodiumItem('1', list[0], photoPath); else hidePodiumItem('1');
            if (list[1]) updatePodiumItem('2', list[1], photoPath); else hidePodiumItem('2');
            if (list[2]) updatePodiumItem('3', list[2], photoPath); else hidePodiumItem('3');

            // --- B. LISTE COMPLÈTE ---
            const rankingListEl = document.getElementById('rankingList');
            rankingListEl.innerHTML = ''; 

            for (let i = 0; i < list.length; i++) {
                const user = list[i];
                const rank = i + 1;
                const isMeClass = (user.id == myId) ? 'is-me' : '';

                let medalIcon = '';
                let rowStyleClass = '';

                if (rank === 1) { medalIcon = '🥇'; rowStyleClass = 'rank-gold'; }
                else if (rank === 2) { medalIcon = '🥈'; rowStyleClass = 'rank-silver'; }
                else if (rank === 3) { medalIcon = '🥉'; rowStyleClass = 'rank-bronze'; }

                // 🔗 LIEN VERS LE PROFIL (chemin corrigé pour correspondre à ton HTML)
                const targetUrl = `/http/Profil/profil.html?id=${user.id}`;

                const html = `
                    <div class="ranking-item ${isMeClass} ${rowStyleClass}" 
                         onclick="window.location.href='${targetUrl}'"
                         role="button"
                         title="Voir le profil de ${user.pseudo}">
                         
                        <div class="rank-number">
                            ${rank} ${medalIcon}
                        </div>
                        
                        <img src="${photoPath}${user.photo_profil}" 
                             alt="Avatar" 
                             class="rank-avatar" 
                             onerror="this.src='${photoPath}Default.png'">
                        
                        <div class="rank-info">
                            <span class="rank-pseudo">
                                ${user.pseudo} 
                                ${user.id == myId ? ' <span style="font-size:0.8em; color:var(--accent-blue); font-weight:bold;">(Moi)</span>' : ''}
                            </span>
                            <span class="rank-exams">${user.nb_examens} examen(s) passé(s)</span>
                        </div>
                        
                        <div class="rank-score">${user.moyenne_generale}/30</div>
                    </div>
                `;
                
                rankingListEl.insertAdjacentHTML('beforeend', html);
            }

        } else {
            console.error("Erreur PHP:", data.message);
            const titleEl = document.getElementById('troupeNameTitle');
            if(titleEl) titleEl.textContent = "Erreur : " + (data.message || "Problème de chargement");
        }

    } catch (e) {
        console.error("Erreur JS:", e);
    }
}

// Fonction utilitaire pour le podium
function updatePodiumItem(posId, user, basePath) {
    const el = document.getElementById(`podium-${posId}`);
    if(!el) return;
    
    el.style.visibility = 'visible'; 
    el.querySelector('.podium-name').textContent = user.pseudo;
    el.querySelector('.podium-score').textContent = `${user.moyenne_generale}/30`;
    
    const img = el.querySelector('.podium-avatar');
    img.src = basePath + user.photo_profil;
    img.onerror = function() { this.src = basePath + 'Default.png'; };

    // 🔗 RENDRE LE PODIUM CLIQUABLE
    el.onclick = function() {
        window.location.href = `/http/Profil/profil.html?id=${user.id}`;
    };
}

function hidePodiumItem(posId) {
    const el = document.getElementById(`podium-${posId}`);
    if(el) el.style.visibility = 'hidden'; 
}
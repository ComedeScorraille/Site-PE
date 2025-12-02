document.addEventListener('DOMContentLoaded', () => {
    updateHomeStats();
});

async function updateHomeStats() {
    // --- Elements DOM pour Mes Stats ---
    const contentContainer = document.getElementById('stats-content-data');
    const emptyContainer = document.getElementById('stats-content-empty');
    const scoreValue = document.getElementById('stat-qcm-value');
    const statsCard = document.getElementById('statsCard');

    // --- Elements DOM pour La Troupe ---
    const troupeTitle = document.getElementById('troupeTitle');
    const rankDisplay = document.getElementById('troupe-rank-display');
    const leaderDisplay = document.getElementById('troupe-leader-display');

    try {
        const response = await fetch('get_home_stats.php');
        const data = await response.json();

        if (data.success) {
            
            // ================================
            // 1. GESTION DES STATS PERSO
            // ================================
            const perso = data.personal;

            if (perso.has_data) {
                if(contentContainer) contentContainer.style.display = 'block';
                if(emptyContainer) emptyContainer.style.display = 'none';
                if(scoreValue) scoreValue.textContent = `${perso.moyenne}/30`;
                
                // Active le clic vers la page de détails perso
                if (statsCard) {
                    statsCard.classList.add('clickable-card');
                    statsCard.onclick = function() {
                        window.location.href = '/http/Accueil/Statistiques/stat.html';
                    };
                }
            } else {
                if(contentContainer) contentContainer.style.display = 'none';
                if(emptyContainer) emptyContainer.style.display = 'flex';
                
                // Désactive le clic global, laisse le bouton "Lancer QCM" actif
                if (statsCard) {
                    statsCard.classList.remove('clickable-card');
                    statsCard.onclick = null;
                    statsCard.style.cursor = 'default';
                }
            }

            // ================================
            // 2. GESTION DES STATS TROUPE
            // ================================
            const tr = data.troupe;

            if (tr.has_troupe) {
                // Met à jour le titre : "Troupe Europe"
                if(troupeTitle) troupeTitle.textContent = `Troupe ${tr.nom}`;
                
                // Affiche le rang : ex "3 / 12" ou "1er / 12"
                if(rankDisplay) {
                    let rankText = tr.mon_rang;
                    if (rankText === 1) rankText = "1er";
                    else if (rankText !== '--') rankText += "ème";
                    
                    rankDisplay.textContent = `${rankText} / ${tr.total_membres}`;
                }

                // Affiche le leader
                if(leaderDisplay) leaderDisplay.textContent = tr.leader;

            } else {
                if(troupeTitle) troupeTitle.textContent = "Aucune Troupe";
                if(rankDisplay) rankDisplay.textContent = "--";
                if(leaderDisplay) leaderDisplay.textContent = "--";
            }

        }

    } catch (error) {
        console.error("Erreur stats accueil:", error);
    }
}
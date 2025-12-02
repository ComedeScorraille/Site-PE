document.addEventListener('DOMContentLoaded', () => {

    const state = {
        role: 'player', sessionId: null, playerId: null, pollingInterval: null,
        status: 'WAITING', currentQIndex: -1, lastQIndexHandled: -2, hasAnswered: false,
        isAutoNextPending: false, localTimeLeft: 30, localTimerInterval: null,
        
        podiumRevealInterval: null, // Stocke l'intervalle des 4s
        hasVibratedPodium: false
    };

    // VUES
    const views = {
        login: document.getElementById('view-login'),
        lobby: document.getElementById('view-lobby'),
        gameAdmin: document.getElementById('view-game-admin'),
        gamePlayer: document.getElementById('view-game-player'),
        podium: document.getElementById('view-podium'),
        waitResult: document.getElementById('view-wait-result'),
        roundFeedback: document.getElementById('view-round-feedback')
    };

    // ELEMENTS
    const els = {
        inputPin: document.getElementById('input-pin'),
        inputPseudo: document.getElementById('input-pseudo'),
        btnJoin: document.getElementById('btn-join'),
        msgError: document.getElementById('msg-error'),
        lobbyPin: document.getElementById('lobby-pin'),
        lobbyList: document.getElementById('lobby-players-list'),
        adminStartZone: document.getElementById('admin-start-zone'),
        playerCount: document.getElementById('player-count'),
        btnStart: document.getElementById('btn-start-game'),
        
        adminTopBar: document.querySelector('.admin-top-bar'),
        adminTimer: document.getElementById('admin-timer'),
        adminRepCount: document.getElementById('admin-rep-count'),
        adminModeQuestion: document.getElementById('admin-mode-question'),
        adminModeStats: document.getElementById('admin-mode-stats'),
        adminQText: document.getElementById('admin-q-text'),
        adminQImgBox: document.getElementById('admin-q-img-box'),
        adminQImg: document.getElementById('admin-q-img'),
        adminRepA: document.getElementById('admin-rep-a'),
        adminRepB: document.getElementById('admin-rep-b'),
        adminRepC: document.getElementById('admin-rep-c'),
        adminRepD: document.getElementById('admin-rep-d'),
        btnNext: document.getElementById('btn-next-question'),

        playerScore: document.getElementById('player-score'),
        playerHeaderPseudo: document.getElementById('player-header-pseudo'),
        playerHeaderAvatar: document.getElementById('player-header-avatar'),
        feedbackTitle: document.getElementById('feedback-title'),
        feedbackPoints: document.getElementById('feedback-points'),
        feedbackIcon: document.getElementById('feedback-icon'),

        podiumAdminView: document.getElementById('podium-admin-view'),
        podiumListContainer: document.getElementById('podium-list-container'),
        podiumPlayerWait: document.getElementById('podium-player-wait'),
        podiumPlayerResult: document.getElementById('podium-player-result'),
        myFinalRank: document.getElementById('my-final-rank'),
        totalPlayersCount: document.getElementById('total-players-count'),
        myFinalScore: document.getElementById('my-final-score'),
        btnCloseSession: document.getElementById('btn-end-session-final')
    };
    
    init();

    function init() {
        const urlParams = new URLSearchParams(window.location.search);
        const pinParam = urlParams.get('pin');
        if (pinParam && els.inputPin) els.inputPin.value = pinParam;

        if (urlParams.get('mode') === 'admin') {
            state.role = 'admin';
            createSession(urlParams.get('themes'), urlParams.get('count'));
        } else {
            state.role = 'player';
            showView('login');
        }
    }

    function showView(viewName) {
        Object.values(views).forEach(el => { if(el) el.classList.add('hidden'); });
        if (views[viewName]) views[viewName].classList.remove('hidden');
    }

    function startPolling() {
        if (state.pollingInterval) clearInterval(state.pollingInterval);
        pollServer();
        state.pollingInterval = setInterval(pollServer, 1500);
        startLocalTimer();
    }

    function startLocalTimer() {
        if (state.localTimerInterval) clearInterval(state.localTimerInterval);
        state.localTimerInterval = setInterval(() => {
            if (state.status === 'RUNNING' && state.localTimeLeft > 0) {
                state.localTimeLeft--;
                if(els.adminTimer) els.adminTimer.textContent = state.localTimeLeft;
            }
        }, 1000);
    }

    async function pollServer() {
        if (!state.sessionId) return;
        try {
            const url = `live.php?action=poll&session_id=${state.sessionId}&player_id=${state.playerId || ''}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error("Erreur réseau");
            const data = await response.json();

            if (data.success) {
                updateGameState(data);
            } else {
               console.warn("Session finie ou introuvable");
               handleSessionEnded();
            }
        } catch (e) { console.log("Connexion..."); }
    }

    function handleSessionEnded() {
        clearInterval(state.pollingInterval);
        const existingOverlay = document.getElementById('session-ended-overlay');
        if(existingOverlay) return;
        const overlay = document.createElement('div');
        overlay.id = 'session-ended-overlay';
        overlay.innerHTML = `<div class="end-icon">🏁</div><h2 class="end-title">C'est fini !</h2><div class="end-message">Le chef de bord a clôturé la session.<br>Merci d'avoir participé !</div><a href="../qcm.html" class="btn-quit">Retour au menu</a>`;
        document.body.appendChild(overlay);
        setTimeout(() => { overlay.classList.add('visible'); }, 10);
    }

    function updateGameState(data) {
        state.status = data.status;
        const serverQIndex = parseInt(data.question_index);

        if (state.status === 'WAITING') {
            showView('lobby');
            updateLobby(data.players, data.pin);
        }
        else if (state.status === 'RUNNING') {
            if (serverQIndex !== state.lastQIndexHandled) {
                state.lastQIndexHandled = serverQIndex;
                state.currentQIndex = serverQIndex;
                state.hasAnswered = false;
                state.isAutoNextPending = false;
                state.localTimeLeft = 30; 
                if(els.adminTimer) els.adminTimer.textContent = 30;
                
                if(state.role === 'player') {
                    showView('gamePlayer');
                    if(views.waitResult) views.waitResult.classList.add('hidden');
                    if(views.roundFeedback) views.roundFeedback.classList.add('hidden');
                    views.roundFeedback.classList.remove('is-correct', 'is-wrong');
                    document.querySelectorAll('.pad-btn').forEach(b => { b.style.opacity = "1"; b.style.transform = "scale(1)"; b.style.pointerEvents = "auto"; });
                } else {
                    showView('gameAdmin');
                    if(els.adminTopBar) els.adminTopBar.classList.remove('hidden');
                    els.adminModeQuestion.classList.remove('hidden'); 
                    els.adminModeStats.classList.add('hidden');       
                    els.adminModeStats.classList.remove('visible-now'); 
                    els.btnNext.classList.add('hidden');
                    els.btnNext.textContent = "Question Suivante ➡️";
                }
                displayQuestion(data.question_data);
            }
            updateRealTimeGame(data);
        }
        else if (state.status === 'FINISHED') {
            showView('podium');
            handlePodiumLogic(data);
        }
    }

    function updateLobby(players, pin) {
        if (els.lobbyPin) els.lobbyPin.textContent = pin;
        if (els.playerCount) els.playerCount.textContent = players.length;
        const currentTags = Array.from(els.lobbyList.children);
        const currentIds = currentTags.map(el => el.dataset.pid);
        players.forEach(p => {
            if (!currentIds.includes(String(p.id))) {
                const tag = document.createElement('div');
                tag.className = 'player-tag'; tag.dataset.pid = p.id;
                let imgUrl = (p.avatar_url && p.avatar_url.startsWith('http')) ? p.avatar_url : (p.avatar_url ? '/http/Compte/Photo_de_profil/'+p.avatar_url : '/http/Images/default_avatar.png');
                tag.innerHTML = `<img src="${imgUrl}" class="player-avatar-img" onerror="this.src='/http/Images/default_avatar.png'"><span class="player-name-txt">${p.pseudo}</span>`;
                els.lobbyList.appendChild(tag);
            }
        });
    }

    function updateRealTimeGame(data) {
        const serverTimeLeft = data.time_left;
        if (state.role === 'admin') {
            if (Math.abs(state.localTimeLeft - serverTimeLeft) > 2) state.localTimeLeft = serverTimeLeft;
            if (serverTimeLeft <= 0) state.localTimeLeft = 0;
            const answersCount = data.players.filter(p => p.last_answer !== null).length;
            els.adminRepCount.textContent = `${answersCount}/${data.players.length}`;

            if (data.round_finished) {
                if (!els.adminModeStats.classList.contains('visible-now')) {
                    els.adminModeStats.classList.add('visible-now');
                    renderAdminStats(data.players);
                    if(els.adminTopBar) els.adminTopBar.classList.add('hidden');
                    els.adminModeQuestion.classList.add('hidden');
                    els.adminModeStats.classList.remove('hidden');
                }
                if (!state.isAutoNextPending) {
                    state.isAutoNextPending = true;
                    els.btnNext.classList.remove('hidden');
                    let countdown = 5; 
                    els.btnNext.textContent = `Suite dans ${countdown}s...`;
                    const nextInt = setInterval(() => {
                        countdown--;
                        if(countdown > 0) els.btnNext.textContent = `Suite dans ${countdown}s...`;
                        else {
                            clearInterval(nextInt);
                            els.btnNext.textContent = "Chargement...";
                            triggerNextQuestion();
                        }
                    }, 1000);
                }
            }
        }
        if (state.role === 'player') {
            const me = data.players.find(p => p.id == state.playerId);
            if (me) {
                els.playerScore.textContent = me.score;
                if(els.playerHeaderPseudo) els.playerHeaderPseudo.textContent = me.pseudo;
                if (data.round_finished && state.hasAnswered) {
                    if(views.waitResult) views.waitResult.classList.add('hidden');
                    const fbView = views.roundFeedback;
                    if(fbView && fbView.classList.contains('hidden')) {
                        fbView.classList.remove('hidden');
                        fbView.classList.remove('is-correct', 'is-wrong');
                        if (data.last_answer_is_correct) {
                            fbView.classList.add('is-correct');
                            els.feedbackTitle.textContent = "EXCELLENT !"; 
                            els.feedbackIcon.textContent = "🎉"; 
                            const pointsGained = me.last_score_gained || 0;
                            els.feedbackPoints.textContent = "+ " + pointsGained + " pts";
                            if(navigator.vibrate) navigator.vibrate([100,50,100]);
                        } else {
                            fbView.classList.add('is-wrong');
                            els.feedbackTitle.textContent = "OUPS..."; 
                            els.feedbackIcon.textContent = "💔"; 
                            els.feedbackPoints.textContent = "0 pts";
                            if(navigator.vibrate) navigator.vibrate(300);
                        }
                    }
                }
            }
        }
    }

    // --- LOGIQUE PODIUM FINALE ---

    function handlePodiumLogic(data) {
        const players = data.players;
        const revealRank = data.podium_reveal_rank; 
        
        // --- ADMIN ---
        if (state.role === 'admin') {
            if(els.podiumAdminView) els.podiumAdminView.classList.remove('hidden');
            if(els.podiumPlayerWait) els.podiumPlayerWait.classList.add('hidden');
            if(els.podiumPlayerResult) els.podiumPlayerResult.classList.add('hidden');

            // 1. Démarrage du décompte (si le rang est > 1 et qu'il n'y a pas déjà un timer)
            if (revealRank > 1 && !state.podiumRevealInterval) {
                
                // Si on a un ancien timer, on le clean pour repartir proprement
                if (state.podiumRevealInterval) clearInterval(state.podiumRevealInterval);

                state.podiumRevealInterval = setInterval(() => {
                    const fdNext = new FormData(); 
                    fdNext.append('action', 'podium_next_step'); 
                    fdNext.append('session_id', state.sessionId);
                    fetch('live.php', { method: 'POST', body: fdNext });
                }, 4000); // 4 SECONDES
            }
            
            // 2. Arrêt du timer si rang 1 atteint
            if (revealRank <= 1 && state.podiumRevealInterval) {
                clearInterval(state.podiumRevealInterval);
            }

            // 3. RENDER ADMIN
            const container = els.podiumListContainer;
            
            // On vérifie si le nombre de lignes affichées est inférieur au nombre de joueurs déjà révélés
            const playersRevealed = players.length - revealRank + 1;
            
            if (container.children.length !== playersRevealed) {
                // Seulement si le rendu doit changer
                
                container.innerHTML = ''; 

                // On affiche ceux dont rang >= revealRank
                for (let i = players.length - 1; i >= 0; i--) {
                    const p = players[i];
                    const pRank = i + 1; 

                    // Si ce joueur a été révélé 
                    if (pRank >= revealRank) {
                        let imgUrl = (p.avatar_url && p.avatar_url.startsWith('http')) ? p.avatar_url : (p.avatar_url ? '/http/Compte/Photo_de_profil/'+p.avatar_url : '/http/Images/default_avatar.png');
                        
                        // Détermine si c'est la nouvelle ligne pour l'animation
                        const isNew = (pRank === revealRank);
                        const row = document.createElement('div');
                        row.className = `podium-row rank-${pRank} ${isNew ? 'pop-in-new' : ''}`;
                        
                        row.innerHTML = `
                                <div class="rank-num">#${pRank}</div>
                                <img src="${imgUrl}" class="rank-avatar" onerror="this.src='/http/Images/default_avatar.png'">
                                <div class="rank-name">${p.pseudo}</div>
                                <div class="rank-score">
                                    ${p.correct_answers || 0} / ${p.total_questions || 0}
                                    <span style="opacity: 0.6; font-size: 0.8em; display: block;">(${p.score} pts)</span>
                                </div>
                            `;
                        
                        container.prepend(row); // Ajout en haut
                    }
                }
            }
        }
        
        // --- JOUEUR ---
        else {
            if(els.podiumAdminView) els.podiumAdminView.classList.add('hidden');
            const myRank = data.my_rank;
            const me = players.find(p => p.id == state.playerId);

            // Révélation du rang au joueur
            if (myRank >= revealRank && revealRank >= 1) { 
                if(els.podiumPlayerWait) els.podiumPlayerWait.classList.add('hidden');
                if(els.podiumPlayerResult) els.podiumPlayerResult.classList.remove('hidden');
                
                els.myFinalRank.textContent = "#" + myRank;
                els.totalPlayersCount.textContent = players.length;
                els.myFinalScore.textContent = me ? me.score : 0;
                
                if (navigator.vibrate && !state.hasVibratedPodium) {
                    navigator.vibrate([500, 200, 500]); 
                    // state.hasVibratedPodium = true; // Retiré car la variable n'existe plus dans le state
                }
            } else {
                if(els.podiumPlayerWait) els.podiumPlayerWait.classList.remove('hidden');
                if(els.podiumPlayerResult) els.podiumPlayerResult.classList.add('hidden');
            }
        }
    }

    function renderAdminStats(players) {
        const counts = { reponse_a: 0, reponse_b: 0, reponse_c: 0, reponse_d: 0 };
        let total = 0;
        players.forEach(p => { if (p.last_answer && counts.hasOwnProperty(p.last_answer)) { counts[p.last_answer]++; total++; } });
        updateBar('a', counts.reponse_a, total); updateBar('b', counts.reponse_b, total);
        updateBar('c', counts.reponse_c, total); updateBar('d', counts.reponse_d, total);
    }
    function updateBar(key, count, total) {
        const bar = document.getElementById(`bar-${key}`); const txt = document.getElementById(`count-${key}`);
        if(bar && txt) { const percent = total > 0 ? (count / total) * 100 : 0; bar.style.height = `${percent}%`; txt.textContent = count; }
    }

    async function triggerNextQuestion() {
        const formData = new FormData(); formData.append('action', 'next_question'); formData.append('session_id', state.sessionId);
        await fetch('live.php', { method: 'POST', body: formData });
    }
    document.querySelectorAll('.pad-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if (state.hasAnswered) return;
            state.hasAnswered = true;
            const clickedBtn = e.currentTarget; clickedBtn.style.transform = "scale(0.95)"; clickedBtn.style.opacity = "0.9";
            showWaitScreen();
            const val = clickedBtn.dataset.val;
            const formData = new FormData(); formData.append('action', 'submit_answer'); formData.append('session_id', state.sessionId); 
            formData.append('player_id', state.playerId); formData.append('answer_key', val);
            await fetch('live.php', { method: 'POST', body: formData });
        });
    });
    function showWaitScreen() {
        const overlay = views.waitResult; if(!overlay) return;
        overlay.innerHTML = `<div class="spinner"></div><h2 class="wait-title">Réponse envoyée !</h2><p class="wait-subtitle">En attente des autres...</p>`;
        overlay.classList.remove('hidden');
    }
    if (els.btnJoin) {
        els.btnJoin.addEventListener('click', async () => {
            const pin = els.inputPin.value; const pseudo = els.inputPseudo.value;
            const formData = new FormData(); formData.append('action', 'join_session'); formData.append('pin', pin); formData.append('pseudo', pseudo);
            try {
                const res = await fetch('live.php', { method: 'POST', body: formData }); const data = await res.json();
                if (data.success) { state.sessionId = data.session_id; state.playerId = data.player_id; startPolling(); } 
                else { els.msgError.textContent = data.message; }
            } catch (e) { els.msgError.textContent = "Erreur."; }
        });
    }
    async function createSession(themes, count) {
        const formData = new FormData(); formData.append('action', 'create_session'); formData.append('themes', themes || ''); formData.append('count', count || 10);
        const res = await fetch('live.php', { method: 'POST', body: formData }); const data = await res.json();
        if (data.success) {
            state.sessionId = data.session_id; state.role = 'admin';
            showView('lobby'); els.adminStartZone.classList.remove('hidden'); els.lobbyPin.textContent = data.pin;
            startPolling();
        }
    }
    if (els.btnStart) els.btnStart.addEventListener('click', async () => {
        const formData = new FormData(); formData.append('action', 'start_game'); formData.append('session_id', state.sessionId);
        await fetch('live.php', { method: 'POST', body: formData });
    });
    if (els.btnNext) els.btnNext.addEventListener('click', triggerNextQuestion);
    
    if(els.btnCloseSession) {
        els.btnCloseSession.addEventListener('click', () => {
             if(confirm("Voulez-vous vraiment fermer la session ?")) {
                const data = new FormData(); data.append('action', 'end_session'); data.append('session_id', state.sessionId);
                navigator.sendBeacon('live.php', data); window.location.href = '../qcm.html';
             }
        });
    }

    function displayQuestion(q) {
        if (!q || state.role !== 'admin') return;
        els.adminQText.textContent = q.question_texte;
        if (q.image) { els.adminQImgBox.style.display = 'flex'; els.adminQImg.src = `/http/QCM/Questions/Images/${q.image}`; } 
        else { els.adminQImgBox.style.display = 'none'; }
        els.adminRepA.textContent = q.reponse_a; els.adminRepB.textContent = q.reponse_b;
        els.adminRepC.textContent = q.reponse_c; els.adminRepD.textContent = q.reponse_d;
    }
});
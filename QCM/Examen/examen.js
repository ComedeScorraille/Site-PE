document.addEventListener('DOMContentLoaded', () => {
    
    let questions = [];
    let currentQuestionIndex = 0;
    let userAnswers = []; 
    let timerInterval;
    let timePerQuestion = 60; 
    let selectedAnswerText = null;

    const dom = {
        introOverlay: document.getElementById('intro-overlay'),
        timeConfigDisplay: document.getElementById('time-config-display'),
        btnStart: document.getElementById('btn-start-exam'),
        examInterface: document.getElementById('exam-interface'),
        qArea: document.getElementById('question-area'),
        qIndicator: document.getElementById('q-indicator'),
        pBar: document.getElementById('progress-bar'),
        timer: document.getElementById('timer-display'),
        btnVal: document.getElementById('btn-validate'),
        resInterface: document.getElementById('results-interface'),
        resScore: document.getElementById('res-score'),
        resTitle: document.getElementById('res-title'),
        resMsg: document.getElementById('res-msg'),
        resIcon: document.getElementById('res-icon'),
        recap: document.getElementById('recap-list')
    };

    const urlParams = new URLSearchParams(window.location.search);
    const t = parseInt(urlParams.get('time'));
    
    if (!isNaN(t) && t > 0) {
        timePerQuestion = t;
        if(dom.timeConfigDisplay) dom.timeConfigDisplay.textContent = `⏱️ ${t}s / question`;
    } else if (t === 0) {
        timePerQuestion = 9999;
        if(dom.timeConfigDisplay) dom.timeConfigDisplay.textContent = "♾️ Sans limite";
    } else {
        if(dom.timeConfigDisplay) dom.timeConfigDisplay.textContent = "⏱️ 60s / question";
    }

    dom.btnStart.addEventListener('click', async () => {
        dom.btnStart.textContent = "Préparation...";
        dom.btnStart.style.opacity = "0.8";
        dom.btnStart.disabled = true;

        await fetchQuestions();
        
        dom.examInterface.style.display = 'flex';
        loadQuestion(0);

        requestAnimationFrame(() => {
            dom.introOverlay.classList.add('slide-up');
        });
        setTimeout(() => {
            dom.introOverlay.style.display = 'none';
        }, 800);
    });

    async function fetchQuestions() {
        try {
            const req = await fetch('examen.php');
            const data = await req.json();
            if (data.success && data.questions.length > 0) {
                questions = data.questions;
            } else {
                alert("Erreur : Aucune question reçue.");
            }
        } catch (e) {
            console.error(e);
            alert("Erreur serveur.");
        }
    }

    function loadQuestion(index) {
        if (index >= questions.length) {
            finishExam();
            return;
        }

        currentQuestionIndex = index;
        selectedAnswerText = null;
        dom.btnVal.disabled = true;
        dom.btnVal.classList.remove('active');
        dom.btnVal.textContent = "Valider la réponse";

        dom.qIndicator.textContent = `Question ${index + 1} / ${questions.length}`;
        dom.pBar.style.width = `${((index) / questions.length) * 100}%`;

        clearInterval(timerInterval);
        if (timePerQuestion >= 9999) {
            dom.timer.textContent = "∞";
        } else {
            startTimer();
        }

        renderQuestion(questions[index]);
    }

    function renderQuestion(q) {
        let answers = [q.reponse_a, q.reponse_b, q.reponse_c, q.reponse_d];
        answers = answers.filter(a => a && a.trim() !== "").sort(() => Math.random() - 0.5);

        let imgHTML = '';
        if (q.image && q.image.trim() !== "") {
            imgHTML = `<div class="q-img-side"><img src="/http/QCM/Questions/Images/${q.image}" class="q-img"></div>`;
        }

        const btns = answers.map((txt, i) => `
            <div class="ans-btn" data-val="${encodeURIComponent(txt)}">
                <span class="ans-key">${String.fromCharCode(65 + i)}.</span>
                <span>${txt}</span>
            </div>
        `).join('');

        dom.qArea.innerHTML = `
            <div class="q-layout">
                <div class="q-text-side">
                    <h2 class="q-title">${q.question_texte}</h2>
                    <div class="answers-grid">${btns}</div>
                </div>
                ${imgHTML}
            </div>
        `;

        dom.qArea.querySelectorAll('.ans-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                dom.qArea.querySelectorAll('.ans-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                selectedAnswerText = decodeURIComponent(btn.dataset.val);
                dom.btnVal.disabled = false;
                dom.btnVal.classList.add('active');
            });
        });
    }

    function startTimer() {
        let left = timePerQuestion;
        updateTimeUI(left);
        timerInterval = setInterval(() => {
            left--;
            updateTimeUI(left);
            if (left <= 0) {
                clearInterval(timerInterval);
                validate(true);
            }
        }, 1000);
    }

    function updateTimeUI(sec) {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        dom.timer.textContent = `${m}:${s}`;
        if (sec <= 10) dom.timer.classList.add('warning');
        else dom.timer.classList.remove('warning');
    }

    dom.btnVal.addEventListener('click', () => validate(false));

    function validate(forced) {
        clearInterval(timerInterval);
        const q = questions[currentQuestionIndex];
        
        let userTxt = "Non répondu";
        let isGood = false;

        if (selectedAnswerText) {
            userTxt = selectedAnswerText;
            if (userTxt === q.bonne_reponse) {
                isGood = true;
            }
        } else if (forced) {
            userTxt = "Temps écoulé";
        }

        userAnswers.push({
            question_id: q.id, // On récupère l'ID SQL de la question
            qIndex: currentQuestionIndex, // On garde l'index pour l'affichage du récap
            userRep: userTxt,
            status: isGood
        });

        loadQuestion(currentQuestionIndex + 1);
    }

    function finishExam() {
        saveExamToDB();
        dom.examInterface.style.display = 'none';
        dom.resInterface.style.display = 'block';
        
        if (document.fullscreenElement) document.exitFullscreen().catch(e => {});

        const score = userAnswers.filter(a => a.status).length;
        dom.resScore.textContent = `${score} / ${questions.length}`;

        if (score >= 25) {
            dom.resTitle.textContent = "EXCELLENT !"; dom.resTitle.style.color = "#28a745"; dom.resIcon.textContent = "🏆";
            dom.resMsg.textContent = "Validation validée !";
        } else if (score >= 15) {
            dom.resTitle.textContent = "PAS MAL..."; dom.resTitle.style.color = "#ffc107"; dom.resIcon.textContent = "⚓";
            dom.resMsg.textContent = "Encore quelques efforts.";
        } else {
            dom.resTitle.textContent = "INSUFFISANT"; dom.resTitle.style.color = "#dc3545"; dom.resIcon.textContent = "🆘";
            dom.resMsg.textContent = "Il faut relire les cours.";
        }

        let recapHTML = "";
        
        userAnswers.forEach((ans, i) => {
            const q = questions[ans.qIndex];
            
            const options = [
                { text: q.reponse_a }, { text: q.reponse_b }, 
                { text: q.reponse_c }, { text: q.reponse_d }
            ].filter(o => o.text && o.text.trim() !== "");

            let answersHTML = "";
            const letters = ['A.', 'B.', 'C.', 'D.'];

            options.forEach((opt, idx) => {
                let btnClass = "answer-item";
                if (opt.text === q.bonne_reponse) {
                    btnClass += " correct";
                }
                else if (opt.text === ans.userRep && !ans.status) {
                    btnClass += " wrong";
                }

                answersHTML += `
                    <div class="${btnClass}">
                        <span class="answer-letter">${letters[idx]}</span>
                        <span>${opt.text}</span>
                    </div>
                `;
            });

            let imgBlock = "";
            if (q.image && q.image.trim() !== "") {
                imgBlock = `
                <div class="image-column">
                    <img src="/http/QCM/Questions/Images/${q.image}" class="quiz-img-display">
                </div>`;
            }

            recapHTML += `
            <div class="game-layout">
                <div class="question-column">
                    <span class="question-badge">Question ${i + 1}</span>
                    <h2 class="question-text">${q.question_texte}</h2>
                    <div class="answers-list">
                        ${answersHTML}
                    </div>
                </div>
                ${imgBlock}
            </div>
            `;
        });

        dom.recap.innerHTML = recapHTML;
    }

    async function saveExamToDB() {
        const score = userAnswers.filter(a => a.status).length;
        
        // Préparation des données pour la BDD
        // On mappe userAnswers pour correspondre à ce que le PHP attend
        const detailsPayload = userAnswers.map(ans => ({
            question_id: ans.question_id,
            reponse_choisie: ans.userRep,
            est_correct: ans.status
        }));

        const payload = {
            score: score,
            totalQuestions: questions.length,
            timeLimit: timePerQuestion, // Variable globale déjà existante dans ton script
            details: detailsPayload
        };

        try {
            // Adapte le chemin si ton fichier PHP n'est pas au même niveau
            const req = await fetch('save_examen.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const res = await req.json();
            console.log("Sauvegarde Examen :", res);
        } catch (e) {
            console.error("Erreur sauvegarde examen", e);
        }
    }
});
document.addEventListener('DOMContentLoaded', () => {
    
    let questions = [];
    let currentQuestionIndex = 0;
    let score = 0;
    let isAnswered = false; 
    let userHistory = [];

    const dom = {
        progressText: document.getElementById('progressText'),
        progressBar: document.getElementById('progressBar'),
        scoreText: document.getElementById('scoreText'),
        gameArea: document.getElementById('gameArea'),
        scrollContainer: document.getElementById('scrollContainer'),
        mainContent: document.getElementById('mainContent'),
        questionTemplate: document.getElementById('question-template'),
        resultTemplate: document.getElementById('result-template'),
        header: document.querySelector('.quiz-header')
    };

    if(dom.mainContent) {
        dom.mainContent.addEventListener('click', () => {
            if (document.body.classList.contains('sidebar-open') && window.innerWidth <= 768) {
                document.body.classList.remove('sidebar-open');
            }
        });
    }

    async function initGame() {
        const urlParams = new URLSearchParams(window.location.search);
        const count = urlParams.get('count') || 20;
        const themes = urlParams.get('themes') || '';
        

        dom.progressText.textContent = "Chargement...";

        try {
            const response = await fetch(`/http/QCM/Entrainement/entrainement.php?count=${count}&themes=${themes}`);
            const data = await response.json();

            if (data.success && data.questions.length > 0) {
                questions = data.questions;
                currentQuestionIndex = 0;
                score = 0;
                userHistory = [];
                dom.gameArea.textContent = "";

                if(dom.header) dom.header.style.display = 'block';
                
                loadQuestion();
            } else {
                dom.gameArea.innerHTML = "<p style='text-align:center; padding:20px;'>Aucune question trouvée.</p>";
            }
        } catch (error) {
            console.error(error);
            dom.gameArea.innerHTML = "<p style='color:red; text-align:center;'>Erreur serveur.</p>";
        }
    }

    function loadQuestion() {
        isAnswered = false;
        const q = questions[currentQuestionIndex];

        dom.progressText.textContent = `Question ${currentQuestionIndex + 1} / ${questions.length}`;
        dom.scoreText.textContent = `Score: ${score}`;
        dom.progressBar.style.width = `${(currentQuestionIndex / questions.length) * 100}%`;

        const currentCards = dom.gameArea.querySelectorAll('.game-layout');
        currentCards.forEach(card => {
            card.classList.add('history');
            card.querySelectorAll('button').forEach(b => b.disabled = true);
        });

        const clone = dom.questionTemplate.content.cloneNode(true);
        
        const badge = clone.querySelector('.question-badge');
        const title = clone.querySelector('.question-text');
        const imgContainer = clone.querySelector('.image-column');
        const imgTag = clone.querySelector('.quiz-img-display');
        const answersContainer = clone.querySelector('.answers-list');
        const cardDiv = clone.querySelector('.game-layout');

        badge.textContent = `Question ${currentQuestionIndex + 1}`;
        title.textContent = q.question_texte;
        cardDiv.id = `question-${currentQuestionIndex}`;

        if (q.image && q.image.trim() !== "") {
            imgTag.src = `/http/QCM/Questions/Images/${q.image}`;
            imgContainer.style.display = 'flex';
        }

        let answers = [
            { text: q.reponse_a, isCorrect: (q.reponse_a == q.bonne_reponse) },
            { text: q.reponse_b, isCorrect: (q.reponse_b == q.bonne_reponse) },
            { text: q.reponse_c, isCorrect: (q.reponse_c == q.bonne_reponse) },
            { text: q.reponse_d, isCorrect: (q.reponse_d == q.bonne_reponse) }
        ];
        answers = answers.filter(a => a.text && a.text.trim() !== "").sort(() => Math.random() - 0.5);

        const letters = ['A.', 'B.', 'C.', 'D.'];
        let createdButtons = [];

        answers.forEach((ans, index) => {
            const btn = document.createElement('button');
            btn.className = 'answer-item';
            
            const spanLetter = document.createElement('span');
            spanLetter.className = 'answer-letter';
            spanLetter.textContent = letters[index];

            const spanText = document.createElement('span');
            spanText.textContent = ans.text;

            btn.appendChild(spanLetter);
            btn.appendChild(spanText);
            answersContainer.appendChild(btn);
            createdButtons.push(btn);
            btn.addEventListener('click', () => handleAnswer(ans, btn, answers, createdButtons, q));
        });

        dom.gameArea.appendChild(clone);

        if(dom.scrollContainer) {
            setTimeout(() => {
                dom.scrollContainer.scrollTo({
                    top: dom.scrollContainer.scrollHeight,
                    behavior: 'smooth'
                });
            }, 100);
        }
    }

    function handleAnswer(selected, btn, allAnswers, allButtons, questionData) {
        if (isAnswered) return;
        isAnswered = true;
        
        allButtons.forEach(b => b.disabled = true);
        userHistory.push({
                question_id: questionData.id, // L'ID qui vient de ta BDD
                selected_answer: selected.text,
                is_correct: selected.isCorrect
            });
        if (selected.isCorrect) {
            btn.classList.add('correct');
            score++;
            dom.scoreText.textContent = `Score: ${score}`;
        } else {
            btn.classList.add('wrong');
            allAnswers.forEach((a, i) => {
                if (a.isCorrect) allButtons[i].classList.add('correct');
            });
        }

        setTimeout(() => {
            currentQuestionIndex++;
            if (currentQuestionIndex < questions.length) {
                loadQuestion();
            } else {
                endGame();
            }
        }, 1500);
    }

    function endGame() {
        saveHistoryToDB();
        const percentage = Math.round((score / questions.length) * 100);
        let message = "", icon = "";

        if (percentage === 100) { message = "Incroyable ! Un sans faute ! 🌟"; icon = "🏆"; }
        else if (percentage >= 80) { message = "Excellent travail ! Tu maîtrises le sujet. 💪"; icon = "🥇"; }
        else if (percentage >= 50) { message = "Pas mal du tout ! Encore un petit effort. 👍"; icon = "🥈"; }
        else { message = "Ne lâche rien, l'entraînement paie ! 📚"; icon = "💪"; }

        if(dom.header) {
            dom.header.style.display = 'none';
        }

        const clone = dom.resultTemplate.content.cloneNode(true);
        
        clone.querySelector('.result-icon').textContent = icon;
        clone.querySelector('.result-message').textContent = message;
        clone.querySelector('.result-score-display').textContent = `${score} / ${questions.length}`;
        
        const retryBtn = clone.querySelector('.btn-retry');
        retryBtn.onclick = () => location.reload();

        dom.gameArea.insertBefore(clone, dom.gameArea.firstChild);

        if(dom.scrollContainer) {
            dom.scrollContainer.scrollTop = 0; 
        }
    }
    async function saveHistoryToDB() {
    const urlParams = new URLSearchParams(window.location.search);
    const themes = urlParams.get('themes') || '';

    // Préparation des données à envoyer
    const payload = {
        score: score,
        totalQuestions: questions.length,
        themes: themes,
        details: userHistory
    };

    try {
        const response = await fetch('/http/QCM/Entrainement/save_entrainement.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        console.log("Sauvegarde BDD:", result); // Utile pour le debug

    } catch (error) {
        console.error("Erreur lors de la sauvegarde de l'historique:", error);
    }
}

    initGame();
});
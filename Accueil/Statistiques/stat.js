document.addEventListener('DOMContentLoaded', () => {
    
    // --- DOM Elements ---
    const els = {
        nb: document.getElementById('kpi-nb-exams'),
        avg: document.getElementById('kpi-avg-score'),
        totalQ: document.getElementById('kpi-total-questions'),
        // Inputs Filters
        mode: document.getElementById('modeSelect'),
        range: document.getElementById('rangeSelect'),
        type: document.getElementById('typeSelect')
    };

    let lineChartInstance = null;
    let competenceChartInstance = null;
    let currentThemesData = []; 

    // --- START ---
    fetchInitialData(); 

    // --- EVENTS (Ne rechargent QUE les compétences) ---
    els.mode.addEventListener('change', fetchCompetenceOnly);
    els.range.addEventListener('change', fetchCompetenceOnly);

    els.type.addEventListener('change', () => {
        if (currentThemesData.length > 0) {
            updateCompetenceChart(currentThemesData, els.type.value);
        }
    });

    // =========================================================
    // 1. CHARGEMENT INITIAL
    // =========================================================
    async function fetchInitialData() {
        try {
            // Appel par défaut en mode 'mixte'
            const response = await fetch(`stat.php?limit=30&mode=mixte`);
            const data = await response.json();

            if (data.success) {
                updateKPI(data.kpi);
                updateLineChart(data.history); 
                
                currentThemesData = data.themes;
                updateCompetenceChart(data.themes, els.type.value);
            }
        } catch (e) { console.error("Init Error:", e); }
    }

    // =========================================================
    // 2. MISE À JOUR CIBLÉE (Seulement Compétences)
    // =========================================================
    async function fetchCompetenceOnly() {
        const modeVal = els.mode.value;
        const limitVal = els.range.value;

        try {
            if(competenceChartInstance) competenceChartInstance.canvas.style.opacity = 0.5;

            const response = await fetch(`stat.php?limit=${limitVal}&mode=${modeVal}`);
            const data = await response.json();

            if (data.success) {
                currentThemesData = data.themes;
                updateCompetenceChart(data.themes, els.type.value);
            }
            
            if(competenceChartInstance) competenceChartInstance.canvas.style.opacity = 1;

        } catch (e) { console.error("Update Error:", e); }
    }

    // =========================================================
    // 3. FONCTIONS GRAPHIQUES & KPI
    // =========================================================
    
    function updateKPI(kpi) {
        els.nb.textContent = kpi.nb_examens || 0;
        const moy = kpi.moyenne_sur_30 ? parseFloat(kpi.moyenne_sur_30).toFixed(1) : '-';
        els.avg.textContent = `${moy}/30`;
        els.totalQ.textContent = kpi.total_questions_exam || '0';
    }

    function updateLineChart(history) {
        const ctx = document.getElementById('lineChart').getContext('2d');
        if (lineChartInstance) lineChartInstance.destroy();

        const labels = history.map(h => new Date(h.date_passage).toLocaleDateString('fr-FR', {day:'2-digit', month:'2-digit'}));
        const scores = history.map(h => h.note_sur_30);
        const color = '#3b82f6'; // Bleu fixe

        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

        lineChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Note Examen',
                    data: scores,
                    borderColor: color,
                    backgroundColor: gradient,
                    borderWidth: 2,
                    tension: 0.35,
                    
                    // --- POINTS VISIBLES ---
                    pointRadius: 4,             
                    pointHoverRadius: 6,        
                    pointBackgroundColor: '#ffffff', 
                    pointBorderColor: color,    
                    pointBorderWidth: 2,        
                    
                    fill: true
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(30, 41, 59, 0.95)', padding: 12, cornerRadius: 8,
                        titleFont: { size: 13, family: "'Inter', sans-serif" },
                        bodyFont: { size: 12, family: "'Inter', sans-serif" }, displayColors: false,
                        callbacks: { 
                            // MODIFICATION ICI : Math.round() pour supprimer la virgule
                            label: (c) => ` Score : ${Math.round(c.parsed.y)}/30` 
                        }
                    }
                },
                scales: {
                    y: { 
                        beginAtZero: true, max: 30, 
                        grid: { borderDash: [4, 4], color: '#f1f5f9' }, 
                        ticks: { font: {size: 11}, stepSize: 10, color: '#94a3b8' } 
                    },
                    x: { 
                        grid: { display: false }, 
                        ticks: { font: {size: 11}, maxTicksLimit: 8, color: '#94a3b8' } 
                    }
                }
            }
        });
    }

    function updateCompetenceChart(themes, type) {
        const ctx = document.getElementById('competenceChart').getContext('2d');
        if (competenceChartInstance) competenceChartInstance.destroy();

        const labels = themes.map(t => t.theme);
        const dataPoints = themes.map(t => t.score_30);
        const color = '#10b981';

        const isRadar = type === 'radar';
        
        competenceChartInstance = new Chart(ctx, {
            type: type,
            data: {
                labels: labels,
                datasets: [{
                    label: 'Niveau',
                    data: dataPoints,
                    borderColor: color,
                    backgroundColor: isRadar ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.7)',
                    borderWidth: 2,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: color,
                    pointRadius: 4,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(30, 41, 59, 0.95)', padding: 12, cornerRadius: 8,
                        bodyFont: { size: 12, family: "'Inter', sans-serif" }, displayColors: false,
                        callbacks: { label: (c) => ` Niveau : ${parseFloat(c.raw).toFixed(1)}/30` }
                    }
                },
                scales: isRadar ? {
                    r: {
                        min: 0, max: 30,
                        ticks: { stepSize: 10, display: true, font: { size: 9 }, color: '#cbd5e1', backdropColor: 'transparent' },
                        grid: { color: '#e2e8f0' },
                        angleLines: { color: '#e2e8f0' },
                        pointLabels: { font: { size: 10.5, weight: '600' }, color: '#475569' }
                    }
                } : {
                    y: { beginAtZero: true, max: 30, grid: { display: false }, ticks: { font: {size: 11}, stepSize: 10, color: '#94a3b8' } },
                    x: { grid: { display: false }, ticks: { font: {size: 10}, color: '#64748b' } }
                }
            }
        });
    }
});
<?php
session_start();
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Non connecté']);
    exit;
}

$userId = $_SESSION['user_id'];

// Filtres pour le graphique Compétences
// limit = Nombre de QUESTIONS à analyser (ex: 30 dernières questions)
$limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 30; 
$mode = isset($_GET['mode']) ? $_GET['mode'] : 'mixte'; // 'examen', 'entrainement', 'mixte'

try {
    // =================================================================
    // 1. KPI : TOTAL GLOBAL (Examens + Entraînements)
    // =================================================================
    
    // A. Stats Examens
    $stmt = $pdo->prepare("
        SELECT 
            COUNT(*) as nb_examens,
            SUM(total_questions) as total_q_exam,
            AVG((score / total_questions) * 30) as moy_exam
        FROM historique_examen 
        WHERE user_id = ?
    ");
    $stmt->execute([$userId]);
    $examStats = $stmt->fetch(PDO::FETCH_ASSOC);

    // B. Stats Entraînements (Juste pour le total de questions)
    $stmt = $pdo->prepare("SELECT SUM(total_questions) FROM historique_entrainement WHERE user_id = ?");
    $stmt->execute([$userId]);
    $totalQEntrainement = $stmt->fetchColumn() ?: 0;

    // C. Construction du KPI final
    $kpiData = [
        'nb_examens' => $examStats['nb_examens'] ?: 0,
        'moyenne_sur_30' => $examStats['moy_exam'] ?: 0,
        // C'est ici qu'on fait la somme demandée :
        'total_questions_exam' => ($examStats['total_q_exam'] ?: 0) + $totalQEntrainement
    ];


    // =================================================================
    // 2. HISTORIQUE (Courbe) : Reste inchangé (Examens uniquement)
    // =================================================================
    $stmt = $pdo->prepare("
        SELECT date_passage, (score / total_questions * 30) as note_sur_30 
        FROM historique_examen 
        WHERE user_id = ? 
        ORDER BY date_passage ASC
    ");
    $stmt->execute([$userId]);
    $historyData = $stmt->fetchAll(PDO::FETCH_ASSOC);


    // =================================================================
    // 3. COMPÉTENCES : ANALYSE DES X DERNIÈRES QUESTIONS
    // =================================================================

    // Liste officielle pour initialiser les scores à 0
    $themesOfficiels = [
        'Balisage', 'Règles de Barre et de Route', 'Feux & Marques', 
        'Signaux Sonores et Lumineux', 'Météo', 'VHF', 'Réglementation'
    ];
    
    // On prépare le tableau de résultats
    $statsByTheme = [];
    foreach ($themesOfficiels as $t) {
        $statsByTheme[$t] = ['total' => 0, 'correct' => 0];
    }

    // Construction de la grosse requête UNION pour récupérer les questions individuelles
    // On veut : Le Thème, Si c'est juste (1/0), et la Date (pour trier)
    
    $queries = [];
    $params = [];

    // Partie EXAMENS
    if ($mode === 'examen' || $mode === 'mixte') {
        $queries[] = "
            SELECT q.theme, d.est_correct, h.date_passage 
            FROM historique_examen_details d
            JOIN historique_examen h ON d.historique_id = h.id
            JOIN questionqcm q ON d.question_id = q.id
            WHERE h.user_id = ?
        ";
        $params[] = $userId;
    }

    // Partie ENTRAÎNEMENTS
    if ($mode === 'entrainement' || $mode === 'mixte') {
        $queries[] = "
            SELECT q.theme, d.est_correct, h.date_passage 
            FROM historique_entrainement_details d
            JOIN historique_entrainement h ON d.historique_id = h.id
            JOIN questionqcm q ON d.question_id = q.id
            WHERE h.user_id = ?
        ";
        $params[] = $userId;
    }

    // On combine tout, on trie par date DESC, et on coupe à la limite (10, 30...)
    if (!empty($queries)) {
        $sqlGlobal = implode(" UNION ALL ", $queries) . " ORDER BY date_passage DESC LIMIT $limit";
        
        $stmt = $pdo->prepare($sqlGlobal);
        $stmt->execute($params);
        $lastQuestions = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // On dépouille les résultats en PHP (plus simple que de refaire du SQL imbriqué)
        foreach ($lastQuestions as $q) {
            $theme = $q['theme'];
            
            // On vérifie si le thème est connu (gestion des accents/orthographe approximative)
            // Pour faire simple ici, on cherche la correspondance exacte ou on l'ajoute
            $foundKey = null;
            foreach ($themesOfficiels as $off) {
                if (mb_strtolower($theme) === mb_strtolower($off)) {
                    $foundKey = $off;
                    break;
                }
            }

            if ($foundKey) {
                $statsByTheme[$foundKey]['total']++;
                $statsByTheme[$foundKey]['correct'] += $q['est_correct'];
            }
        }
    }

    // Formatage final pour le JSON
    $formattedThemes = [];
    foreach ($themesOfficiels as $t) {
        $data = $statsByTheme[$t];
        $score30 = 0;
        if ($data['total'] > 0) {
            $score30 = ($data['correct'] / $data['total']) * 30;
        }
        $formattedThemes[] = [
            'theme' => $t,
            'score_30' => round($score30, 1),
            'nb_questions_analysees' => $data['total'] // Info utile pour debug
        ];
    }

    echo json_encode([
        'success' => true,
        'kpi' => $kpiData,
        'history' => $historyData,
        'themes' => $formattedThemes
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur : ' . $e->getMessage()]);
}
?>
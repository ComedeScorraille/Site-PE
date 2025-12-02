<?php
session_start();
header('Content-Type: application/json');

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Non connecté']);
    exit;
}

try {
    $userId = $_SESSION['user_id'];

    // --- 1. STATS PERSONNELLES (Moyenne QCM) ---
    $stmt = $pdo->prepare("
        SELECT AVG((score / total_questions) * 30) as moyenne 
        FROM historique_examen 
        WHERE user_id = ?
    ");
    $stmt->execute([$userId]);
    $resPerso = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $hasData = ($resPerso['moyenne'] !== null);
    $myMoyenne = $hasData ? round($resPerso['moyenne'], 1) : 0;


    // --- 2. STATS DE TROUPE (Classement & Info) ---
    // D'abord, on récupère la troupe de l'user
    $stmtTroupe = $pdo->prepare("SELECT troupe FROM users WHERE id = ?");
    $stmtTroupe->execute([$userId]);
    $troupeName = $stmtTroupe->fetchColumn();

    $myRank = '--';
    $totalMembers = 0;
    $leaderName = '--';

    if ($troupeName) {
        // On récupère le classement complet (même logique que stat_troupe.php)
        $sql = "
            SELECT 
                u.id, 
                u.pseudo,
                COALESCE(AVG((h.score / h.total_questions) * 30), 0) as score_moyen
            FROM users u
            LEFT JOIN historique_examen h ON u.id = h.user_id
            WHERE u.troupe = ?
            GROUP BY u.id
            ORDER BY score_moyen DESC, u.pseudo ASC
        ";
        $stmtRank = $pdo->prepare($sql);
        $stmtRank->execute([$troupeName]);
        $ranking = $stmtRank->fetchAll(PDO::FETCH_ASSOC);

        $totalMembers = count($ranking);
        
        // Trouver le rang de l'utilisateur connecté
        foreach ($ranking as $index => $row) {
            if ($row['id'] == $userId) {
                $myRank = $index + 1; // +1 car l'index commence à 0
                break;
            }
        }

        // Trouver le premier (Leader)
        if (!empty($ranking)) {
            $leaderName = $ranking[0]['pseudo'];
        }
    }

    // --- 3. ENVOI DES DONNÉES ---
    echo json_encode([
        'success' => true,
        'personal' => [
            'has_data' => $hasData,
            'moyenne' => $myMoyenne
        ],
        'troupe' => [
            'has_troupe' => !empty($troupeName),
            'nom' => $troupeName ? $troupeName : 'Aucune',
            'mon_rang' => $myRank,
            'total_membres' => $totalMembers,
            'leader' => $leaderName
        ]
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
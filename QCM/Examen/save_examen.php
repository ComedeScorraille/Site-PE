<?php
session_start();
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

// 1. Vérification utilisateur
if (isset($_SESSION['user_id'])) {
    $userId = $_SESSION['user_id'];
} else {
    // $userId = 1; // Décommente pour tester sans être connecté
    echo json_encode(['success' => false, 'message' => 'Utilisateur non connecté']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    echo json_encode(['success' => false, 'message' => 'Données manquantes']);
    exit;
}

try {
    $pdo->beginTransaction();

    // 2. Insertion Résumé Examen
    $stmt = $pdo->prepare("INSERT INTO historique_examen (user_id, score, total_questions, temps_limite) VALUES (?, ?, ?, ?)");
    $stmt->execute([
        $userId, 
        $input['score'], 
        $input['totalQuestions'], 
        $input['timeLimit'] // On enregistre le temps configuré (60s, infini...)
    ]);
    
    $historiqueId = $pdo->lastInsertId();

    // 3. Insertion Détails
    $stmtDetails = $pdo->prepare("INSERT INTO historique_examen_details (historique_id, question_id, reponse_choisie, est_correct) VALUES (?, ?, ?, ?)");

    foreach ($input['details'] as $detail) {
        $stmtDetails->execute([
            $historiqueId,
            $detail['question_id'],
            $detail['reponse_choisie'],
            $detail['est_correct'] ? 1 : 0
        ]);
    }

    $pdo->commit();
    echo json_encode(['success' => true]);

} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['success' => false, 'message' => 'Erreur SQL : ' . $e->getMessage()]);
}
?>
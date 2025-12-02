<?php
session_start();
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

// Vérifier si l'utilisateur est connecté (Adapte selon ta gestion de session)
if (!isset($_SESSION['user_id'])) {
    // Pour le test, si pas de session, on renvoie une erreur ou on met un ID par défaut (à retirer en prod)
    // echo json_encode(['success' => false, 'message' => 'Utilisateur non connecté']);
    // exit;
    $userId = 1; // ID par défaut pour tester si tu n'es pas connecté
} else {
    $userId = $_SESSION['user_id'];
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    echo json_encode(['success' => false, 'message' => 'Aucune donnée reçue']);
    exit;
}

try {
    $pdo->beginTransaction();

    // 1. Insertion dans la table principale (La session)
    $stmt = $pdo->prepare("INSERT INTO historique_entrainement (user_id, score, total_questions, themes_utilises) VALUES (?, ?, ?, ?)");
    $stmt->execute([
        $userId, 
        $input['score'], 
        $input['totalQuestions'], 
        isset($input['themes']) ? $input['themes'] : null
    ]);
    
    $historiqueId = $pdo->lastInsertId();

    // 2. Insertion des détails (Les questions)
    $sqlDetails = "INSERT INTO historique_entrainement_details (historique_id, question_id, reponse_choisie, est_correct) VALUES (?, ?, ?, ?)";
    $stmtDetails = $pdo->prepare($sqlDetails);

    foreach ($input['details'] as $detail) {
        $stmtDetails->execute([
            $historiqueId,
            $detail['question_id'],
            $detail['selected_answer'],
            $detail['is_correct'] ? 1 : 0
        ]);
    }

    $pdo->commit();
    echo json_encode(['success' => true, 'message' => 'Sauvegarde réussie']);

} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['success' => false, 'message' => 'Erreur SQL : ' . $e->getMessage()]);
}
?>
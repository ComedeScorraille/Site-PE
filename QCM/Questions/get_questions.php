<?php
// /http/QCM/Questions/get_questions.php

header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

try {
    // Récupérer toutes les questions (plus récentes en premier)
    $stmt = $pdo->query("SELECT * FROM questionqcm ORDER BY id DESC");
    $questions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['success' => true, 'questions' => $questions]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur BDD: ' . $e->getMessage()]);
}
?>
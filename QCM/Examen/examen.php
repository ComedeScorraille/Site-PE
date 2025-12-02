<?php
header('Content-Type: application/json');
// Adapte le chemin si nécessaire selon ta structure de dossiers
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

try {
    // CONFIGURATION EXAMEN : 30 Questions
    $limit = 30;
    
    // Sélection aléatoire (RAND)
    $sql = "SELECT * FROM questionqcm ORDER BY RAND() LIMIT :limit";
    
    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    
    $questions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // On renvoie les données au format JSON pour le Javascript
    echo json_encode([
        'success' => true, 
        'questions' => $questions
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false, 
        'message' => 'Erreur lors de la récupération des questions : ' . $e->getMessage()
    ]);
}
?>
<?php
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

try {
    $limit = isset($_GET['count']) ? (int)$_GET['count'] : 20;
    $themesParam = isset($_GET['themes']) ? $_GET['themes'] : '';
    
    $sql = "SELECT * FROM questionqcm";
    $params = [];

    if (!empty($themesParam)) {
        $themeList = explode(',', $themesParam);
        $placeholders = implode(',', array_fill(0, count($themeList), '?'));
        $sql .= " WHERE theme IN ($placeholders)";
        $params = $themeList;
    }

    $sql .= " ORDER BY RAND() LIMIT " . $limit; 

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $questions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true, 
        'questions' => $questions,
        'count_found' => count($questions)
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur BDD : ' . $e->getMessage()]);
}
?>
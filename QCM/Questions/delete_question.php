<?php
// /http/QCM/Questions/delete_question.php
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { echo json_encode(['success' => false]); exit; }

try {
    $id = $_POST['id'] ?? null;
    if (!$id) { echo json_encode(['success' => false]); exit; }

    // Récupérer image pour supprimer le fichier
    $stmt = $pdo->prepare("SELECT image FROM questionqcm WHERE id = ?");
    $stmt->execute([$id]);
    $q = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($pdo->prepare("DELETE FROM questionqcm WHERE id = ?")->execute([$id])) {
        if ($q && !empty($q['image'])) {
            $path = $_SERVER['DOCUMENT_ROOT'] . '/http/QCM/Questions/Images/' . $q['image'];
            if (file_exists($path)) unlink($path);
        }
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Erreur SQL']);
    }
} catch (Exception $e) { echo json_encode(['success' => false, 'message' => 'Erreur serveur']); }
?>
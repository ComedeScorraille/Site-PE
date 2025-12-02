<?php
// /http/QCM/Questions/add_question.php
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

function sendResponse($success, $message) { echo json_encode(['success' => $success, 'message' => $message]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') sendResponse(false, 'Méthode non autorisée.');

try {
    $theme = $_POST['theme'] ?? '';
    $question = $_POST['question_texte'] ?? '';
    $correct = $_POST['reponse_correcte'] ?? '';
    $wrong1 = $_POST['reponse_fausse_1'] ?? '';
    $wrong2 = $_POST['reponse_fausse_2'] ?? '';
    $wrong3 = $_POST['reponse_fausse_3'] ?? '';

    if (empty($theme) || empty($question) || empty($correct)) sendResponse(false, 'Champs manquants.');

    // On met la bonne réponse en A par convention
    $stmt = $pdo->prepare("INSERT INTO questionqcm (theme, question_texte, reponse_a, reponse_b, reponse_c, reponse_d, bonne_reponse, image) VALUES (:theme, :q, :a, :b, :c, :d, :bonne, NULL)");
    $stmt->execute([
        ':theme' => $theme, ':q' => $question,
        ':a' => $correct, ':b' => $wrong1, ':c' => $wrong2, ':d' => $wrong3,
        ':bonne' => $correct
    ]);
    $id = $pdo->lastInsertId();

    // Image
    if (isset($_FILES['question_image']) && $_FILES['question_image']['error'] === UPLOAD_ERR_OK) {
        $dir = $_SERVER['DOCUMENT_ROOT'] . '/http/QCM/Questions/Images/';
        if (!is_dir($dir)) mkdir($dir, 0777, true);
        $ext = strtolower(pathinfo($_FILES['question_image']['name'], PATHINFO_EXTENSION));
        $newName = 'question_' . $id . '.' . $ext;
        if (move_uploaded_file($_FILES['question_image']['tmp_name'], $dir . $newName)) {
            $pdo->prepare("UPDATE questionqcm SET image = ? WHERE id = ?")->execute([$newName, $id]);
        }
    }
    sendResponse(true, 'Ajouté !');
} catch (Exception $e) { sendResponse(false, $e->getMessage()); }
?>
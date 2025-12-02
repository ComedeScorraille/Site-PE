<?php
// /http/QCM/Questions/update_question.php
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

function sendResponse($success, $message) { echo json_encode(['success' => $success, 'message' => $message]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') sendResponse(false, 'Méthode non autorisée.');

try {
    $id = $_POST['id'] ?? null;
    if (!$id) sendResponse(false, 'ID manquant.');

    $theme = $_POST['theme'] ?? '';
    $question = $_POST['question_texte'] ?? '';
    $correct = $_POST['reponse_correcte'] ?? '';
    $wrong1 = $_POST['reponse_fausse_1'] ?? '';
    $wrong2 = $_POST['reponse_fausse_2'] ?? '';
    $wrong3 = $_POST['reponse_fausse_3'] ?? '';

    // Mise à jour (A = Correct par convention)
    $sql = "UPDATE questionqcm SET theme=:theme, question_texte=:q, reponse_a=:a, reponse_b=:b, reponse_c=:c, reponse_d=:d, bonne_reponse=:bonne WHERE id=:id";
    $pdo->prepare($sql)->execute([
        ':theme' => $theme, ':q' => $question,
        ':a' => $correct, ':b' => $wrong1, ':c' => $wrong2, ':d' => $wrong3,
        ':bonne' => $correct, ':id' => $id
    ]);

    // Image Update
    if (isset($_FILES['question_image']) && $_FILES['question_image']['error'] === UPLOAD_ERR_OK) {
        $dir = $_SERVER['DOCUMENT_ROOT'] . '/http/QCM/Questions/Images/';
        if (!is_dir($dir)) mkdir($dir, 0777, true);
        
        // Supprimer ancienne image
        $old = $pdo->prepare("SELECT image FROM questionqcm WHERE id = ?");
        $old->execute([$id]);
        $res = $old->fetch();
        if($res && $res['image'] && file_exists($dir.$res['image'])) unlink($dir.$res['image']);

        // Upload nouvelle
        $ext = strtolower(pathinfo($_FILES['question_image']['name'], PATHINFO_EXTENSION));
        $newName = 'question_' . $id . '.' . $ext;
        if (move_uploaded_file($_FILES['question_image']['tmp_name'], $dir . $newName)) {
            $pdo->prepare("UPDATE questionqcm SET image = ? WHERE id = ?")->execute([$newName, $id]);
        }
    }
    sendResponse(true, 'Mis à jour !');
} catch (Exception $e) { sendResponse(false, $e->getMessage()); }
?>
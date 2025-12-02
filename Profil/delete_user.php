<?php
// /http/Profil/delete_user.php

error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 
if (session_status() == PHP_SESSION_NONE) {
    session_start();
}
header('Content-Type: application/json');

function sendJson($data) {
    echo json_encode($data);
    exit;
}

$response = ['success' => false, 'message' => 'Action non autorisée.'];
$chefStatuses = ['chef', 'ct', 'admin'];

// 1. VÉRIFICATION DE L'UTILISATEUR CONNECTÉ
if (!isset($_SESSION['user_id'])) {
    $response['message'] = 'Veuillez vous connecter.';
    sendJson($response);
}

// Récupérer le statut de l'utilisateur connecté
try {
    $stmt = $pdo->prepare("SELECT statut FROM users WHERE id = :id");
    $stmt->execute([':id' => $_SESSION['user_id']]);
    $currentUser = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$currentUser || !in_array(strtolower($currentUser['statut']), $chefStatuses)) {
        $response['message'] = 'Vous n\'avez pas les autorisations nécessaires.';
        sendJson($response);
    }
    $currentStatus = strtolower($currentUser['statut']);
    
} catch (Exception $e) {
    $response['message'] = 'Erreur BDD lors de la vérification des droits.';
    sendJson($response);
}

// 2. Récupération et validation de l'ID à supprimer
$targetId = filter_input(INPUT_POST, 'target_id', FILTER_VALIDATE_INT);

if (!$targetId) {
    $response['message'] = 'ID utilisateur cible manquant ou invalide.';
    sendJson($response);
} elseif ($targetId == $_SESSION['user_id']) {
    $response['message'] = 'Vous ne pouvez pas supprimer votre propre compte.';
    sendJson($response);
}

// ⭐️ VÉRIFICATION DE LA HIÉRARCHIE DE SUPPRESSION ⭐️
try {
    // Récupérer le statut de l'utilisateur CIBLE
    $stmt = $pdo->prepare("SELECT statut FROM users WHERE id = :target_id");
    $stmt->execute([':target_id' => $targetId]);
    $targetUser = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$targetUser) {
        $response['message'] = 'L\'utilisateur cible n\'existe pas.';
        sendJson($response);
    }

    $targetStatus = strtolower($targetUser['statut']);

    // Logique de restriction basée sur le statut cible:
    
    if ($targetStatus === 'admin' && $currentStatus !== 'admin') {
         $response['message'] = 'Seul un Administrateur peut supprimer un Administrateur.';
         sendJson($response);
    }
    
    if ($currentStatus === 'chef' && $targetStatus !== 'scout') {
        $response['message'] = 'Un Chef ne peut supprimer que des comptes Scout.';
        sendJson($response);
    }
    
    if ($currentStatus === 'ct' && !in_array($targetStatus, ['chef', 'scout'])) {
        $response['message'] = 'Un CT ne peut supprimer que des comptes Chef ou Scout.';
        sendJson($response);
    }

    // 3. Exécution de la suppression
    $stmt = $pdo->prepare("DELETE FROM users WHERE id = :target_id");
    if ($stmt->execute([':target_id' => $targetId])) {
        $response['success'] = true;
        $response['message'] = 'Utilisateur supprimé.';
    } else {
        $response['message'] = 'Échec de la suppression BDD.';
    }

} catch (Exception $e) {
    $response['message'] = 'Erreur BDD: ' . $e->getMessage();
}

sendJson($response);
?>
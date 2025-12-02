<?php
// /http/Profil/update_role.php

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
    $response['message'] = 'Erreur BDD: Échec de la vérification des droits.';
    sendJson($response);
}

// 2. Récupération et validation des données POST
$targetId = filter_input(INPUT_POST, 'target_id', FILTER_VALIDATE_INT);
$newRole = filter_input(INPUT_POST, 'new_role', FILTER_SANITIZE_STRING);

if (!$targetId || !$newRole) {
    $response['message'] = 'Données manquantes ou invalides.';
    sendJson($response);
}

$newRoleLower = strtolower($newRole);

// ⭐️ VÉRIFICATION DE LA HIÉRARCHIE D'ÉDITION ⭐️
try {
    // Récupérer le statut ACTUEL de l'utilisateur CIBLE
    $stmt = $pdo->prepare("SELECT statut FROM users WHERE id = :target_id");
    $stmt->execute([':target_id' => $targetId]);
    $targetUser = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$targetUser) {
        $response['message'] = 'L\'utilisateur cible n\'existe pas.';
        sendJson($response);
    }

    $targetStatus = strtolower($targetUser['statut']);

    // --- Règle 1: Qui l'utilisateur connecté peut-il MODIFIER ? (Statut actuel de la cible) ---
    
    if ($currentStatus === 'chef' && $targetStatus !== 'scout') {
        $response['message'] = 'Un Chef ne peut modifier que des comptes Scout.';
        sendJson($response);
    }
    
    if ($currentStatus === 'ct' && !in_array($targetStatus, ['chef', 'scout'])) {
        $response['message'] = 'Un CT ne peut modifier que des comptes Chef ou Scout.';
        sendJson($response);
    }
    
    // --- Règle 2: Quel rôle peut-il ATTRIBUER ? (Nouveau statut) ---
    
    if ($currentStatus === 'chef' && $newRoleLower !== 'scout') {
        $response['message'] = 'Un Chef ne peut attribuer que le rôle Scout.';
        sendJson($response);
    }
    
    if ($currentStatus === 'ct' && !in_array($newRoleLower, ['chef', 'scout'])) {
        $response['message'] = 'Un CT ne peut attribuer que les rôles Chef ou Scout.';
        sendJson($response);
    }

    // --- Règle 3: Sécurité Admin (Un non-admin ne peut pas toucher à un admin) ---
    
    if ($targetStatus === 'admin' && $currentStatus !== 'admin') {
         $response['message'] = 'Seul un Administrateur peut modifier le rôle d\'un autre Administrateur.';
         sendJson($response);
    }
    
    // 3. Exécution de la mise à jour
    $stmt = $pdo->prepare("UPDATE users SET statut = :new_role WHERE id = :target_id");
    if ($stmt->execute([':new_role' => $newRole, ':target_id' => $targetId])) {
        $response['success'] = true;
        $response['message'] = 'Rôle mis à jour.';
    } else {
        $response['message'] = 'Échec de la mise à jour BDD.';
    }
    
} catch (Exception $e) {
    $response['message'] = 'Erreur BDD: ' . $e->getMessage();
}

sendJson($response);
?>
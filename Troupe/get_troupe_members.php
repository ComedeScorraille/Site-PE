<?php
// /http/Troupe/get_troupe_members.php

error_reporting(E_ALL);
ini_set('display_errors', 0); 
ini_set('log_errors', 1);

header('Content-Type: application/json');

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

if (session_status() == PHP_SESSION_NONE) {
    session_start();
}

function sendJsonError($message) {
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

if (!isset($_SESSION['user_id'])) {
    sendJsonError('Vous devez être connecté.');
}

try {
    // 1. Récupérer infos user connecté
    $stmt = $pdo->prepare("SELECT statut, troupe FROM users WHERE id = :id");
    $stmt->execute([':id' => $_SESSION['user_id']]);
    $currentUser = $stmt->fetch();
    
    if (!$currentUser) {
        sendJsonError('Utilisateur introuvable.');
    }

    $userStatut = strtolower($currentUser['statut']);
    $userTroupe = $currentUser['troupe'];
    
    // ⭐️ LOGIQUE ADMIN : Récupérer TOUTES les troupes ⭐️
    if ($userStatut === 'admin') {
        
        // On récupère tout le monde, trié par troupe puis par rang
        $stmt = $pdo->query("
            SELECT id, pseudo, email, statut, photo_profil, troupe 
            FROM users 
            ORDER BY troupe ASC, FIELD(statut, 'admin', 'CT', 'chef', 'scout'), pseudo ASC
        ");
        $allMembers = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // On regroupe par troupe
        $troopsData = [];
        foreach ($allMembers as $member) {
            $tName = empty($member['troupe']) ? 'Sans Troupe' : $member['troupe'];
            if (!isset($troopsData[$tName])) {
                $troopsData[$tName] = [];
            }
            $troopsData[$tName][] = $member;
        }

        $response['success'] = true;
        $response['isAdmin'] = true; // Indicateur pour le JS
        $response['troops'] = $troopsData; // Tableau structuré par troupe
        
    } else {
        // ⭐️ LOGIQUE STANDARD (Chef, CT, Scout) ⭐️
        
        if (empty($userTroupe)) {
            sendJsonError('Impossible de déterminer votre troupe.');
        }
        
        $stmt = $pdo->prepare("
            SELECT id, pseudo, email, statut, photo_profil 
            FROM users 
            WHERE troupe = :troupe
            ORDER BY FIELD(statut, 'admin', 'CT', 'chef', 'scout'), pseudo ASC
        ");
        $stmt->execute([':troupe' => $userTroupe]);
        $members = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $response['success'] = true;
        $response['isAdmin'] = false;
        $response['members'] = $members;
        $response['troupe'] = $userTroupe;
    }
    
} catch (Exception $e) {
    error_log("Erreur get_troupe_members: " . $e->getMessage());
    sendJsonError('Erreur BDD: ' . $e->getMessage());
}

echo json_encode($response);
?>
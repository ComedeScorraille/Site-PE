<?php
// /http/Troupe/create_account.php

error_reporting(E_ALL);
ini_set('display_errors', 0); // Laisser à 0 en production

header('Content-Type: application/json');
$response = ['success' => false, 'message' => 'Erreur inconnue.'];

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

if (session_status() == PHP_SESSION_NONE) {
    session_start();
}

function sendJson($data) {
    echo json_encode($data);
    exit;
}

// ===================================
// 1. VÉRIFICATION DES DROITS DU CRÉATEUR
// ===================================

if (!isset($_SESSION['user_id'])) {
    sendJson(['success' => false, 'message' => 'Action non autorisée. Vous devez être connecté.']);
}

try {
    // Récupérer le statut de l'utilisateur connecté depuis la BDD (plus fiable)
    $stmt = $pdo->prepare("SELECT statut FROM users WHERE id = :id");
    $stmt->execute([':id' => $_SESSION['user_id']]);
    $currentUser = $stmt->fetch();
    
    $creatorStatuses = ['chef', 'ct', 'admin'];

    if (!$currentUser || !in_array(strtolower($currentUser['statut']), $creatorStatuses)) {
        sendJson(['success' => false, 'message' => 'Vous n\'avez pas les droits suffisants pour créer un compte.']);
    }
    $currentStatus = strtolower($currentUser['statut']);
    
} catch (Exception $e) {
    sendJson(['success' => false, 'message' => 'Erreur de vérification des droits BDD: ' . $e->getMessage()]);
}


// ===================================
// 2. VALIDATION DES DONNÉES ENTRANTES
// ===================================

$required_fields = ['newEmail', 'newPseudo', 'newPassword', 'newStatus', 'newTroupe'];
foreach ($required_fields as $field) {
    if (empty($_POST[$field])) {
        sendJson(['success' => false, 'message' => 'Tous les champs requis doivent être remplis.']);
    }
}

$email = filter_var($_POST['newEmail'], FILTER_SANITIZE_EMAIL);
$pseudo = htmlspecialchars($_POST['newPseudo']);
$password = $_POST['newPassword'];
$statut = strtolower($_POST['newStatus']); // Rôle que l'on essaie de créer
$troupe = htmlspecialchars($_POST['newTroupe']);

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJson(['success' => false, 'message' => 'Format d\'email invalide.']);
}

// ⭐️ VÉRIFICATION DE LA HIÉRARCHIE DE CRÉATION ⭐️
if ($currentStatus === 'chef' && $statut !== 'scout') {
    sendJson(['success' => false, 'message' => 'Un Chef ne peut créer que des comptes Scout.']);
}

if ($currentStatus === 'ct' && !in_array($statut, ['chef', 'scout'])) {
    sendJson(['success' => false, 'message' => 'Un CT ne peut créer que des comptes Chef et Scout.']);
}


// ===================================
// 3. VÉRIFICATION D'EXISTENCE (Email/Pseudo)
// ===================================

try {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE email = :email OR pseudo = :pseudo");
    $stmt->execute([':email' => $email, ':pseudo' => $pseudo]);
    if ($stmt->fetchColumn() > 0) {
        sendJson(['success' => false, 'message' => 'Un compte avec cet email ou ce pseudo existe déjà.']);
    }
} catch (Exception $e) {
    sendJson(['success' => false, 'message' => 'Erreur BDD lors de la vérification des doublons: ' . $e->getMessage()]);
}


// ===================================
// 4. INSERTION DANS LA BASE DE DONNÉES
// ===================================

try {
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $pdo->prepare("INSERT INTO users (email, pseudo, password, statut, troupe) 
                           VALUES (:email, :pseudo, :password, :statut, :troupe)");
                           
    $stmt->execute([
        ':email' => $email,
        ':pseudo' => $pseudo,
        ':password' => $hashed_password,
        ':statut' => $statut,
        ':troupe' => $troupe
    ]);

    $response['success'] = true;
    $response['message'] = 'Compte créé avec succès.';

} catch (Exception $e) {
    $response['message'] = 'Erreur BDD: Échec de l\'insertion: ' . $e->getMessage();
}

sendJson($response);
?>
<?php
// get_user_info.php

error_reporting(E_ALL);
ini_set('display_errors', 1);

// Assurez-vous que ce chemin est correct
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

session_start();
header('Content-Type: application/json');

$response = ['success' => false, 'message' => 'Non autorisé.'];

// Vérifie si l'utilisateur est connecté
if (isset($_SESSION['user_id'])) {
    $userId = $_SESSION['user_id'];
    
    try {
        // Récupère l'email, le pseudo, le statut et le nom du fichier photo
        $stmt = $pdo->prepare("SELECT email, pseudo, statut, photo_profil FROM users WHERE id = :id");
        $stmt->execute([':id' => $userId]);
        $user = $stmt->fetch();

        if ($user) {
            $response['success'] = true;
            // Retourne les données pertinentes
            $response['data'] = [
                'email' => $user['email'],
                'pseudo' => $user['pseudo'],
                'statut' => $user['statut'],
                'photo_profil' => $user['photo_profil'] // Nom du fichier stocké en BDD
            ];
            $response['message'] = "Informations utilisateur récupérées.";
        } else {
            $response['message'] = 'Utilisateur non trouvé dans la base de données.';
        }
    } catch (Exception $e) {
        $response['message'] = 'Erreur BDD: ' . $e->getMessage();
    }
} else {
    $response['message'] = 'Utilisateur non connecté. Veuillez vous connecter.';
}

echo json_encode($response);
?>
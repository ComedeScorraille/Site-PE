<?php
// ===================================================================
// 1. CONFIGURATION ANTI-ERREUR HTML (Aide à éviter le SyntaxError '<')
// ===================================================================
ini_set('display_errors', 0); 
ini_set('log_errors', 1);

// Démarrer la session si elle ne l'est pas déjà
if (session_status() == PHP_SESSION_NONE) {
    session_start();
}

// 2. INCLUSION DE LA BASE DE DONNÉES (Chemin RELATIF corrigé)
require_once '../basededonnee.php'; 

// Indiquer au navigateur que nous envoyons du JSON
header('Content-Type: application/json');

// Fonction utilitaire pour gérer la sortie JSON et l'arrêt du script
function sendJsonResponse($status, $data = []) {
    // Le statut est utilisé comme clé principale, les autres données sont ajoutées
    $response = ['status' => $status] + $data;
    echo json_encode($response);
    exit;
}

// ===================================
// 3. VÉRIFICATION DE CONNEXION
// ===================================
if (!isset($_SESSION['user_id']) || empty($_SESSION['user_id'])) {
    sendJsonResponse('scout');
}

$userId = $_SESSION['user_id'];

// ===================================
// 4. RÉCUPÉRATION DU STATUT, TROUPE ET PHOTO DE PROFIL BDD
// ===================================
try {
    // ⭐️ MODIFICATION CRUCIALE : AJOUT de 'photo_profil' à la sélection ⭐️
    $stmt = $pdo->prepare("SELECT statut, troupe, photo_profil FROM users WHERE id = :id"); 
    $stmt->execute([':id' => $userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC); // Utiliser FETCH_ASSOC pour s'assurer que les clés correspondent

    if ($user) {
        sendJsonResponse(
            $user['statut'], // Le statut reste la clé principale 'status'
            [
                'troupe' => $user['troupe'],
                // ⭐️ AJOUT DE LA PHOTO DE PROFIL au tableau de données pour le JS ⭐️
                'photo_profil' => $user['photo_profil'] 
            ]
        );
    } else {
        // Si l'ID est dans la session mais n'existe plus en BDD
        sendJsonResponse('inconnu'); 
    }

} catch (Exception $e) {
    // En cas d'erreur de base de données
    error_log("Erreur de récupération de statut et photo: " . $e->getMessage());
    sendJsonResponse('erreur', ['detail' => $e->getMessage()]);
}
?>
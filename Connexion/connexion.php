<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php';

session_start();
header('Content-Type: application/json');

$response = [
    'success' => false,
    'message' => 'Identifiant (Email ou Pseudo) ou mot de passe incorrect.'
];

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    // Récupère l'input 'id' (Email ou Pseudo)
    $identifiant_ou_email = $_POST['id'] ?? '';
    $password = $_POST['mdp'] ?? '';

    // Recherche par EMAIL OU par PSEUDO, avec sensibilité à la casse (BINARY)
    // CORRECTION APPLIQUÉE : Utilisation de marqueurs distincts (:id1, :id2)
    $stmt = $pdo->prepare("SELECT * FROM users WHERE BINARY email = :id1 OR BINARY pseudo = :id2");
    
    $stmt->execute([
        ':id1' => $identifiant_ou_email,
        ':id2' => $identifiant_ou_email
    ]);
    
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password'])) {
        // Stocke l'ID, l'email et le pseudo dans la session
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['email'] = $user['email']; 
        $_SESSION['pseudo'] = $user['pseudo']; 

        $response['success'] = true;
        $response['message'] = "Connexion réussie !";
    }
}

echo json_encode($response);
?>
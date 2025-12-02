<?php
// update_profile.php (Version finale avec nom de fichier logique et unique)

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 
session_start();
header('Content-Type: application/json');

$response = [
    'success' => false,
    'message' => 'Erreur de mise à jour.'
];

if (!isset($_SESSION['user_id']) || $_SERVER["REQUEST_METHOD"] !== "POST") {
    $response['message'] = 'Requête non autorisée ou méthode incorrecte.';
    echo json_encode($response);
    exit;
}

$userId = $_SESSION['user_id'];
$email = trim($_POST['email'] ?? '');
$pseudo = trim($_POST['pseudo'] ?? '');
$newPassword = $_POST['password'] ?? '';
$photo_filename = null; 
$old_photo_filename = null;

// 1. Validation de base
if (empty($email) || empty($pseudo) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $response['message'] = 'Veuillez fournir un email et un pseudo valides.';
    echo json_encode($response);
    exit;
}

// ===========================================
// 2. RÉCUPÉRATION DE L'ANCIENNE PHOTO
// ===========================================

$stmt = $pdo->prepare("SELECT photo_profil FROM users WHERE id = :id");
$stmt->execute([':id' => $userId]);
$user_current = $stmt->fetch();

if ($user_current) {
    $old_photo_filename = $user_current['photo_profil'];
}

$uploadFileDir = $_SERVER['DOCUMENT_ROOT'] . '/http/Compte/Photo_de_profil/';


// ===================================
// 3. GESTION DE L'UPLOAD ET RENOMMAGE UNIQUE/LOGIQUE
// ===================================
if (isset($_FILES['photoFile']) && $_FILES['photoFile']['error'] === UPLOAD_ERR_OK) {
    
    $fileTmpPath = $_FILES['photoFile']['tmp_name'];
    $fileName = $_FILES['photoFile']['name'];
    $fileExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

    // Sécurisation du pseudo pour le nom de fichier
    $safe_pseudo = preg_replace('/[^a-z0-9]/i', '', $pseudo);
    
    // NOUVEAU NOM LOGIQUE ET UNIQUE : {ID}_{Pseudo}_{Timestamp}.ext
    $newFileName = $userId . '_' . $safe_pseudo . '_' . time() . '.' . $fileExtension;
    
    $destPath = $uploadFileDir . $newFileName;
    $photo_filename = $newFileName;

    // Validation des extensions
    $allowedfileExtensions = array('jpg', 'gif', 'png', 'jpeg');
    if (!in_array($fileExtension, $allowedfileExtensions)) {
        $response['message'] = 'Erreur: Extension de fichier non autorisée. Seuls JPG, PNG, GIF sont acceptés.';
        echo json_encode($response);
        exit;
    }

    // Déplacer le fichier
    if(!move_uploaded_file($fileTmpPath, $destPath)) {
        $response['message'] = 'Erreur: Impossible de déplacer le fichier. Vérifiez les permissions.';
        echo json_encode($response);
        exit;
    }
    
    // Si l'upload réussit, supprimer l'ancien fichier
    if ($old_photo_filename && $old_photo_filename !== 'Default.png') {
        $old_path = $uploadFileDir . $old_photo_filename;
        if (file_exists($old_path)) {
            unlink($old_path); // Supprime l'ancien fichier
        }
    }
}
// ===================================

// 4. Construction de la requête de mise à jour de la BDD
try {
    $fields = [];
    $params = [':id' => $userId];

    $fields[] = "email = :email";
    $params[':email'] = $email;
    $fields[] = "pseudo = :pseudo";
    $params[':pseudo'] = $pseudo;

    if ($photo_filename !== null) {
        $fields[] = "photo_profil = :photo_profil";
        $params[':photo_profil'] = $photo_filename;
    }

    if (!empty($newPassword)) {
        if (strlen($newPassword) < 4) {
            $response['message'] = 'Le nouveau mot de passe doit contenir au moins 4 caractères.';
            echo json_encode($response);
            exit;
        }
        $hash = password_hash($newPassword, PASSWORD_DEFAULT);
        $fields[] = "password = :password";
        $params[':password'] = $hash;
    }

    if (!empty($fields)) {
        $sql = "UPDATE users SET " . implode(', ', $fields) . " WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $response['success'] = true;
        $response['message'] = "Vos informations ont été mises à jour avec succès !";
        
        $_SESSION['email'] = $email;
        $_SESSION['pseudo'] = $pseudo;
    } else {
        $response['message'] = 'Aucune donnée à mettre à jour.';
    }
} catch (PDOException $e) {
    if ($e->getCode() == '23000') {
        $response['message'] = 'Cet email ou pseudo est déjà utilisé par un autre compte.';
    } else {
        $response['message'] = 'Erreur BDD lors de la mise à jour: ' . $e->getMessage();
    }
}

echo json_encode($response);
?>
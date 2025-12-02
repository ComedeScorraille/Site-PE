<?php
$host = '127.0.0.1';
$db   = 'site_pe';
$user = 'root';
$pass = 'root';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    exit(json_encode(['success'=>false,'message'=>'Erreur BDD : '.$e->getMessage()]));
}

// Crée un utilisateur test si nécessaire
$email_test = 'come@test.com';
$pseudo_test = 'coco';

// Définition des valeurs par défaut pour l'insertion
$statut_default = 'chef'; // 'scout' est déjà la valeur par défaut de la table, mais il est bon de l'expliciter
$photo_profil_default = 'Default.png'; // Un chemin d'accès ou nom de fichier par défaut
$troupe_default = 'TPB'; // Une valeur par défaut pour la troupe (peut être NULL si le champ le permet)

// Vérification de l'existence par email
$stmt = $pdo->prepare("SELECT * FROM users WHERE email = :email");
$stmt->execute([':email' => $email_test]);

if (!$stmt->fetch()) {
    $hash = password_hash('0000', PASSWORD_DEFAULT);
    
    // Insertion dans TOUTES les colonnes sauf 'id' (qui est auto-incrémenté)
    $sql = "INSERT INTO users (email, pseudo, password, statut, photo_profil, troupe) 
            VALUES (:email, :pseudo, :password, :statut, :photo_profil, :troupe)";

    $pdo->prepare($sql)
        ->execute([
            ':email' => $email_test, 
            ':pseudo' => $pseudo_test,
            ':password' => $hash,
            ':statut' => $statut_default,
            ':photo_profil' => $photo_profil_default,
            ':troupe' => $troupe_default
        ]);
}
?>
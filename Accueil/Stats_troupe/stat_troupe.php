<?php
session_start();
header('Content-Type: application/json');

// Inclusion de la connexion BDD (Vérifie bien ton chemin)
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

// 1. Vérification de sécurité
if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Non connecté']);
    exit;
}

try {
    $userId = $_SESSION['user_id'];

    // 2. Récupérer la troupe de l'utilisateur connecté
    $stmt = $pdo->prepare("SELECT troupe FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $userTroop = $stmt->fetchColumn();

    if (!$userTroop) {
        echo json_encode(['success' => false, 'message' => 'Aucune troupe assignée']);
        exit;
    }

    // 3. Récupérer TOUS les membres de la troupe et leur moyenne
    // COALESCE permet de remplacer NULL par 0 si l'utilisateur n'a pas fait d'examen
    $sql = "
        SELECT 
            u.id, 
            u.pseudo, 
            u.photo_profil,
            COALESCE(AVG((h.score / h.total_questions) * 30), 0) as moyenne_generale,
            COUNT(h.id) as nb_examens
        FROM users u
        LEFT JOIN historique_examen h ON u.id = h.user_id
        WHERE u.troupe = ?
        GROUP BY u.id
        ORDER BY moyenne_generale DESC, nb_examens DESC, u.pseudo ASC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([$userTroop]);
    $ranking = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 4. Formatage des données pour le JSON
    foreach ($ranking as &$row) {
        // Arrondir la moyenne à 1 chiffre après la virgule (ex: 15.5)
        $row['moyenne_generale'] = round((float)$row['moyenne_generale'], 1);
        
        // Gestion de l'image par défaut
        if (empty($row['photo_profil'])) {
            $row['photo_profil'] = 'Default.png';
        }
    }

    // Envoi de la réponse
    echo json_encode([
        'success' => true, 
        'troupe_nom' => $userTroop,
        'ranking' => $ranking,
        'my_id' => $userId
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
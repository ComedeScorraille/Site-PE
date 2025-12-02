<?php
// /http/Profil/profil.php

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

session_start();
header('Content-Type: application/json');

$response = ['success' => false, 'message' => 'Non autorisé.'];

// 1. Vérification connexion
if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Connexion requise.']);
    exit;
}

// 2. Récupération de l'ID cible
$userIdToDisplay = isset($_GET['id']) && is_numeric($_GET['id']) ? (int)$_GET['id'] : $_SESSION['user_id'];

try {
    // ---------------------------------------------------------
    // A. Infos Utilisateur
    // ---------------------------------------------------------
    $stmt = $pdo->prepare("SELECT pseudo, statut, photo_profil, troupe FROM users WHERE id = :id");
    $stmt->execute([':id' => $userIdToDisplay]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        
        // ---------------------------------------------------------
        // B. CALCUL DES KPI (Avec gestion "Pas de données")
        // ---------------------------------------------------------

        // 1. Stats Examens
        $stmtExam = $pdo->prepare("
            SELECT 
                COUNT(*) as nb_examens,
                COALESCE(SUM(total_questions), 0) as total_q_exam,
                AVG((score / total_questions) * 30) as moy_exam
            FROM historique_examen 
            WHERE user_id = ?
        ");
        $stmtExam->execute([$userIdToDisplay]);
        $examStats = $stmtExam->fetch(PDO::FETCH_ASSOC);

        // 2. Stats Entraînements (Pour le total global de questions)
        $stmtEntrainement = $pdo->prepare("SELECT SUM(total_questions) FROM historique_entrainement WHERE user_id = ?");
        $stmtEntrainement->execute([$userIdToDisplay]);
        $totalQEntrainement = $stmtEntrainement->fetchColumn() ?: 0;

        // 3. Traitement des données pour l'affichage
        $nbExamens = $examStats['nb_examens'] ?: 0;
        
        // ⭐️ GESTION DU CAS "PAS DE DONNÉES" ⭐️
        if ($nbExamens > 0 && isset($examStats['moy_exam'])) {
            // S'il a fait des examens, on arrondit la moyenne
            $moyenneAffichee = round($examStats['moy_exam'], 1);
        } else {
            // S'il n'a jamais fait d'examen, on affiche "-"
            $moyenneAffichee = "-"; 
        }
        
        // Calcul du total de questions (Examen + Entraînement)
        $totalQuestionsGlobal = ($examStats['total_q_exam'] ?: 0) + $totalQEntrainement;

        // ---------------------------------------------------------
        // C. Envoi de la réponse JSON
        // ---------------------------------------------------------
        
        $realStats = [
            'nb_examens' => $nbExamens,
            'moyenne_examen' => $moyenneAffichee, // Sera un nombre ou "-"
            'total_questions' => $totalQuestionsGlobal
        ];

        $response['success'] = true;
        $response['data'] = [
            'pseudo' => $user['pseudo'],
            'role' => $user['statut'],
            'photo_profil' => $user['photo_profil'],
            'troupe' => $user['troupe'],
            'performance' => $realStats 
        ];
        $response['message'] = "Profil récupéré.";

    } else {
        $response['message'] = 'Profil introuvable.';
    }
} catch (Exception $e) {
    $response['message'] = 'Erreur BDD: ' . $e->getMessage();
}

echo json_encode($response);
?>
<?php
session_start(); 
header('Content-Type: application/json');
require_once $_SERVER['DOCUMENT_ROOT'] . '/http/basededonnee.php'; 

$action = $_POST['action'] ?? $_GET['action'] ?? '';
$TIME_LIMIT = 30; 

try {

    // --- 1. CRÉATION SESSION ---
    if ($action === 'create_session') {
        $pdo->query("DELETE FROM live_players WHERE session_id IN (SELECT id FROM live_sessions WHERE created_at < (NOW() - INTERVAL 12 HOUR))");
        $pdo->query("DELETE FROM live_sessions WHERE created_at < (NOW() - INTERVAL 12 HOUR)");

        $themes = $_POST['themes'] ?? '';
        // -- CONSERVÉ : Limite forcée à 1 pour les tests --
        $limit = 1; 
        
        $sql = "SELECT id FROM questionqcm"; 
        if (!empty($themes)) {
            $themeList = explode(',', $themes);
            $placeholders = implode(',', array_fill(0, count($themeList), '?'));
            $sql .= " WHERE theme IN ($placeholders)";
            $params = $themeList;
        } else { $params = []; }
        $sql .= " ORDER BY RAND() LIMIT $limit";
        $stmt = $pdo->prepare($sql); $stmt->execute($params); $ids = $stmt->fetchAll(PDO::FETCH_COLUMN);
        if (empty($ids)) throw new Exception("Aucune question trouvée.");

        $pin = rand(1000, 9999);
        while($pdo->query("SELECT id FROM live_sessions WHERE pin_code = '$pin'")->fetch()) { $pin = rand(1000, 9999); }

        $idsJson = implode(',', $ids);
        // Initialisation du reveal caché
        $insert = $pdo->prepare("INSERT INTO live_sessions (pin_code, question_ids, status, podium_reveal_rank) VALUES (?, ?, 'WAITING', 9999)");
        $insert->execute([$pin, $idsJson]);
        
        echo json_encode(['success' => true, 'pin' => $pin, 'session_id' => $pdo->lastInsertId()]);
    }

    // --- 2. REJOINDRE ---
    elseif ($action === 'join_session') { 
        $pin = $_POST['pin'];
        $pseudo = htmlspecialchars(trim($_POST['pseudo']));
        $stmt = $pdo->prepare("SELECT id FROM live_sessions WHERE pin_code = ? AND status != 'FINISHED'");
        $stmt->execute([$pin]);
        $targetSession = $stmt->fetch();
        if (!$targetSession) throw new Exception("Code PIN invalide.");
        $targetSessionId = $targetSession['id'];
        $userId = isset($_SESSION['user_id']) ? $_SESSION['user_id'] : null;
        $existingPlayer = null;
        if ($userId) {
            $stmtCheck = $pdo->prepare("SELECT p.id, p.session_id, p.device_token FROM live_players p JOIN live_sessions s ON p.session_id = s.id WHERE p.user_id = ? AND s.status != 'FINISHED'");
            $stmtCheck->execute([$userId]);
            $existingPlayer = $stmtCheck->fetch(PDO::FETCH_ASSOC);
        } else {
            $stmtCheck = $pdo->prepare("SELECT id, session_id, device_token FROM live_players WHERE session_id = ? AND pseudo = ?");
            $stmtCheck->execute([$targetSessionId, $pseudo]);
            $existingPlayer = $stmtCheck->fetch(PDO::FETCH_ASSOC);
        }
        if ($existingPlayer) {
            if ($existingPlayer['session_id'] != $targetSessionId) throw new Exception("Déjà connecté ailleurs.");
            echo json_encode(['success' => true, 'player_id' => $existingPlayer['id'], 'session_id' => $targetSessionId]);
            exit;
        }
        $check = $pdo->prepare("SELECT id FROM live_players WHERE session_id = ? AND pseudo = ?");
        $check->execute([$targetSessionId, $pseudo]);
        if ($check->fetch()) throw new Exception("Pseudo déjà pris.");
        $deviceToken = bin2hex(random_bytes(16));
        $_SESSION['live_device_token'] = $deviceToken;
        $insert = $pdo->prepare("INSERT INTO live_players (session_id, pseudo, user_id, device_token) VALUES (?, ?, ?, ?)");
        $insert->execute([$targetSessionId, $pseudo, $userId, $deviceToken]);
        echo json_encode(['success' => true, 'player_id' => $pdo->lastInsertId(), 'session_id' => $targetSessionId]);
    }
    elseif ($action === 'start_game') {
        $sessionId = $_POST['session_id']; $time = time();
        $pdo->prepare("UPDATE live_sessions SET status = 'RUNNING', current_question_index = 0, question_start_time = ? WHERE id = ?")->execute([$time, $sessionId]);
        echo json_encode(['success' => true]);
    }
    elseif ($action === 'next_question') {
        $sessionId = $_POST['session_id'];
        $s = $pdo->prepare("SELECT current_question_index, question_ids FROM live_sessions WHERE id = ?"); $s->execute([$sessionId]); $session = $s->fetch();
        $ids = explode(',', $session['question_ids']); $nextIndex = $session['current_question_index'] + 1;
        
        if ($nextIndex >= count($ids)) { 
            // FIN DU JEU : Initialise le rang
            $stmtCount = $pdo->prepare("SELECT COUNT(*) FROM live_players WHERE session_id = ?");
            $stmtCount->execute([$sessionId]);
            $count = $stmtCount->fetchColumn();
            $startRank = $count + 1;
            
            $pdo->prepare("UPDATE live_sessions SET status = 'FINISHED', podium_reveal_rank = ? WHERE id = ?")->execute([$startRank, $sessionId]);
        } else {
            // Logique question suivante
            $time = time();
            $pdo->prepare("UPDATE live_sessions SET current_question_index = ?, question_start_time = ? WHERE id = ?")->execute([$nextIndex, $time, $sessionId]);
            $pdo->prepare("UPDATE live_players SET last_answer = NULL, last_score_gained = 0 WHERE session_id = ?")->execute([$sessionId]);
        }
        echo json_encode(['success' => true]);
    }
    elseif ($action === 'submit_answer') {
        $sessionId = $_POST['session_id']; $playerId = $_POST['player_id']; $ansKey = $_POST['answer_key']; 
        $s = $pdo->prepare("SELECT question_start_time, current_question_index, question_ids FROM live_sessions WHERE id = ?"); $s->execute([$sessionId]); $sess = $s->fetch();
        $elapsed = time() - $sess['question_start_time'];
        if ($elapsed > ($TIME_LIMIT + 2)) { echo json_encode(['success' => false, 'message' => 'Trop tard']); exit; }
        $ids = explode(',', $sess['question_ids']); $qId = $ids[$sess['current_question_index']];
        $q = $pdo->prepare("SELECT bonne_reponse, reponse_a, reponse_b, reponse_c, reponse_d FROM questionqcm WHERE id = ?"); $q->execute([$qId]); $questionData = $q->fetch(PDO::FETCH_ASSOC);
        $playerAnswerText = $questionData[$ansKey]; 
        $points = 0;
        if ($playerAnswerText === $questionData['bonne_reponse']) {
            $points = 1000 - ($elapsed * 20); if ($points < 500) $points = 500;
        }
        $upd = $pdo->prepare("UPDATE live_players SET score = score + ?, last_score_gained = ?, last_answer = ? WHERE id = ? AND last_answer IS NULL"); 
        $upd->execute([$points, $points, $ansKey, $playerId]); 
        echo json_encode(['success' => true]);
    }

    // --- 4. PODIUM ---
    elseif ($action === 'init_podium') {
        $sessionId = $_POST['session_id'];
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM live_players WHERE session_id = ?");
        $stmt->execute([$sessionId]);
        $count = $stmt->fetchColumn();
        $startRank = $count + 1;
        $pdo->prepare("UPDATE live_sessions SET podium_reveal_rank = ? WHERE id = ?")->execute([$startRank, $sessionId]);
        echo json_encode(['success' => true, 'total_players' => $count]);
    }
    elseif ($action === 'podium_next_step') {
        $sessionId = $_POST['session_id'];
        $pdo->prepare("UPDATE live_sessions SET podium_reveal_rank = podium_reveal_rank - 1 WHERE id = ? AND podium_reveal_rank > 1")->execute([$sessionId]);
        echo json_encode(['success' => true]);
    }
    elseif ($action === 'end_session') {
        $sessionId = $_POST['session_id'];
        $pdo->prepare("DELETE FROM live_players WHERE session_id = ?")->execute([$sessionId]);
        $pdo->prepare("DELETE FROM live_sessions WHERE id = ?")->execute([$sessionId]);
        echo json_encode(['success' => true]);
    }

    // --- 5. POLL ---
    elseif ($action === 'poll') {
        $sessionId = $_GET['session_id'];
        $playerId = $_GET['player_id'] ?? 0;

        if ($playerId) { $pdo->prepare("UPDATE live_players SET last_ping = NOW() WHERE id = ?")->execute([$playerId]); }
        $pdo->prepare("DELETE FROM live_players WHERE session_id = ? AND score = 0 AND last_ping < (NOW() - INTERVAL 20 SECOND)")->execute([$sessionId]);
        
        $stmt = $pdo->prepare("SELECT * FROM live_sessions WHERE id = ?"); $stmt->execute([$sessionId]); $session = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$session) { echo json_encode(['success' => false, 'message' => 'Session fermée']); exit; }

        $stmtP = $pdo->prepare("SELECT lp.id, lp.pseudo, lp.score, lp.last_score_gained, lp.last_answer, u.photo_profil as avatar_url FROM live_players lp LEFT JOIN users u ON lp.user_id = u.id WHERE lp.session_id = ? ORDER BY lp.score DESC, lp.id ASC");
        $stmtP->execute([$sessionId]);
        $players = $stmtP->fetchAll(PDO::FETCH_ASSOC);

        // Définition des variables de podium et de joueur
        $myRank = 0;
        $rankedPlayers = []; // Nouvelle liste corrigée
        $rank = 1;
        $totalQuestions = count(explode(',', $session['question_ids'])); // Définir ici

        foreach($players as $p) {
            $p['rank'] = $rank;
            
            // Calcul et borne du nombre de bonnes réponses (Simulation)
            $p['correct_answers'] = floor($p['score'] / 750); 
            if ($p['correct_answers'] > $totalQuestions) $p['correct_answers'] = $totalQuestions; 
            
            $p['total_questions'] = $totalQuestions;
        
            if ($p['id'] == $playerId) { 
                $myRank = $rank; 
            }
            $rankedPlayers[] = $p;
            $rank++;
        }
        
        $currentQuestion = null; $timeLeft = 0; $roundFinished = false; $lastAnswerCorrect = false;
        if ($session['status'] === 'RUNNING') {
            $elapsed = time() - $session['question_start_time'];
            $timeLeft = $TIME_LIMIT - $elapsed; if ($timeLeft < 0) $timeLeft = 0;
            $answersCount = 0; foreach($players as $p) { if ($p['last_answer'] !== null) $answersCount++; }
            if (count($players) > 0 && $answersCount >= count($players)) { $timeLeft = 0; }
            if ($timeLeft <= 0) { $roundFinished = true; }
            
            $ids = explode(',', $session['question_ids']); $idx = (int)$session['current_question_index'];
            if(isset($ids[$idx])) {
                $qId = $ids[$idx];
                $stmtQ = $pdo->prepare("SELECT question_texte, reponse_a, reponse_b, reponse_c, reponse_d, image, bonne_reponse FROM questionqcm WHERE id = ?");
                $stmtQ->execute([$qId]); $fullQ = $stmtQ->fetch(PDO::FETCH_ASSOC);
                if($fullQ) {
                    $currentQuestion = [ 'question_texte' => $fullQ['question_texte'], 'reponse_a' => $fullQ['reponse_a'], 'reponse_b' => $fullQ['reponse_b'], 'reponse_c' => $fullQ['reponse_c'], 'reponse_d' => $fullQ['reponse_d'], 'image' => $fullQ['image'] ];
                    if ($roundFinished && $playerId) {
                        foreach($players as $pl) {
                            if($pl['id'] == $playerId && $pl['last_answer']) {
                                if($fullQ[$pl['last_answer']] === $fullQ['bonne_reponse']) { $lastAnswerCorrect = true; }
                            }
                        }
                    }
                }
            }
        }

        echo json_encode([
            'success' => true, 
            'status' => $session['status'], 
            'pin' => $session['pin_code'],
            'players' => $rankedPlayers, 
            'question_index' => $session['current_question_index'],
            'question_data' => $currentQuestion, 
            'time_left' => $timeLeft, 
            'round_finished' => $roundFinished,
            'last_answer_is_correct' => $lastAnswerCorrect,
            'podium_reveal_rank' => (int)$session['podium_reveal_rank'],
            'my_rank' => $myRank
        ]);
    }

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
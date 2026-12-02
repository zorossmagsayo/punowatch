<?php
// REST endpoint: /api/auth.php?action=...
//   GET  ?action=me      -> {user: {...}} for the logged-in user, or {user: null}
//   POST ?action=login   {name, password} -> log in
//   POST ?action=logout                   -> log out
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'me') { 
    json_out(['user' => current_user()]);
}
if ($method !== 'POST') json_out(['error' => 'Method not allowed'], 405);

// Remember who is logged in, including their role. A fresh session id on every login blocks session fixation.
function log_in(array $user): void {
    start_session();
    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id' => (int)$user['id'],
        'name' => $user['name'],
        'role' => $user['role'],
    ];
}

switch ($action) {
    case 'login':
        $in = json_in();
        $name = trim((string)($in['name'] ?? ''));
        $password = (string)($in['password'] ?? '');

        $stmt = db()->prepare('SELECT id, name, password_hash, role FROM users WHERE name = ?');
        $stmt->execute([$name]);
        $row = $stmt->fetch();

        // Same message whether the name or the password is wrong, so nobody can probe which names exist.
        if (!$row || !password_verify($password, $row['password_hash'])) {
            json_out(['error' => 'Wrong name or password'], 401);
        }
        log_in($row);
        json_out(['user' => ['id' => (int)$row['id'], 'name' => $row['name'], 'role' => $row['role']]]);

    case 'logout':
        start_session();
        $_SESSION = [];
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
        session_destroy();
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Unknown action'], 400);
}
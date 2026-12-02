<?php
// Login helpers. In an API file, require this AFTER db.php:
//   require __DIR__ . '/_db.php';
//   require __DIR__ . '/_auth.php';
// Then call require_login() to block anyone who is not logged in,
// or require_role('officer') to allow only certain roles.

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return; 
    session_set_cookie_params([
        'path' => '/',
        'httponly' => true,                    // JavaScript cannot read the session cookie
        'samesite' => 'Lax',                   // other websites cannot send it along with their requests
        'secure' => !empty($_SERVER['HTTPS']), // only over https when the site uses https
    ]);
    session_start();
}

// The logged-in user ['id', 'name', 'role'], or null.
function current_user(): ?array {
    start_session();
    return $_SESSION['user'] ?? null;
}

// Stops with a 401 error unless someone is logged in. Returns the user.
function require_login(): array {
    $user = current_user();
    if (!$user) json_out(['error' => 'Please log in first'], 401);
    return $user;
}

// Stops with a 403 error unless the logged-in user has one of the given roles.
// Example: require_role('officer');  or  require_role('officer', 'volunteer');
function require_role(string ...$roles): array {
    $user = require_login();
    if (!in_array($user['role'] ?? '', $roles, true)) {
        json_out(['error' => 'You are not allowed to do this'], 403);
    }
    return $user;
}